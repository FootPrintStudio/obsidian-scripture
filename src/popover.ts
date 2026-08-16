import { Platform } from "obsidian";
import { closestEl, eventElement } from "./dom";
import { fetchChapter } from "./fetch";
import { bibleHubUrl, blbUrl, gatewayUrl, logosWebUrl } from "./links";
import { sliceVerses } from "./parse";
import { readInfo } from "./reading";
import type ScripturePlugin from "./main";
import type { ScriptureRef } from "./types";
import { renderVerses } from "./verse-render";
import { VERSIONS } from "./versions";

const HOVER_DELAY = 200;

export class PopoverManager {
	private plugin: ScripturePlugin;
	private el!: HTMLElement;
	private pinnedEl: HTMLElement | null = null;
	private hoverEl: HTMLElement | null = null;
	private hoverTimer: number | null = null;
	private token: object | null = null;
	private popTarget: HTMLElement | null = null;

	constructor(plugin: ScripturePlugin) {
		this.plugin = plugin;
	}

	mount(): void {
		this.el = document.body.createDiv({ cls: "scr-popover" });
		this.el.hide();
		this.attachPluginEvents();
	}

	private attachPluginEvents(): void {
		const { plugin } = this;
		if (!Platform.isMobile) {
			plugin.registerDomEvent(document, "mouseover", (e) => {
				const trigger = plugin.settings.popoverTrigger;
				if (trigger !== "hover" && trigger !== "both") return;
				const t = closestEl(e, ".scr-ref");
				if (!t || t === this.hoverEl) return;
				if (this.pinnedEl && this.pinnedEl !== t) return;
				this.hoverEl = t;
				const info = readInfo(t);
				if (info) this.scheduleShow(t, info, false);
			});
			plugin.registerDomEvent(document, "mouseout", (e) => {
				const trigger = plugin.settings.popoverTrigger;
				if (trigger !== "hover" && trigger !== "both") return;
				const t = closestEl(e, ".scr-ref");
				if (!t || t !== this.hoverEl) return;
				const related = (e as MouseEvent).relatedTarget;
				if (related instanceof Node && t.contains(related)) return;
				this.hoverEl = null;
				if (this.pinnedEl !== t) this.scheduleHide();
			});
		}

		plugin.registerDomEvent(document, "click", (e) => {
			const t = closestEl(e, ".scr-ref");
			if (!t) {
				const node = eventElement(e) ?? (e.target instanceof Node ? e.target : null);
				if (!node || !this.el.contains(node)) this.hidePinned();
				return;
			}
			if ((e as MouseEvent).ctrlKey || (e as MouseEvent).metaKey) {
				e.preventDefault();
				e.stopPropagation();
				this.closeAll();
				const info = readInfo(t);
				if (info) plugin.openReader(info);
				return;
			}
			const trigger = plugin.settings.popoverTrigger;
			if (trigger === "hover" && !Platform.isMobile) {
				e.preventDefault();
				e.stopPropagation();
				const info = readInfo(t);
				if (info) plugin.openReader(info);
				return;
			}
			e.preventDefault();
			e.stopPropagation();
			if (this.pinnedEl === t) {
				this.hidePinned();
				return;
			}
			const info = readInfo(t);
			if (info) this.show(t, info, true);
		});

		plugin.registerDomEvent(document, "auxclick", (e) => {
			if (e.button !== 1) return;
			const t = closestEl(e, ".scr-ref");
			if (!t) return;
			e.preventDefault();
			e.stopPropagation();
			this.closeAll();
			const info = readInfo(t);
			if (info) plugin.openReader(info);
		});

		this.el.addEventListener("mouseenter", () => {
			if (this.hoverTimer) window.clearTimeout(this.hoverTimer);
		});
		this.el.addEventListener("mouseleave", () => {
			if (!this.pinnedEl) this.scheduleHide();
		});

		plugin.registerDomEvent(
			window,
			"scroll",
			(e) => {
				if (this.el.style.display === "none") return;
				const node = e.target instanceof Node ? e.target : null;
				if (node && this.el.contains(node)) return;
				const t = this.popTarget;
				if (!t || !t.isConnected) return this.closeAll();
				const r = t.getBoundingClientRect();
				if (r.bottom < 0 || r.top > window.innerHeight) return this.closeAll();
				this.position(t);
			},
			true,
		);

		plugin.registerEvent(plugin.app.workspace.on("layout-change", () => this.closeAll()));
	}

	scheduleShow(target: HTMLElement, info: ScriptureRef, pin: boolean): void {
		if (this.hoverTimer) window.clearTimeout(this.hoverTimer);
		this.hoverTimer = window.setTimeout(() => this.show(target, info, pin), HOVER_DELAY);
	}

	scheduleHide(): void {
		if (this.hoverTimer) window.clearTimeout(this.hoverTimer);
		this.hoverTimer = window.setTimeout(() => {
			if (!this.pinnedEl) this.hideHover();
		}, 260);
	}

