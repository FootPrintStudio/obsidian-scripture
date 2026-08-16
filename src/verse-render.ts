import type { Verse } from "./types";

export function renderVerses(
	container: HTMLElement,
	verses: Verse[],
	opts?: { showNumbers?: boolean; selectable?: boolean; selected?: Set<number> },
): void {
	if (!verses.length) {
		container.setText("No text.");
		return;
	}
	const showNumbers = opts?.showNumbers ?? verses.length > 1;
	const selectable = opts?.selectable ?? false;
	const selected = opts?.selected ?? new Set<number>();
	const explicit = verses.some((v) => v.para);
	let para: HTMLElement | null = null;
	let poem: HTMLElement | null = null;
	let paraVerses = 0;
	let quoteDepth = 0;

	const closePara = () => {
		para = null;
		paraVerses = 0;
		quoteDepth = 0;
	};

	const addVn = (parent: HTMLElement, verse: number) => {
		const vn = parent.createSpan({ cls: "scr-vn", text: String(verse) });
		if (selectable) {
			vn.dataset.verse = String(verse);
			if (selected.has(verse)) vn.addClass("is-selected");
		}
	};

	for (const v of verses) {
		if (v.heading) {
			closePara();
			poem = null;
			container.createDiv({ cls: "scr-h", text: v.heading });
		}
		if (v.inscription) {
			closePara();
			poem = null;
			container.createDiv({ cls: "scr-inscr", text: v.inscription });
		}
		if (!v.text) continue;
		const lines = v.text.split("\n");
		if (lines.length > 1 || v.poet) {
			closePara();
			if (v.para) poem = null;
			if (!poem) poem = container.createDiv({ cls: "scr-poem" });
			lines.forEach((line, i) => {
				const indented = line.startsWith("\t");
				const ln = poem!.createDiv({
					cls: indented ? "scr-line scr-line-in" : "scr-line",
				});
				if (selectable) {
					ln.addClass("scr-verse");
					ln.dataset.verse = String(v.verse);
					if (selected.has(v.verse)) ln.addClass("is-selected");
				}
				if (i === 0 && showNumbers) addVn(ln, v.verse);
				ln.appendText(line.replace(/^\t+/, ""));
			});
		} else {
			poem = null;
			if (explicit && v.para) closePara();
			if (!para) para = container.createDiv({ cls: "scr-p" });
			if (selectable) {
				const wrap = para.createSpan({ cls: "scr-verse" });
				wrap.dataset.verse = String(v.verse);
				if (selected.has(v.verse)) wrap.addClass("is-selected");
				if (showNumbers) addVn(wrap, v.verse);
				wrap.appendText(v.text + " ");
			} else {
				if (showNumbers) addVn(para, v.verse);
				para.appendText(v.text + " ");
			}
			if (!explicit) {
				paraVerses++;
				quoteDepth += (v.text.match(/“/g) || []).length;
				quoteDepth -= (v.text.match(/”/g) || []).length;
				if (
					paraVerses >= 3 &&
					/[.!?”"’)]$/.test(v.text) &&
					(quoteDepth <= 0 || paraVerses >= 8)
				) {
					closePara();
				}
			}
		}
	}
}

function verseLine(v: Verse): string {
	return v.text.replace(/\n/g, " ").replace(/\t/g, " ").trim();
}

export function versesPlain(verses: Verse[]): string {
	return verses
		.filter((v) => v.text)
		.map((v) => `${v.verse} ${verseLine(v)}`)
		.join(" ");
}

export function versesInsertBody(verses: Verse[]): string {
	return verses
		.filter((v) => v.text)
		.map((v) => `<sup>*${v.verse}*</sup> ${verseLine(v)}`)
		.join(" ");
}
