import { bookByCanon } from "./books";
import { firstVerse } from "./parse";
import type { ScriptureRef } from "./types";
import { getVersion } from "./versions";

export function gatewayUrl(reference: string, versionKey: string): string {
	const ver = getVersion(versionKey);
	const code = ver.gw || ver.key.toUpperCase();
	return (
		"https://www.biblegateway.com/passage/?search=" +
		encodeURIComponent(reference) +
		"&version=" +
		encodeURIComponent(code)
	);
}

export function bibleHubUrl(info: ScriptureRef): string {
	const book = bookByCanon(info.canon);
	const slug = book?.hub ?? info.canon.toLowerCase().replace(/\s+/g, "_");
	const verse = firstVerse(info);
	if (verse != null) {
		return `https://biblehub.com/${slug}/${info.chapter}-${verse}.htm`;
	}
	return `https://biblehub.com/${slug}/${info.chapter}.htm`;
}

export function logosWebUrl(info: ScriptureRef): string {
	// No layout=reading — that opens the web app's fullscreen reading view.
	return (
		"https://app.logos.com/guides/passage?reference=" +
		encodeURIComponent(info.ref)
	);
}

export function blbUrl(info: ScriptureRef, versionKey: string): string {
	const book = bookByCanon(info.canon);
	const abbr = book?.blb ?? "Gen";
	const ver = getVersion(versionKey);
	const code = ver.blb || "niv";
	const verse = firstVerse(info) ?? 1;
	return `https://www.blueletterbible.org/${code}/${abbr}/${info.chapter}/${verse}`;
}
