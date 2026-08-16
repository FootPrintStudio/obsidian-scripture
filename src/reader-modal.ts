import { MarkdownView, Modal, Notice } from "obsidian";
import { BOOKS, bookByCanon, stepChapter } from "./books";
import { closestEl, isFormField } from "./dom";
import { fetchChapter } from "./fetch";
import { bibleHubUrl, blbUrl, gatewayUrl, logosWebUrl } from "./links";
import { parseReference, rangesToSet, setToRanges, shortRef, sliceVerses, buildRef } from "./parse";
import type ScripturePlugin from "./main";
import { mountSearchSelect } from "./search-select";
import type { ComboOption } from "./search-select";
import type { ScriptureRef, Verse } from "./types";
import { renderVerses, versesPlain } from "./verse-render";
import { activeSlots, getVersion, versionLabel, VERSIONS } from "./versions";
import { formatInsertText, insertAtCursor } from "./insert";

export class ReaderModal extends Modal {
	plugin: ScripturePlugin;
	info: ScriptureRef;
	slots: string[];
	selected = new Set<number>();
	private anchor: number | null = null;
	private dragging = false;
	private renderGen = 0;
	private linksEl: HTMLElement | null = null;

	constructor(plugin: ScripturePlugin, info: ScriptureRef) {
		super(plugin.app);
		this.plugin = plugin;
		this.info = { ...info, ranges: [...info.ranges] };
		this.slots = activeSlots(plugin.settings);
		this.selected = rangesToSet(info.ranges);
		this.anchor = info.ranges[0]?.start ?? null;
	}

	private onMouseUp = (): void => {
		this.dragging = false;
	};

	onOpen(): void {
		this.modalEl.addClass("scr-reader-modal-shell");
		this.titleEl.setText("Scripture");
		this.scope.register([], "ArrowLeft", (evt) => {
			if (isFormField(evt.target)) return true;
			this.prevChapter();
			return false;
		});
		this.scope.register([], "ArrowRight", (evt) => {
			if (isFormField(evt.target)) return true;
			this.nextChapter();
			return false;
		});
		this.modalEl.ownerDocument.addEventListener("mouseup", this.onMouseUp);
		this.render();
	}

	onClose(): void {
		this.renderGen++;
		this.modalEl.ownerDocument.removeEventListener("mouseup", this.onMouseUp);
		this.contentEl.empty();
		if (this.plugin.reader === this) this.plugin.reader = null;
	}

	private selectedSet(): Set<number> {
		return this.selected;
	}

	private selectedRef(): ScriptureRef {
		const ranges = setToRanges(this.selected);
		const ref = buildRef(this.info.canon, this.info.chapters, this.info.chapter, ranges);
		return ref ?? { ...this.info, ranges: [], ref: `${this.info.canon} ${this.info.chapter}` };
	}

	private go(next: ScriptureRef): void {
		this.info = { ...next, ranges: [...next.ranges] };
		this.selected = rangesToSet(next.ranges);
		this.anchor = next.ranges[0]?.start ?? null;
		this.plugin.settings.lastCanon = next.canon;
		this.plugin.settings.lastChapter = next.chapter;
		this.plugin.scheduleSaveSettings();
		this.render();
	}

	private prevChapter(): void {
		const step = stepChapter(this.info.canon, this.info.chapter, -1);
		if (!step) return;
		const next = buildRef(step.canon, step.chapters, step.chapter, []);
		if (next) this.go(next);
	}

	private nextChapter(): void {
		const step = stepChapter(this.info.canon, this.info.chapter, 1);
		if (!step) return;
		const next = buildRef(step.canon, step.chapters, step.chapter, []);
		if (next) this.go(next);
	}

	private selectVerse(n: number, opts: { extend?: boolean; toggle?: boolean }): void {
		if (opts.toggle) {
			if (this.selected.has(n)) this.selected.delete(n);
			else this.selected.add(n);
			this.anchor = n;
		} else if (opts.extend && this.anchor != null) {
			const lo = Math.min(this.anchor, n);
			const hi = Math.max(this.anchor, n);
			this.selected = new Set<number>();
			for (let i = lo; i <= hi; i++) this.selected.add(i);
		} else {
			this.selected = new Set([n]);
			this.anchor = n;
		}
		this.refreshSelection();
	}

