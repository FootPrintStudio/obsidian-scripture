import type { BibleVersion } from "./types";

export const VERSIONS: BibleVersion[] = [
	{ key: "niv", name: "New International Version, 1984", lang: "English", src: "bolls", gw: "NIV", blb: "niv" },
	{ key: "niv2011", name: "New International Version, 2011", lang: "English", src: "bolls", gw: "NIV", blb: "niv" },
	{ key: "nlt", name: "New Living Translation, 2015", lang: "English", src: "bolls", gw: "NLT", blb: "nlt" },
	{ key: "esv", name: "English Standard Version", lang: "English", src: "bolls", gw: "ESV", blb: "esv" },
	{ key: "nkjv", name: "New King James Version", lang: "English", src: "bolls", gw: "NKJV", blb: "nkjv" },
	{ key: "nasb", name: "New American Standard Bible (1995)", lang: "English", src: "bolls", gw: "NASB1995", blb: "nasb95" },
	{ key: "amp", name: "Amplified Bible", lang: "English", src: "bolls", gw: "AMP", blb: "amp" },
	{ key: "msg", name: "The Message", lang: "English", src: "bolls", gw: "MSG", blb: "msg" },
	{ key: "net", name: "New English Translation", lang: "English", src: "bolls", gw: "NET", blb: "net" },
	{ key: "bsb", name: "Berean Standard Bible", lang: "English", src: "bolls", gw: "BSB", blb: "bsb" },
	{ key: "nabre", name: "New American Bible Revised Edition", lang: "English", src: "bolls", gw: "NABRE", blb: "" },
	{ key: "nrsvce", name: "New Revised Standard Version Catholic Edition", lang: "English", src: "bolls", gw: "NRSVCE", blb: "" },
	{ key: "rsv", name: "Revised Standard Version", lang: "English", src: "bolls", gw: "RSV", blb: "rsv" },
	{ key: "rsv2ce", name: "Revised Standard Version, 2nd Catholic Edition", lang: "English", src: "bolls", gw: "RSV", blb: "" },
	{ key: "njb1985", name: "New Jerusalem Bible, 1985", lang: "English", src: "bolls", gw: "NJB", blb: "" },
	{ key: "lsb", name: "Legacy Standard Bible", lang: "English", src: "bolls", gw: "LSB", blb: "lsb" },
	{ key: "lsv", name: "Literal Standard Version", lang: "English", src: "bolls", gw: "LSV", blb: "" },
	{ key: "mev", name: "Modern English Version", lang: "English", src: "bolls", gw: "MEV", blb: "" },
	{ key: "cjb", name: "Complete Jewish Bible", lang: "English", src: "bolls", gw: "CJB", blb: "cjb" },
	{ key: "drb", name: "Douay-Rheims Bible", lang: "English", src: "bolls", gw: "DRA", blb: "dra" },
	{ key: "gnv", name: "Geneva Bible", lang: "English", src: "bolls", gw: "GNV", blb: "gnv" },
	{ key: "lxxe", name: "English Translation of the Greek Septuagint", lang: "English", src: "bolls", gw: "", blb: "", scope: "ot" },
	{ key: "ylt", name: "Young's Literal Translation", lang: "English", src: "bolls", gw: "YLT", blb: "ylt" },
	{ key: "web", name: "World English Bible", lang: "English", src: "bibleapi", gw: "WEB", blb: "web" },
	{ key: "kjv", name: "King James Version", lang: "English", src: "bibleapi", gw: "KJV", blb: "kjv" },
	{ key: "bbe", name: "Bible in Basic English", lang: "English", src: "bibleapi", gw: "BBE", blb: "bbe" },
	{ key: "oeb-us", name: "Open English Bible, US Edition", lang: "English", src: "bibleapi", gw: "OEB", blb: "", scope: "nt" },
	{ key: "webbe", name: "World English Bible, British Edition", lang: "English (UK)", src: "bibleapi", gw: "WEBBE", blb: "" },
	{ key: "oeb-cw", name: "Open English Bible, Commonwealth Edition", lang: "English (UK)", src: "bibleapi", gw: "OEB", blb: "", scope: "nt" },
	{ key: "clementine", name: "Clementine Latin Vulgate", lang: "Latin", src: "bibleapi", gw: "VULGATE", blb: "vul" },
	{ key: "almeida", name: "João Ferreira de Almeida", lang: "Portuguese", src: "bibleapi", gw: "", blb: "" },
	{ key: "ara", name: "Almeida Revista e Atualizada 1993", lang: "Portuguese", src: "bolls", gw: "", blb: "" },
	{ key: "naa", name: "Nova Almeida Atualizada 2017", lang: "Portuguese", src: "bolls", gw: "", blb: "" },
	{ key: "arc09", name: "Almeida Revista e Corrigida 2009", lang: "Portuguese", src: "bolls", gw: "", blb: "" },
	{ key: "ntlh", name: "Nova Tradução na Linguagem de Hoje", lang: "Portuguese", src: "bolls", gw: "", blb: "" },
	{ key: "nvipt", name: "Nova Versão Internacional Português", lang: "Portuguese", src: "bolls", gw: "", blb: "" },
	{ key: "elb", name: "Elberfelder Bibel (1871)", lang: "German", src: "bolls", gw: "", blb: "" },
	{ key: "lut", name: "Luther (1912)", lang: "German", src: "bolls", gw: "", blb: "" },
	{ key: "mb", name: "Menge-Bibel", lang: "German", src: "bolls", gw: "", blb: "" },
	{ key: "sch", name: "Schlachter (1951)", lang: "German", src: "bolls", gw: "", blb: "" },
	{ key: "s00", name: "Schlachter (2000)", lang: "German", src: "bolls", gw: "", blb: "" },
	{ key: "lxx", name: "Septuagint", lang: "Greek", src: "bolls", gw: "", blb: "lxx", scope: "ot" },
	{ key: "ntgt", name: "Greek NT: Tischendorf 8th Ed.", lang: "Greek", src: "bolls", gw: "", blb: "", scope: "nt" },
	{ key: "tr", name: "Elzevir Textus Receptus (1624)", lang: "Greek", src: "bolls", gw: "", blb: "", scope: "nt" },
	{ key: "wlc", name: "Westminster Leningrad Codex", lang: "Hebrew", src: "bolls", gw: "", blb: "wlc", scope: "ot" },
	{ key: "dhnt", name: "Delitzsch's Hebrew New Testament", lang: "Hebrew", src: "bolls", gw: "", blb: "", scope: "nt" },
	{ key: "cunps", name: "Chinese Union New Punctuation (Simplified)", lang: "Chinese", src: "bolls", gw: "", blb: "" },
	{ key: "cunp", name: "Chinese Union New Punctuation", lang: "Chinese", src: "bolls", gw: "", blb: "" },
	{ key: "cuv", name: "Chinese Union Version (Traditional)", lang: "Chinese", src: "bolls", gw: "", blb: "" },
	{ key: "rccv", name: "Romanian Corrected Cornilescu Version", lang: "Romanian", src: "bibleapi", gw: "", blb: "" },
	{ key: "cherokee", name: "Cherokee New Testament", lang: "Cherokee", src: "bibleapi", gw: "", blb: "", scope: "nt" },
];

