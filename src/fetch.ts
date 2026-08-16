import { requestUrl } from "obsidian";
import { lookupBook } from "./books";
import type { ChapterCache } from "./cache";
import type { Verse } from "./types";
import { getVersion, versionCoversBook } from "./versions";

const BIBLE_API = "https://bible-api.com/";
const BOLLS_API = "https://bolls.life/get-text";

const HEADING_SMALL_WORDS = new Set([
	"a", "an", "and", "as", "at", "but", "by", "for", "from", "in", "is",
	"of", "on", "or", "over", "the", "to", "with",
]);

function decodeEntities(t: string): string {
	return t
		.replace(/&nbsp;/g, " ")
		.replace(/&amp;/g, "&")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&apos;/g, "'");
}

function isHeadingLine(line: string): boolean {
	if (!line || line.length > 48) return false;
	if (/[.,;:!?”"’]$/.test(line)) return false;
	if (!/^[A-Z0-9“‘]/.test(line)) return false;
	for (const w of line.split(" ")) {
		const c = w.replace(/^[“”"'‘’(]+/, "").charAt(0);
		if (!c) return false;
		if (!/[A-Z0-9]/.test(c) && !HEADING_SMALL_WORDS.has(w.toLowerCase())) return false;
	}
	return true;
}

function parseVerseText(raw: string): { heading: string | null; text: string } {
	let t = raw || "";
	t = t.replace(/<S>[^<]*<\/S>/gi, "").replace(/<sup>[^<]*<\/sup>/gi, "");
	t = t.replace(/<br\s*\/?>/gi, "\n");
	let heading: string | null = null;
	const b = t.match(/^\s*<b>([^<]+)<\/b>\s*/i);
	if (b) {
		heading = decodeEntities(b[1]).replace(/\s+/g, " ").trim();
		t = t.slice(b[0].length);
	}
	t = t.replace(/<[^>]*>/g, "");
	t = decodeEntities(t);
	t = t
		.replace(/[ \t]+/g, " ")
		.replace(/ ?\n ?/g, "\n")
		.replace(/\n{2,}/g, "\n")
		.trim();
	if (!heading) {
		const nl = t.indexOf("\n");
		if (nl > 0) {
			const first = t.slice(0, nl).trim();
			if (isHeadingLine(first)) {
				heading = first;
				t = t.slice(nl + 1).trim();
			}
		}
	}
	return { heading, text: t };
}

function readJson(res: { json?: unknown; text: string }): unknown {
	if (res.json != null) return res.json;
	try {
		return JSON.parse(res.text);
	} catch {
		throw new Error("Could not read this translation.");
	}
}

function verseRows(data: unknown): Array<{ verse: number; text: string }> {
	if (!Array.isArray(data)) throw new Error("Unexpected response from the Bible source.");
	const rows: Array<{ verse: number; text: string }> = [];
	for (const item of data) {
		if (!item || typeof item !== "object") continue;
		const row = item as { verse?: unknown; text?: unknown };
		const verse = Number(row.verse);
		if (!Number.isFinite(verse) || typeof row.text !== "string") continue;
		rows.push({ verse, text: row.text });
	}
	return rows;
}

function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function requestOnce(url: string): Promise<{ status: number; json?: unknown; text: string }> {
	return requestUrl({ url, throw: false });
}

async function requestMaybeRetry(url: string): Promise<{ status: number; json?: unknown; text: string }> {
	let res = await requestOnce(url);
	if (res.status === 429) {
		await sleep(700);
		res = await requestOnce(url);
	}
	return res;
}

const inflight = new Map<string, Promise<Verse[]>>();

async function requestChapter(
	canon: string,
	chapter: number,
	versionKey: string,
): Promise<Verse[]> {
	if (!Number.isFinite(chapter) || chapter < 1) throw new Error("Invalid chapter.");
	const book = lookupBook(canon);
	if (!book) throw new Error("Unknown book.");
	const ver = getVersion(versionKey);
	const covered = versionCoversBook(ver, book.num);
	if (covered) throw new Error(covered);

	let verses: Verse[] = [];

	if (ver.src === "bolls") {
		const url = `${BOLLS_API}/${ver.key.toUpperCase()}/${book.num}/${chapter}/`;
		const res = await requestMaybeRetry(url);
		if (res.status < 200 || res.status >= 300) {
			throw new Error("Could not load this translation.");
		}
		verses = verseRows(readJson(res)).map((x) => ({
			verse: x.verse,
			...parseVerseText(x.text),
		}));
	} else {
		if (!book.usfm) throw new Error("Unknown book.");
		const url =
			BIBLE_API +
			encodeURIComponent(`${book.usfm} ${chapter}`) +
			`?translation=${encodeURIComponent(ver.key)}`;
		const res = await requestMaybeRetry(url);
		if (res.status < 200 || res.status >= 300) {
			throw new Error("Could not load this translation.");
		}
		const data = readJson(res);
		const raw =
			data && typeof data === "object"
				? (data as { verses?: unknown }).verses
				: undefined;
		verses = verseRows(raw ?? []).map((x) => ({
			verse: x.verse,
			...parseVerseText(x.text),
		}));
	}

	if (!verses.length) {
		throw new Error("This translation does not include this passage.");
	}
	return verses;
}

export async function fetchChapter(
	cache: ChapterCache,
	canon: string,
	chapter: number,
	versionKey: string,
): Promise<Verse[]> {
	const cached = cache.get(versionKey, canon, chapter);
	if (cached) return cached;

	const key = cache.key(versionKey, canon, chapter);
	const pending = inflight.get(key);
	if (pending) return pending;

	const request = requestChapter(canon, chapter, versionKey)
		.then((verses) => {
			cache.set(versionKey, canon, chapter, verses);
			return verses;
		})
		.finally(() => {
			inflight.delete(key);
		});
	inflight.set(key, request);
	return request;
}
