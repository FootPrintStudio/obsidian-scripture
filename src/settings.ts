import { Component, MarkdownRenderer, PluginSettingTab, Setting } from "obsidian";
import type ScripturePlugin from "./main";
import { DEFAULT_SETTINGS } from "./types";
import type { InsertTextFormat, PopoverTrigger } from "./types";
import { VERSIONS, versionLabel } from "./versions";
import bundledReadme from "../README.md";
import bundledGuide from "../docs/GUIDE.md";

async function loadDoc(
	pluginDir: string,
	filename: string,
	fallback: string,
	adapter: { exists: (p: string) => Promise<boolean>; read: (p: string) => Promise<string> },
): Promise<string> {
	const path = `${pluginDir}/${filename}`;
	try {
		if (await adapter.exists(path)) return await adapter.read(path);
	} catch {
		/* ignore */
	}
	return fallback;
}

function renderTabs(
	el: HTMLElement,
	active: string,
	onChange: (id: string) => void,
): void {
	el.empty();
	el.addClass("scr-settings-tabs");
	for (const tab of [
		{ id: "settings", label: "Settings" },
		{ id: "readme", label: "README" },
		{ id: "guide", label: "Guide" },
	]) {
		el.createDiv({
			cls: `scr-settings-tab${active === tab.id ? " is-active" : ""}`,
			text: tab.label,
		}).addEventListener("click", () => {
			if (active !== tab.id) onChange(tab.id);
		});
	}
}

export class ScriptureSettingTab extends PluginSettingTab {
	plugin: ScripturePlugin;
	activeTab = "settings";
	docComponent = new Component();
	private docGen = 0;

	constructor(plugin: ScripturePlugin) {
		super(plugin.app, plugin);
		this.plugin = plugin;
	}

	hide(): void {
		this.docGen++;
		this.docComponent.unload();
	}

	display(): void {
		const gen = ++this.docGen;
		const { containerEl } = this;
		containerEl.empty();
		this.docComponent.unload();
		this.docComponent = new Component();
		containerEl.createEl("h2", { text: "Scripture" });
		const tabs = containerEl.createDiv();
		renderTabs(tabs, this.activeTab, (id) => {
			this.activeTab = id;
			this.display();
		});
		const body = containerEl.createDiv({ cls: "scr-settings-content" });
		const dir =
			this.plugin.manifest.dir ??
			`${this.app.vault.configDir}/plugins/${this.plugin.manifest.id}`;
		if (this.activeTab === "readme") {
			this.renderDoc(body, "scr-readme-panel", "README.md", bundledReadme, dir, gen);
			return;
		}
		if (this.activeTab === "guide") {
			this.renderDoc(body, "scr-guide-panel", "docs/GUIDE.md", bundledGuide, dir, gen);
			return;
		}
		this.displaySettings(body);
	}

	private renderDoc(
		el: HTMLElement,
		cls: string,
		file: string,
		fallback: string,
		dir: string,
		gen: number,
	): void {
		el.empty();
		el.addClass(cls);
		void loadDoc(dir, file, fallback, this.app.vault.adapter).then(async (md) => {
			if (gen !== this.docGen || !el.isConnected) return;
			try {
				await MarkdownRenderer.render(this.app, md, el, "", this.docComponent);
			} catch {
				if (gen !== this.docGen || !el.isConnected) return;
				el.setText("Could not render this document.");
			}
		});
	}

	private versionDropdown(
		container: HTMLElement,
		name: string,
		desc: string,
		value: string,
		allowOff: boolean,
		onChange: (v: string) => Promise<void>,
	): void {
		new Setting(container)
			.setName(name)
			.setDesc(desc)
			.addDropdown((d) => {
				if (allowOff) d.addOption("", "Off");
				let lastLang = "";
				for (const v of VERSIONS) {
					const prefix = v.lang !== lastLang ? `— ${v.lang} —  ` : "";
					lastLang = v.lang;
					d.addOption(v.key, `${prefix}${versionLabel(v)}`);
				}
				d.setValue(value).onChange((v) => void onChange(v));
			});
	}

	displaySettings(el: HTMLElement): void {
		el.createEl("p", {
			text: "Highlights Bible references in Reading view. Verse text is fetched online and kept in memory for the session.",
		});

		this.versionDropdown(
			el,
			"Default translation",
			"Primary version for the popover and the first reader column.",
			this.plugin.settings.translation,
			false,
			async (v) => {
				this.plugin.settings.translation = v;
				this.plugin.cache.clear();
				await this.plugin.saveSettings();
			},
		);
		this.versionDropdown(
			el,
			"Parallel column 2",
			"Second reader column. Off hides the column.",
			this.plugin.settings.slot2,
			true,
			async (v) => {
				this.plugin.settings.slot2 = v;
				await this.plugin.saveSettings();
			},
		);
		this.versionDropdown(
			el,
			"Parallel column 3",
			"Third reader column. Off hides the column.",
			this.plugin.settings.slot3,
			true,
			async (v) => {
				this.plugin.settings.slot3 = v;
				await this.plugin.saveSettings();
			},
		);
		this.versionDropdown(
			el,
			"Parallel column 4",
			"Fourth reader column. Off hides the column.",
			this.plugin.settings.slot4,
			true,
			async (v) => {
				this.plugin.settings.slot4 = v;
				await this.plugin.saveSettings();
			},
		);

		new Setting(el)
			.setName("Popover trigger")
			.setDesc("How popovers open on highlighted references. Use Click on touch devices.")
			.addDropdown((d) => {
				d.addOptions({
					click: "Click only",
					hover: "Hover only",
					both: "Hover and click",
				});
				d.setValue(this.plugin.settings.popoverTrigger).onChange(async (v) => {
					this.plugin.settings.popoverTrigger = v as PopoverTrigger;
					await this.plugin.saveSettings();
				});
			});

		new Setting(el).setName("Study links").setHeading();
		const linkToggle = (
			name: string,
			key: "showGateway" | "showBibleHub" | "showLogos" | "showBlb",
		) => {
			new Setting(el).setName(name).addToggle((t) =>
				t.setValue(this.plugin.settings[key]).onChange(async (v) => {
					this.plugin.settings[key] = v;
					await this.plugin.saveSettings();
				}),
			);
		};
		linkToggle("Bible Gateway", "showGateway");
		linkToggle("Bible Hub", "showBibleHub");
		linkToggle("Logos Web App", "showLogos");
		linkToggle("Blue Letter Bible", "showBlb");

		new Setting(el)
			.setName("Insert text format")
			.setDesc("Used when inserting verse text into a note.")
			.addDropdown((d) => {
				d.addOption("blockquote", "Blockquote");
				d.addOption("callout", "Callout");
				d.setValue(this.plugin.settings.insertTextFormat).onChange(async (v) => {
					this.plugin.settings.insertTextFormat = v as InsertTextFormat;
					await this.plugin.saveSettings();
				});
			});

		el.createEl("p", {
			cls: "setting-item-description",
			text: `Defaults match ${DEFAULT_SETTINGS.translation.toUpperCase()} with ESV, NKJV, and NLT as parallel columns.`,
		});
	}
}
