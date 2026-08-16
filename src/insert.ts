import { MarkdownView, Notice } from "obsidian";
import type { App } from "obsidian";
import { shortRef } from "./parse";
import type { InsertTextFormat, ScriptureRef, Verse } from "./types";
import { versesInsertBody } from "./verse-render";

export function insertAtCursor(app: App, text: string): boolean {
	const view = app.workspace.getActiveViewOfType(MarkdownView);
	if (!view?.editor) {
		new Notice("Scripture: open a note in Source mode to insert.");
		return false;
	}
	view.editor.replaceSelection(text);
	return true;
}

export function formatInsertText(
	ref: ScriptureRef,
	verses: Verse[],
	translationLabel: string,
	format: InsertTextFormat,
): string {
	const body = versesInsertBody(verses);
	const label = `${shortRef(ref)}, ${translationLabel}`;
	if (format === "callout") {
		return `> [!bible] ${label}\n> ${body}\n`;
	}
	return `> ${body}\n>\n> — ${label}\n`;
}