	show(target: HTMLElement, info: ScriptureRef, pin: boolean): void {
		if (pin) this.hidePinned();
		else this.hideHover();
		this.popTarget = target;
		if (pin) {
			this.pinnedEl = target;
			this.el.addClass("is-pinned");
		} else {
			this.el.removeClass("is-pinned");
		}
		void this.render(target, info);
		this.el.show();
		this.position(target);
	}

	private async render(target: HTMLElement, info: ScriptureRef): Promise<void> {
		const token = {};
		this.token = token;
		const pop = this.el;
		pop.empty();

		const head = pop.createDiv({ cls: "scr-popover-title" });
		head.createSpan({ text: info.ref });
		head.appendChild(this.buildVersionSelect(() => void this.render(target, info)));

		const body = pop.createDiv({ cls: "scr-popover-body" });
		body.setText("Loading…");

		const foot = pop.createDiv({ cls: "scr-popover-footer" });
		const open = foot.createEl("a", { cls: "scr-popover-link", text: "Open in reader", href: "#" });
		open.addEventListener("click", (e) => {
			e.preventDefault();
			e.stopPropagation();
			this.closeAll();
			this.plugin.openReader(info);
		});
		this.appendStudyLinks(foot, info);

		this.position(target);

		try {
			const verses = await fetchChapter(
				this.plugin.cache,
				info.canon,
				info.chapter,
				this.plugin.settings.translation,
			);
			if (this.token !== token || !pop.isConnected) return;
			const show = sliceVerses(verses, info.ranges);
			body.empty();
			renderVerses(body, show);
			this.position(target);
		} catch (err) {
			if (this.token !== token || !pop.isConnected) return;
			body.setText(
				err instanceof Error && err.message
					? err.message
					: "Could not load this passage.",
			);
		}
	}

	private buildVersionSelect(onChange: () => void): HTMLSelectElement {
		const sel = document.createElement("select");
		sel.className = "scr-popover-select";
		let lastLang = "";
		let group: HTMLOptGroupElement | null = null;
		for (const v of VERSIONS) {
			if (v.lang !== lastLang) {
				group = sel.createEl("optgroup");
				group.label = v.lang;
				lastLang = v.lang;
			}
			const opt = group!.createEl("option", { text: v.key.toUpperCase() });
			opt.value = v.key;
		}
		sel.value = this.plugin.settings.translation;
		sel.addEventListener("click", (e) => e.stopPropagation());
		sel.addEventListener("change", async (e) => {
			e.stopPropagation();
			this.plugin.settings.translation = sel.value;
			await this.plugin.saveSettings();
			onChange();
		});
		return sel;
	}

	private appendStudyLinks(foot: HTMLElement, info: ScriptureRef): void {
		const s = this.plugin.settings;
		const add = (label: string, href: string) => {
			const a = foot.createEl("a", { cls: "scr-popover-link", text: label, href });
			a.setAttr("target", "_blank");
			a.setAttr("rel", "noopener noreferrer");
			a.addEventListener("click", (e) => e.stopPropagation());
		};
		if (s.showGateway) add("Bible Gateway", gatewayUrl(info.ref, s.translation));
		if (s.showBibleHub) add("Bible Hub", bibleHubUrl(info));
		if (s.showLogos) add("Logos", logosWebUrl(info));
		if (s.showBlb) add("Blue Letter Bible", blbUrl(info, s.translation));
	}

	position(target: HTMLElement): void {
		if (!target.isConnected) return;
		const r = target.getBoundingClientRect();
		this.el.style.maxWidth = Math.min(320, window.innerWidth - 16) + "px";
		const pw = this.el.offsetWidth;
		const ph = this.el.offsetHeight;
		const margin = 8;
		let left = r.left;
		if (left + pw > window.innerWidth - margin) left = window.innerWidth - margin - pw;
		if (left < margin) left = margin;
		let top = r.bottom + 6;
		if (top + ph > window.innerHeight - margin && r.top - ph - 6 > margin) {
			top = r.top - ph - 6;
		}
		this.el.style.left = `${Math.round(left)}px`;
		this.el.style.top = `${Math.round(top)}px`;
	}

	closeAll(): void {
		this.hideHover();
		this.hidePinned();
	}

	hideHover(): void {
		if (this.hoverTimer) window.clearTimeout(this.hoverTimer);
		if (!this.pinnedEl) {
			this.el.hide();
			this.el.empty();
			this.popTarget = null;
			this.token = null;
		}
		this.hoverEl = null;
	}

	hidePinned(): void {
		this.pinnedEl = null;
		this.el.removeClass("is-pinned");
		this.el.hide();
		this.el.empty();
		this.popTarget = null;
		this.token = null;
	}

	unload(): void {
		this.closeAll();
		this.el?.remove();
	}
}