export const VERSION_MAP = new Map(VERSIONS.map((v) => [v.key, v]));

export function isKnownVersion(key: string): boolean {
	return VERSION_MAP.has(key);
}

export function getVersion(key: string): BibleVersion {
	return VERSION_MAP.get(key) || VERSION_MAP.get("web")!;
}

export function versionLabel(v: BibleVersion): string {
	const tag = v.scope === "ot" ? " · OT" : v.scope === "nt" ? " · NT" : "";
	return `${v.key.toUpperCase()} · ${v.name}${tag}`;
}

export function versionCoversBook(v: BibleVersion, bookNum: number): string | null {
	const scope = v.scope ?? "all";
	if (scope === "ot" && bookNum >= 40) {
		return `${v.key.toUpperCase()} is Old Testament only.`;
	}
	if (scope === "nt" && bookNum <= 39) {
		return `${v.key.toUpperCase()} is New Testament only.`;
	}
	return null;
}

export function activeSlots(settings: {
	translation: string;
	slot2: string;
	slot3: string;
	slot4: string;
}): string[] {
	const slots = [settings.translation, settings.slot2, settings.slot3, settings.slot4];
	const out: string[] = [];
	for (const key of slots) {
		if (key && VERSION_MAP.has(key) && !out.includes(key)) out.push(key);
	}
	return out.length ? out : ["niv2011"];
}