	private refreshSelection(): void {
		const set = this.selectedSet();
		this.contentEl.querySelectorAll<HTMLElement>("[data-verse]").forEach((el) => {
			const n = parseInt(el.dataset.verse || "", 10);
			el.toggleClass("is-selected", Number.isFinite(n) && set.has(n));
		});
		if (this.linksEl?.isConnected) {
			this.linksEl.empty();
			this.appendStudyLinks(this.linksEl);
		}
	}

	private bindVerseClicks(body: HTMLElement): void {
		body.addEventListener("mousedown", (e) => {
			const t = closestEl(e, "[data-verse]");
			if (!t) return;
			const n = parseInt(t.dataset.verse || "", 10);
			if (!Number.isFinite(n) || n < 1) return;
			this.dragging = !(e.ctrlKey || e.metaKey);
			this.selectVerse(n, {
				extend: e.shiftKey,
				toggle: e.ctrlKey || e.metaKey,
			});
			e.preventDefault();
		});
		body.addEventListener("mouseover", (e) => {
			if (!this.dragging) return;
			const t = closestEl(e, "[data-verse]");
			if (!t) return;
			const n = parseInt(t.dataset.verse || "", 10);
			if (Number.isFinite(n) && n >= 1) this.selectVerse(n, { extend: true });
		});
		body.addEventListener("mouseup", () => {
			this.dragging = false;
		});
	}

	render(): void {
		const gen = ++this.renderGen;
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass("scr-reader-modal");

		const bar = contentEl.createDiv({ cls: "scr-reader-toolbar" });
		const prev = bar.createEl("button", {
			cls: "scr-reader-nav",
			text: "‹",
			attr: { type: "button", "aria-label": "Previous chapter", title: "Previous chapter" },
		});
		prev.onclick = () => this.prevChapter();

		this.mountBookSelect(bar);
		this.mountChapterSelect(bar);

		const lookup = bar.createEl("input", {
			cls: "scr-reader-lookup",
			attr: { type: "text", placeholder: "Rom 1:1-4, 6-8", "aria-label": "Jump to reference" },
		});
		lookup.value = this.info.ref;
		lookup.addEventListener("keydown", (e) => {
			if (e.key === "Enter") {
				const parsed = parseReference(lookup.value);
				if (!parsed) {
					new Notice("Scripture: could not recognise that reference.");
					return;
				}
				this.go(parsed);
			}
		});

		const next = bar.createEl("button", {
			cls: "scr-reader-nav",
			text: "›",
			attr: { type: "button", "aria-label": "Next chapter", title: "Next chapter" },
		});
		next.onclick = () => this.nextChapter();

		const cols = contentEl.createDiv({ cls: "scr-reader-columns" });
		this.slots = activeSlots(this.plugin.settings);
		for (let i = 0; i < this.slots.length; i++) {
			this.renderColumn(cols, i, gen);
		}

		const foot = contentEl.createDiv({ cls: "scr-reader-footer" });
		this.linksEl = foot.createDiv({ cls: "scr-reader-links" });
		this.appendStudyLinks(this.linksEl);
		const actions = foot.createDiv({ cls: "scr-reader-actions" });
		actions.createEl("button", { text: "Copy reference" }).onclick = () => {
			void navigator.clipboard.writeText(shortRef(this.selectedRef()));
			new Notice("Copied reference.");
		};
		actions.createEl("button", { text: "Copy text" }).onclick = () => void this.copyText();
		actions.createEl("button", { text: "Insert reference" }).onclick = () => this.insertRef();
		actions.createEl("button", { cls: "mod-cta", text: "Insert text" }).onclick = () =>
			void this.insertText();
	}

