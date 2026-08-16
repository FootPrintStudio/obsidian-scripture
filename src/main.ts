import { MarkdownView, Notice, Plugin } from "obsidian";
import { bookByCanon } from "./books";
import { ChapterCache } from "./cache";
import { fetchChapter } from "./fetch";
import { formatInsertText, insertAtCursor } from "./insert";
import { findRefAtOffset, parseReference, shortRef, sliceVerses } from "./parse";
import { PopoverManager } from "./popover";
import { ReaderModal, ReferencePromptModal } from "./reader-modal";
import { processReadingEl } from "./reading";
import { ScriptureSettingTab } from "./settings";
import { DEFAULT_SETTINGS } from "./types";
import type { ScriptureRef, ScriptureSettings } from "./types";
import { getVersion, isKnownVersion } from "./versions";

function knownSlot(value: unknown, fallback: string): string {
	if (typeof value !== "string") return fallback;
	if (!value) return fallback;
	return isKnownVersion(value) ? value : fallback;
}

function optionalSlot(value: unknown, fallback: string): string {
	if (value === undefined) return fallback;
	if (typeof value !== "string" || !value) return "";
	return isKnownVersion(value) ? value : "";
}

function normalizeSettings(raw: unknown): ScriptureSettings {
	const t = (raw ?? {}) as Partial<ScriptureSettings>;
	const lastBook =
		bookByCanon(typeof t.lastCanon === "string" ? t.lastCanon : "") ??
		bookByCanon(DEFAULT_SETTINGS.lastCanon)!;
	const ch = Number(t.lastChapter);
	const lastChapter = Number.isFinite(ch)
		? Math.min(lastBook.chapters, Math.max(1, Math.floor(ch)))
		: 1;
	return {
		translation: knownSlot(t.translation, DEFAULT_SETTINGS.translation),
		slot2: optionalSlot(t.slot2, DEFAULT_SETTINGS.slot2),
		slot3: optionalSlot(t.slot3, DEFAULT_SETTINGS.slot3),
		slot4: optionalSlot(t.slot4, DEFAULT_SETTINGS.slot4),
		popoverTrigger:
			t.popoverTrigger === "hover" || t.popoverTrigger === "both" || t.popoverTrigger === "click"
				? t.popoverTrigger
				: DEFAULT_SETTINGS.popoverTrigger,
		showGateway: t.showGateway !== false,
		showBibleHub: t.showBibleHub !== false,
		showLogos: t.showLogos !== false,
		showBlb: t.showBlb === true,
		insertTextFormat: t.insertTextFormat === "callout" ? "callout" : "blockquote",
		lastCanon: lastBook.canon,
		lastChapter,
		collapsedSlots: normalizeCollapsed(t.collapsedSlots),
	};
}

function normalizeCollapsed(raw: unknown): boolean[] {
	const base = [false, false, false, false];
	if (!Array.isArray(raw)) return base;
	for (let i = 0; i < 4; i++) base[i] = raw[i] === true;
	return base;
}

export default class ScripturePlugin extends Plugin {
	settings: ScriptureSettings = normalizeSettings({});
	cache = new ChapterCache();
	popover!: PopoverManager;
	reader: ReaderModal | null = null;
	private saveTimer: number | null = null;

	async onload(): Promise<void> {
		this.settings = normalizeSettings(await this.loadData());
		this.addSettingTab(new ScriptureSettingTab(this));
		this.popover = new PopoverManager(this);
		this.popover.mount();

		this.registerMarkdownPostProcessor((el) => {
			try {
				processReadingEl(el);
			} catch (err) {
				console.debug("[Scripture] post-processor error", err);
			}
		});

		this.addCommand({
			id: "open-reader",
			name: "Open reader",
			callback: () => this.openReader(this.lastRef()),
		});

		this.addCommand({
			id: "open-at-selection",
			name: "Open at selection",
			editorCallback: (editor) => {
				const sel = editor.getSelection().trim();
				const fromSel = sel ? parseReference(sel) : null;
				if (fromSel) {
					this.openReader(fromSel);
					return;
				}
				const cursor = editor.getCursor();
				const line = editor.getLine(cursor.line);
				const at = findRefAtOffset(line, cursor.ch);
				if (at) {
					this.openReader(at);
					return;
				}
				new Notice("Scripture: no reference at cursor.");
			},
		});

		this.addCommand({
			id: "insert-reference",
			name: "Insert reference",
			callback: () => {
				new ReferencePromptModal(this, "Insert reference", "e.g. Rom 16:1-17", (info) => {
					insertAtCursor(this.app, shortRef(info));
				}).open();
			},
		});

		this.addCommand({
			id: "insert-text",
			name: "Insert text",
			callback: () => {
				new ReferencePromptModal(this, "Insert verse text", "e.g. John 3:16", (info) => {
					void this.insertPassage(info);
				}).open();
			},
		});
	}

	onunload(): void {
		if (this.saveTimer != null) window.clearTimeout(this.saveTimer);
		this.reader?.close();
		this.popover?.unload();
	}

	async saveSettings(): Promise<void> {
		if (this.saveTimer != null) {
			window.clearTimeout(this.saveTimer);
			this.saveTimer = null;
		}
		await this.saveData(this.settings);
	}

	scheduleSaveSettings(): void {
		if (this.saveTimer != null) window.clearTimeout(this.saveTimer);
		this.saveTimer = window.setTimeout(() => {
			this.saveTimer = null;
			void this.saveData(this.settings);
		}, 400);
	}

	openReader(info: ScriptureRef): void {
		this.popover.closeAll();
		this.reader?.close();
		this.settings.lastCanon = info.canon;
		this.settings.lastChapter = info.chapter;
		this.scheduleSaveSettings();
		const modal = new ReaderModal(this, info);
		this.reader = modal;
		modal.open();
	}

	lastRef(): ScriptureRef {
		const book = bookByCanon(this.settings.lastCanon) ?? bookByCanon("Genesis")!;
		const chapter = Math.min(Math.max(1, this.settings.lastChapter), book.chapters);
		return {
			canon: book.canon,
			chapters: book.chapters,
			chapter,
			ranges: [],
			ref: `${book.canon} ${chapter}`,
			display: `${book.canon} ${chapter}`,
		};
	}

	async insertPassage(info: ScriptureRef): Promise<void> {
		const view = this.app.workspace.getActiveViewOfType(MarkdownView);
		if (!view?.editor) {
			new Notice("Scripture: open a note in Source mode to insert.");
			return;
		}
		try {
			const verses = await fetchChapter(
				this.cache,
				info.canon,
				info.chapter,
				this.settings.translation,
			);
			const slice = sliceVerses(verses, info.ranges);
			if (!slice.length) {
				new Notice("Scripture: those verses are not in this chapter.");
				return;
			}
			const ver = getVersion(this.settings.translation);
			insertAtCursor(
				this.app,
				formatInsertText(info, slice, ver.key.toUpperCase(), this.settings.insertTextFormat),
			);
		} catch {
			new Notice("Scripture: could not load the passage.");
		}
	}
}
