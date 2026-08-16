# Scripture guide

## In-text references

Type a standard reference in a note. Scripture highlights it in Reading view:

```
Rom 16:1-17
John 3:16
1 Cor 13
Psalm 23:1-6
Romans 1:1,4
Romans 1:1-4, 6-8
```

Abbreviations and full names both work (`Rom` / `Romans`, `1 Jn` / `1 John` / `I John`). Matching is case-sensitive so ordinary words such as `job 2 days` are not treated as scripture.

Comma lists and extra ranges stay in the **same chapter** of the same book (`Romans 1:1,4` and `Romans 1:1-4, 6-8`). Cross-chapter spans are not detected.

Markdown is never rewritten. Leave references as plain text.

## Popover

- **Click** pins the popover (default).
- **Hover** can be turned on in settings (or use Both).
- Translation switcher in the popover header.
- Footer: Open in reader, plus study links you have enabled.
- Ctrl/Cmd-click or middle-click skips the popover and opens the reader.

Click outside the popover to dismiss it.

## Reader

Open from the popover, or via **Scripture: Open reader**.

- **Book** field: type a name or abbreviation (`Rom`, `1 Cor`) and pick from the list.
- **Chapter** field: type a number, or scroll the list.
- Lookup field accepts a full reference such as `John 3:16` or `Romans 1:1-4, 6-8`.
- Previous / next chapter, or Left / Right arrow keys. At the end of a book, navigation continues into the next book (Malachi → Matthew, Revelation → Genesis).
- Arrow keys are ignored while a search field is focused so they do not steal typing.
- Up to four translation columns. Empty slots in settings hide a column.
- Collapse a column with **‹** in its header (or click the thin strip to expand it again). At least one column stays open. Collapse state is remembered.
- Click a verse number to select it. Shift-click or drag for a contiguous range. Ctrl/Cmd-click adds or removes a verse so you can build lists like `1,4` or `1-4, 6-8`.
- **Insert reference** writes `Rom 16:1-17` at the Source-mode cursor.
- **Insert text** writes a blockquote (or callout). Verse numbers are italic superscripts: `<sup>*16*</sup>`.

If no note is open in Source mode, insert commands show a notice instead of failing silently.

## Translations

Some editions only include one testament. The picker marks them **OT** or **NT**:

- **OT only:** Westminster Leningrad Codex, Septuagint, English Septuagint
- **NT only:** Tischendorf Greek NT, Textus Receptus, Delitzsch Hebrew NT, Cherokee NT, Open English Bible (the public API currently serves NT text)

Choosing a book the edition does not contain shows a short explanation in that column instead of a generic load error.

## Lexicon Nexus

If Lexicon has already wrapped a book name (`Romans`), Scripture attaches to the following `16:1-17` rather than replacing the Lexicon span. Glossary terms stay with Lexicon; passage references stay with Scripture.

## Sources

Text is fetched on demand from bolls.life and bible-api.com. A chapter is cached in memory until Obsidian restarts. No Bible files are stored in the vault or the plugin folder.

## BRAT install

Install from [FootPrintStudio/obsidian-scripture](https://github.com/FootPrintStudio/obsidian-scripture) with BRAT 1.1.0 or later. This Guide and the README are bundled in the plugin, so **Settings → README** and **Settings → Guide** work after a BRAT download even though GitHub Releases only attach `main.js`, `manifest.json`, and `styles.css`.
