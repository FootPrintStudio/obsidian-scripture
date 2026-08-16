import { ALL_SURFACE, lookupBook } from "./books";
import type { ScriptureRef, VerseRange } from "./types";

function esc(s: string): string {
	return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const BOOK_PART = ALL_SURFACE.map((s) => esc(s).replace(/ /g, "\\s*")).join("|");

const VERSE_ATOM = `\\d{1,3}(?:\\s*[-\\u2013\\u2014]\\s*\\d{1,3})?`;
const VERSE_LIST = `${VERSE_ATOM}(?:\\s*,\\s*${VERSE_ATOM})*`;

// Case-sensitive: avoids matching "job 2 days".
// Group 1 = book, 2 = chapter, 3 = verse list ("1,4" or "1-4, 6-8").
const REF_PATTERN = `(${BOOK_PART})\\.?\\s*(\\d{1,3})(?::(${VERSE_LIST}))?`;

export const CONT_PATTERN = new RegExp(
	`^(\\s+)(\\d{1,3})(?::(${VERSE_LIST}))?`,
);

export function newRefRe(): RegExp {
	return new RegExp(REF_PATTERN, "g");
}

/** Psalm 119 is 176 verses; cap so 1–999 cannot freeze the reader. */
export const MAX_VERSE = 200;

export function parseVerseList(spec: string): VerseRange[] | null {
	const trimmed = spec.trim();
	if (!trimmed) return [];
	const ranges: VerseRange[] = [];
	for (const part of trimmed.split(/\s*,\s*/)) {
		if (!part) return null;
		const m = part.match(/^(\d{1,3})(?:\s*[-\u2013\u2014]\s*(\d{1,3}))?$/);
		if (!m) return null;
		let start = parseInt(m[1], 10);
		let end = m[2] ? parseInt(m[2], 10) : start;
		if (start < 1 || end < 1) return null;
		if (end < start) {
			const lo = end;
			end = start;
			start = lo;
		}
		if (start > MAX_VERSE) return null;
		end = Math.min(end, MAX_VERSE);
		ranges.push({ start, end });
	}
	return mergeRanges(ranges);
}

export function mergeRanges(ranges: VerseRange[]): VerseRange[] {
	const sorted = ranges
		.map((r) => ({ start: r.start, end: r.end }))
		.sort((a, b) => a.start - b.start);
	const out: VerseRange[] = [];
	for (const r of sorted) {
		const last = out[out.length - 1];
		if (last && r.start <= last.end + 1) last.end = Math.max(last.end, r.end);
		else out.push(r);
	}
	return out;
}

export function formatVerseList(ranges: VerseRange[]): string {
	return ranges
		.map((r) => (r.start === r.end ? String(r.start) : `${r.start}-${r.end}`))
		.join(", ");
}

export function formatRef(canon: string, chapter: number, ranges: VerseRange[]): string {
	const list = formatVerseList(ranges);
	return list ? `${canon} ${chapter}:${list}` : `${canon} ${chapter}`;
}

export function shortRef(info: ScriptureRef): string {
	const book = lookupBook(info.canon);
	const name = book?.abbr ?? info.canon;
	return formatRef(name, info.chapter, info.ranges);
}

export function firstVerse(info: ScriptureRef): number | null {
	return info.ranges[0]?.start ?? null;
}

export function verseInRanges(n: number, ranges: VerseRange[]): boolean {
	if (!ranges.length) return true;
	return ranges.some((r) => n >= r.start && n <= r.end);
}

export function rangesToSet(ranges: VerseRange[]): Set<number> {
	const set = new Set<number>();
	for (const r of ranges) {
		const start = Math.max(1, r.start);
		const end = Math.min(r.end, MAX_VERSE);
		for (let i = start; i <= end; i++) set.add(i);
	}
	return set;
}

export function setToRanges(set: Set<number>): VerseRange[] {
	const nums = [...set].sort((a, b) => a - b);
	const ranges: VerseRange[] = [];
	for (const n of nums) {
		const last = ranges[ranges.length - 1];
		if (last && n === last.end + 1) last.end = n;
		else ranges.push({ start: n, end: n });
	}
	return ranges;
}

export function buildRef(
	canon: string,
	chapters: number,
	chapter: number,
	ranges: VerseRange[],
	display?: string,
): ScriptureRef | null {
	if (chapter < 1 || chapter > chapters) return null;
	if (ranges.some((r) => r.start < 1)) return null;
	const merged = mergeRanges(
		ranges.map((r) => ({ start: r.start, end: Math.min(r.end, MAX_VERSE) })),
	);
	const ref = formatRef(canon, chapter, merged);
	return {
		canon,
		chapters,
		chapter,
		ranges: merged,
		ref,
		display: display ?? ref,
	};
}

export function parseMatch(match: RegExpExecArray): ScriptureRef | null {
	const book = lookupBook(match[1]);
	if (!book) return null;
	const chapter = parseInt(match[2], 10);
	const ranges = match[3] ? parseVerseList(match[3]) : [];
	if (ranges == null) return null;
	return buildRef(book.canon, book.chapters, chapter, ranges, match[0]);
}

export function parseReference(text: string): ScriptureRef | null {
	const trimmed = text.trim();
	const re = newRefRe();
	const m = re.exec(trimmed);
	if (!m || m.index !== 0 || m[0].length !== trimmed.length) return null;
	return parseMatch(m);
}

export function parseContinuation(
	bookName: string,
	text: string,
): { info: ScriptureRef; matchLen: number } | null {
	const book = lookupBook(bookName);
	if (!book) return null;
	const m = CONT_PATTERN.exec(text);
	if (!m) return null;
	const chapter = parseInt(m[2], 10);
	const ranges = m[3] ? parseVerseList(m[3]) : [];
	if (ranges == null) return null;
	const info = buildRef(book.canon, book.chapters, chapter, ranges, m[0]);
	if (!info) return null;
	return { info, matchLen: m[0].length };
}

export function findRefAtOffset(line: string, offset: number): ScriptureRef | null {
	const re = newRefRe();
	let m: RegExpExecArray | null;
	while ((m = re.exec(line))) {
		const start = m.index;
		const end = start + m[0].length;
		if (offset >= start && offset <= end) return parseMatch(m);
	}
	return parseReference(line);
}

export function sliceVerses<T extends { verse: number }>(
	verses: T[],
	ranges: VerseRange[],
): T[] {
	if (!ranges.length) return verses;
	return verses.filter((v) => verseInRanges(v.verse, ranges));
}