	private renderColumn(parent: HTMLElement, index: number, gen: number): void {
		const key = this.slots[index];
		const collapsed = this.plugin.settings.collapsedSlots[index] === true;
		const col = parent.createDiv({ cls: "scr-reader-col" });
		if (collapsed) col.addClass("is-collapsed");

		const head = col.createDiv({ cls: "scr-reader-col-head" });
		const toggle = head.createEl("button", {
			cls: "scr-reader-col-toggle",
			attr: {
				type: "button",
				"aria-label": collapsed ? "Expand column" : "Collapse column",
				"aria-expanded": collapsed ? "false" : "true",
				title: collapsed ? "Expand column" : "Collapse column",
			},
			text: collapsed ? "›" : "‹",
		});
		toggle.addEventListener("click", (e) => {
			e.preventDefault();
			this.toggleColumn(index, col, toggle);
		});
		head.addEventListener("click", (e) => {
			if (!col.hasClass("is-collapsed")) return;
			if (closestEl(e, "button, select")) return;
			this.toggleColumn(index, col, toggle);
		});

		const sel = head.createEl("select", { cls: "scr-reader-col-select" });
		this.fillVersionSelect(sel, key);
		sel.addEventListener("change", () => {
			this.slots[index] = sel.value;
			this.persistSlots();
			this.render();
		});
		head.createDiv({
			cls: "scr-reader-col-label",
			text: key.toUpperCase(),
		});

		const body = col.createDiv({ cls: "scr-reader-col-body" });
		body.setText("Loading…");
		this.bindVerseClicks(body);
		void this.fillColumn(body, key, gen);
	}

	private toggleColumn(index: number, col: HTMLElement, toggle: HTMLElement): void {
		const slots = this.plugin.settings.collapsedSlots;
		const collapsing = !slots[index];
		if (collapsing) {
			const expanded = this.slots.filter((_, i) => !slots[i]).length;
			if (expanded <= 1) {
				new Notice("Keep at least one translation open.");
				return;
			}
		}
		slots[index] = collapsing;
		col.toggleClass("is-collapsed", collapsing);
		toggle.setText(collapsing ? "›" : "‹");
		toggle.setAttr("aria-expanded", collapsing ? "false" : "true");
		toggle.setAttr("aria-label", collapsing ? "Expand column" : "Collapse column");
		toggle.setAttr("title", collapsing ? "Expand column" : "Collapse column");
		void this.plugin.saveSettings();
	}

	private async fillColumn(body: HTMLElement, key: string, gen: number): Promise<void> {
		try {
			const verses = await fetchChapter(
				this.plugin.cache,
				this.info.canon,
				this.info.chapter,
				key,
			);
			if (gen !== this.renderGen || !body.isConnected) return;
			body.empty();
			renderVerses(body, verses, {
				showNumbers: true,
				selectable: true,
				selected: this.selectedSet(),
			});
		} catch (err) {
			if (gen !== this.renderGen || !body.isConnected) return;
			const msg = err instanceof Error && err.message ? err.message : "Could not load this translation.";
			body.setText(msg);
		}
	}

	private mountBookSelect(parent: HTMLElement): void {
		const options: ComboOption[] = BOOKS.map((book) => ({
			value: book.canon,
			label: book.canon,
			hint: book.abbr,
			search: [book.canon, book.abbr, ...book.aliases].join(" ").toLowerCase(),
			group: book.num <= 39 ? "Old Testament" : "New Testament",
		}));
		mountSearchSelect(parent, {
			cls: "is-book",
			placeholder: "Book",
			ariaLabel: "Book",
			value: this.info.canon,
			options,
			onChange: (canon) => {
				const book = bookByCanon(canon);
				if (!book) return;
				const chapter = Math.min(this.info.chapter, book.chapters);
				const next = buildRef(book.canon, book.chapters, chapter, []);
				if (next) this.go(next);
			},
		});
	}

	private mountChapterSelect(parent: HTMLElement): void {
		const options: ComboOption[] = [];
		for (let n = 1; n <= this.info.chapters; n++) {
			options.push({
				value: String(n),
				label: String(n),
				search: String(n),
			});
		}
		mountSearchSelect(parent, {
			cls: "is-chapter",
			placeholder: "Ch",
			ariaLabel: "Chapter",
			value: String(this.info.chapter),
			options,
			onChange: (value) => {
				const chapter = parseInt(value, 10);
				const next = buildRef(this.info.canon, this.info.chapters, chapter, []);
				if (next) this.go(next);
			},
		});
	}

	private fillVersionSelect(sel: HTMLSelectElement, current: string): void {
		let lastLang = "";
		let group: HTMLOptGroupElement | null = null;
		for (const v of VERSIONS) {
			if (v.lang !== lastLang) {
				group = sel.createEl("optgroup");
				group.label = v.lang;
				lastLang = v.lang;
			}
			const opt = group!.createEl("option", {
				text: versionLabel(v),
			});
			opt.value = v.key;
		}
		sel.value = current;
	}

