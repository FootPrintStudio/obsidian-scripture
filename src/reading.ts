import { lookupBook } from "./books";
import { newRefRe, parseContinuation, parseMatch, parseVerseList } from "./parse";
import type { ScriptureRef } from "./types";

const MAX_TEXT_LEN = 10_000;
const SKIP_TAGS = new Set([
	"A",
	"BUTTON",
	"CANVAS",
	"CODE",
	"EMBED",
	"IFRAME",
	"INPUT",
	"MATH",
	"PRE",
	"SCRIPT",
	"SELECT",
	"STYLE",
	"SVG",
	"TEXTAREA",
	"VIDEO",
	"AUDIO",
]);

function shouldSkip(node: Node, root: HTMLElement): boolean {
	let p = node.parentElement;
	while (p && p !== root) {
		if (SKIP_TAGS.has(p.tagName)) return true;
		if (p.classList.contains("scr-ref")) return true;
		if (p.classList.contains("lxn-term")) return true;
		if (p.classList.contains("mjx-container")) return true;
		p = p.parentElement;
	}
	return false;
}

export function createRefEl(display: string, info: ScriptureRef): HTMLSpanElement {
	const el = document.createElement("span");
	el.className = "scr-ref";
	el.textContent = display;
	el.setAttribute("role", "link");
	el.tabIndex = 0;
	el.dataset.canon = info.canon;
	el.dataset.chapter = String(info.chapter);
	el.dataset.chapters = String(info.chapters);
	el.dataset.ref = info.ref;
	const list = info.ranges
		.map((r) => (r.start === r.end ? String(r.start) : `${r.start}-${r.end}`))
		.join(",");
	if (list) el.dataset.verses = list;
	return el;
}

export function readInfo(el: HTMLElement): ScriptureRef | null {
	const ds = el.dataset;
	if (!ds.ref || !ds.canon) return null;
	const chapter = parseInt(ds.chapter || "", 10);
	const chapters = parseInt(ds.chapters || "", 10);
	if (!Number.isFinite(chapter) || !Number.isFinite(chapters) || chapter < 1 || chapters < 1) {
		return null;
	}
	return {
		canon: ds.canon,
		chapter,
		chapters,
		ranges: parseVerseList(ds.verses || "") ?? [],
		ref: ds.ref,
		display: el.textContent || ds.ref,
	};
}

function replaceInTextNode(node: Text): void {
	const text = node.nodeValue;
	if (!text) return;
	const re = newRefRe();
	let match: RegExpExecArray | null;
	let last = 0;
	let frag: DocumentFragment | null = null;

	while ((match = re.exec(text))) {
		const info = parseMatch(match);
		if (!info) continue;
		if (!frag) frag = document.createDocumentFragment();
		if (match.index > last) {
			frag.appendChild(document.createTextNode(text.slice(last, match.index)));
		}
		frag.appendChild(createRefEl(match[0], info));
		last = match.index + match[0].length;
	}

	if (frag) {
		if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
		node.parentNode?.replaceChild(frag, node);
	}
}

function tryLexiconContinuation(node: Text): void {
	const prev = node.previousSibling;
	if (!(prev instanceof HTMLElement) || !prev.classList.contains("lxn-term")) return;
	const bookName = (prev.textContent || "").trim();
	if (!lookupBook(bookName)) return;
	const text = node.nodeValue;
	if (!text) return;
	const cont = parseContinuation(bookName, text);
	if (!cont) return;
	const frag = document.createDocumentFragment();
	frag.appendChild(createRefEl(text.slice(0, cont.matchLen), cont.info));
	if (cont.matchLen < text.length) {
		frag.appendChild(document.createTextNode(text.slice(cont.matchLen)));
	}
	node.parentNode?.replaceChild(frag, node);
}

export function processReadingEl(root: HTMLElement): void {
	try {
		const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
			acceptNode: (n) => {
				if (!n.nodeValue || n.nodeValue.length > MAX_TEXT_LEN) {
					return NodeFilter.FILTER_REJECT;
				}
				if (shouldSkip(n, root)) return NodeFilter.FILTER_REJECT;
				return NodeFilter.FILTER_ACCEPT;
			},
		});

		const targets: Text[] = [];
		let n: Node | null;
		while ((n = walker.nextNode())) targets.push(n as Text);

		for (const node of targets) {
			if (!node.isConnected) continue;
			try {
				if (/\d/.test(node.nodeValue || "")) replaceInTextNode(node);
			} catch {
				/* skip a bad node rather than abort the whole note */
			}
		}

		const walker2 = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
			acceptNode: (n) => {
				if (!n.nodeValue || n.parentElement?.classList.contains("scr-ref")) {
					return NodeFilter.FILTER_REJECT;
				}
				if (shouldSkip(n, root)) return NodeFilter.FILTER_REJECT;
				return NodeFilter.FILTER_ACCEPT;
			},
		});
		const leftovers: Text[] = [];
		while ((n = walker2.nextNode())) leftovers.push(n as Text);
		for (const node of leftovers) {
			if (!node.isConnected) continue;
			try {
				tryLexiconContinuation(node);
			} catch {
				/* ignore */
			}
		}
	} catch {
		/* ignore */
	}
}
