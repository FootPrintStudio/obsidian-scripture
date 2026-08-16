# Scripture

FootPrintStudio Bible plugin for Obsidian — Reading-view references, Lexicon-style popovers, and a parallel-translation reader.

Repository: [FootPrintStudio/obsidian-scripture](https://github.com/FootPrintStudio/obsidian-scripture)

Scripture highlights in-text references such as `Rom 16:1-17` or `Romans 1:1-4, 6-8`, shows the passage in a popover, and opens a reader with up to four translations. Verse text is fetched online and cached in memory for the session — no Bible files are bundled.

Lexicon Nexus remains the glossary plugin. Scripture does not index dictionary files and does not highlight a bare book name.

## Quick start

1. Enable **Scripture** under Community plugins.
2. Open a note in **Reading view** — references are underlined.
3. Click a reference to pin the popover, or Ctrl/Cmd-click to open the reader.

See **Settings → Guide** in Obsidian for the full usage notes.

## Installation

### BRAT (recommended)

Not in the Obsidian Community Plugins catalog. Install via [BRAT](https://github.com/TfTHacker/obsidian42-brat) **1.1.0 or later**:

1. Enable **BRAT** in Community Plugins.
2. Command **BRAT: Add a beta plugin for testing** → `FootPrintStudio/obsidian-scripture`
3. Choose the latest release (or a frozen version).

BRAT installs from a GitHub Release that includes `main.js`, `manifest.json`, `styles.css`, and `versions.json`. After install, reload Obsidian or toggle the plugin.

### Manual (development)

Clone into `.obsidian/plugins/scripture/`, run `bash build.sh`, enable under Community plugins.

## Commands

| Command | Action |
|---------|--------|
| Open reader | Open the Scripture reader at the last passage (or Genesis 1) |
| Open at selection | Open the reader at the reference under the cursor |
| Insert reference | Prompt for a reference and insert `Rom 16:1-17` at the cursor |
| Insert text | Prompt, fetch, and insert the passage as a quote |

## Reading view

References are detected in **Reading view only**. Click (default) pins a popover. Hover can be enabled in settings. Ctrl/Cmd-click or middle-click opens the reader directly.

## Reader

- Searchable **book** and **chapter** fields, plus a lookup box for `John 3:16` or `Romans 1:1-4, 6-8`.
- Previous / next chapter (or Left / Right arrow keys) turns over to the adjoining book. Genesis 1 wraps to Revelation 22.
- Up to four translation columns. Empty slots in settings hide a column. Collapse a column with **‹**; at least one stays open.
- Click a verse to select it. Shift-click or drag for a range. Ctrl/Cmd-click toggles verses (`1,4` or `1-4, 6-8`).
- Insert a short reference or quoted text into Source mode. Verse numbers are italic superscripts: `<sup>*16*</sup>`.

Translations tagged **OT** or **NT** only include that testament.

## Study links

Popover and reader footers can link to Bible Gateway, Bible Hub, the Logos Web App (`app.logos.com`), and optionally Blue Letter Bible. Logos desktop protocols are not used.

## Settings

Default translation, up to three extra parallel columns, popover trigger, which study links to show, and insert-text format (blockquote or callout). The settings UI includes **README** and **Guide** tabs.

## Sources

Text is fetched on demand from [bolls.life](https://bolls.life) and [bible-api.com](https://bible-api.com). A chapter is cached in memory until Obsidian restarts.

## Build

Source lives in `src/`. Production builds:

```bash
bash build.sh
```

That writes `main.js` into this folder. Reload the plugin in Obsidian afterwards.

## License

MIT — see [LICENSE](LICENSE).