	private persistSlots(): void {
		const s = this.plugin.settings;
		s.translation = this.slots[0] || "niv2011";
		s.slot2 = this.slots[1] || "";
		s.slot3 = this.slots[2] || "";
		s.slot4 = this.slots[3] || "";
		void this.plugin.saveSettings();
	}

	private appendStudyLinks(el: HTMLElement): void {
		const info = this.selectedRef();
		const s = this.plugin.settings;
		const add = (label: string, href: string) => {
			const a = el.createEl("a", { cls: "scr-popover-link", text: label, href });
			a.setAttr("target", "_blank");
			a.setAttr("rel", "noopener noreferrer");
		};
		if (s.showGateway) add("Bible Gateway", gatewayUrl(info.ref, s.translation));
		if (s.showBibleHub) add("Bible Hub", bibleHubUrl(info));
		if (s.showLogos) add("Logos", logosWebUrl(info));
		if (s.showBlb) add("Blue Letter Bible", blbUrl(info, s.translation));
	}

	private async selectedVerses(): Promise<Verse[]> {
		const verses = await fetchChapter(
			this.plugin.cache,
			this.info.canon,
			this.info.chapter,
			this.plugin.settings.translation,
		);
		const sel = this.selectedRef();
		return sliceVerses(verses, sel.ranges);
	}

	private insertRef(): void {
		const view = this.app.workspace.getActiveViewOfType(MarkdownView);
		if (!view?.editor) {
			new Notice("Scripture: open a note in Source mode to insert.");
			return;
		}
		insertAtCursor(this.app, shortRef(this.selectedRef()));
		this.close();
	}

	private async insertText(): Promise<void> {
		const view = this.app.workspace.getActiveViewOfType(MarkdownView);
		if (!view?.editor) {
			new Notice("Scripture: open a note in Source mode to insert.");
			return;
		}
		try {
			const verses = await this.selectedVerses();
			if (!verses.length) {
				new Notice("Scripture: those verses are not in this chapter.");
				return;
			}
			const ver = getVersion(this.plugin.settings.translation);
			insertAtCursor(
				this.app,
				formatInsertText(
					this.selectedRef(),
					verses,
					ver.key.toUpperCase(),
					this.plugin.settings.insertTextFormat,
				),
			);
			this.close();
		} catch {
			new Notice("Scripture: could not load the passage.");
		}
	}

	private async copyText(): Promise<void> {
		try {
			const verses = await this.selectedVerses();
			if (!verses.length) {
				new Notice("Scripture: those verses are not in this chapter.");
				return;
			}
			const ver = getVersion(this.plugin.settings.translation);
			await navigator.clipboard.writeText(
				`${versesPlain(verses)}\n— ${this.selectedRef().ref}, ${ver.key.toUpperCase()}`,
			);
			new Notice("Copied text.");
		} catch {
			new Notice("Scripture: could not copy.");
		}
	}
}

export class ReferencePromptModal extends Modal {
	private titleText: string;
	private placeholder: string;
	private onSubmit: (info: ScriptureRef) => void;

	constructor(
		plugin: ScripturePlugin,
		titleText: string,
		placeholder: string,
		onSubmit: (info: ScriptureRef) => void,
	) {
		super(plugin.app);
		this.titleText = titleText;
		this.placeholder = placeholder;
		this.onSubmit = onSubmit;
	}

	onOpen(): void {
		this.titleEl.setText(this.titleText);
		const wrap = this.contentEl.createDiv({ cls: "scr-prompt" });
		const input = wrap.createEl("input", {
			cls: "scr-prompt-input",
			attr: { type: "text", placeholder: this.placeholder },
		});
		input.focus();
		const go = () => {
			const parsed = parseReference(input.value);
			if (!parsed) {
				new Notice("Scripture: could not recognise that reference.");
				return;
			}
			this.close();
			this.onSubmit(parsed);
		};
		input.addEventListener("keydown", (e) => {
			if (e.key === "Enter") go();
		});
		wrap.createEl("button", { cls: "mod-cta", text: "OK" }).onclick = go;
	}

	onClose(): void {
		this.contentEl.empty();
	}
}
