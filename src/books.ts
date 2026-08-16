export interface BookEntry {
	canon: string;
	abbr: string;
	aliases: string[];
	chapters: number;
	num: number;
	hub: string;
	blb: string;
	usfm: string;
}

const ROMAN: Record<string, string> = { "1": "I", "2": "II", "3": "III" };

const RAW: Array<[string, string[], number, string, string]> = [
	["Genesis", ["Gen", "Ge", "Gn"], 50, "genesis", "Gen"],
	["Exodus", ["Exod", "Exo", "Ex"], 40, "exodus", "Exo"],
	["Leviticus", ["Lev", "Lv"], 27, "leviticus", "Lev"],
	["Numbers", ["Num", "Nm", "Nb"], 36, "numbers", "Num"],
	["Deuteronomy", ["Deut", "Deu", "Dt"], 34, "deuteronomy", "Deu"],
	["Joshua", ["Josh", "Jos", "Jsh"], 24, "joshua", "Jos"],
	["Judges", ["Judg", "Jdg", "Jg"], 21, "judges", "Jdg"],
	["Ruth", ["Rth", "Ru"], 4, "ruth", "Rth"],
	["1 Samuel", ["1 Sam", "1Sa", "1 Sm"], 31, "1_samuel", "1Sa"],
	["2 Samuel", ["2 Sam", "2Sa", "2 Sm"], 24, "2_samuel", "2Sa"],
	["1 Kings", ["1 Kgs", "1 Ki", "1Kin"], 22, "1_kings", "1Ki"],
	["2 Kings", ["2 Kgs", "2 Ki", "2Kin"], 25, "2_kings", "2Ki"],
	["1 Chronicles", ["1 Chr", "1 Chron", "1Ch"], 29, "1_chronicles", "1Ch"],
	["2 Chronicles", ["2 Chr", "2 Chron", "2Ch"], 36, "2_chronicles", "2Ch"],
	["Ezra", ["Ezr"], 10, "ezra", "Ezr"],
	["Nehemiah", ["Neh", "Ne"], 13, "nehemiah", "Neh"],
	["Esther", ["Est", "Esth"], 10, "esther", "Est"],
	["Job", ["Jb"], 42, "job", "Job"],
	["Psalms", ["Psalm", "Pslm", "Psa", "Ps", "Pss"], 150, "psalms", "Psa"],
	["Proverbs", ["Prov", "Prv", "Pro"], 31, "proverbs", "Pro"],
	["Ecclesiastes", ["Eccles", "Eccl", "Ecc", "Qoh"], 12, "ecclesiastes", "Ecc"],
	["Song of Solomon", ["Song of Songs", "Song", "SOS", "Canticles"], 8, "songs", "Sng"],
	["Isaiah", ["Isa", "Is"], 66, "isaiah", "Isa"],
	["Jeremiah", ["Jer", "Je"], 52, "jeremiah", "Jer"],
	["Lamentations", ["Lam", "La"], 5, "lamentations", "Lam"],
	["Ezekiel", ["Ezek", "Eze", "Ezk"], 48, "ezekiel", "Eze"],
	["Daniel", ["Dan", "Dn"], 12, "daniel", "Dan"],
	["Hosea", ["Hos", "Ho"], 14, "hosea", "Hos"],
	["Joel", ["Joe", "Jl"], 3, "joel", "Joe"],
	["Amos", ["Am"], 9, "amos", "Amo"],
	["Obadiah", ["Obad", "Oba", "Ob"], 1, "obadiah", "Oba"],
	["Jonah", ["Jon", "Jnh"], 4, "jonah", "Jon"],
	["Micah", ["Mic", "Mc"], 7, "micah", "Mic"],
	["Nahum", ["Nah", "Na"], 3, "nahum", "Nah"],
	["Habakkuk", ["Hab", "Hb"], 3, "habakkuk", "Hab"],
	["Zephaniah", ["Zeph", "Zep", "Zp"], 3, "zephaniah", "Zep"],
	["Haggai", ["Hag", "Hg"], 2, "haggai", "Hag"],
	["Zechariah", ["Zech", "Zec", "Zc"], 14, "zechariah", "Zec"],
	["Malachi", ["Mal", "Ml"], 4, "malachi", "Mal"],
	["Matthew", ["Matt", "Mat", "Mt"], 28, "matthew", "Mat"],
	["Mark", ["Mrk", "Mar", "Mk"], 16, "mark", "Mar"],
	["Luke", ["Luk", "Lk"], 24, "luke", "Luk"],
	["John", ["Jhn", "Jn"], 21, "john", "Jhn"],
	["Acts", ["Act", "Ac"], 28, "acts", "Act"],
	["Romans", ["Rom", "Ro", "Rm"], 16, "romans", "Rom"],
	["1 Corinthians", ["1 Cor", "1 Co"], 16, "1_corinthians", "1Co"],
	["2 Corinthians", ["2 Cor", "2 Co"], 13, "2_corinthians", "2Co"],
	["Galatians", ["Gal", "Ga"], 6, "galatians", "Gal"],
	["Ephesians", ["Eph", "Ephes"], 6, "ephesians", "Eph"],
	["Philippians", ["Phil", "Php", "Pp"], 4, "philippians", "Phl"],
	["Colossians", ["Col", "Co"], 4, "colossians", "Col"],
	["1 Thessalonians", ["1 Thess", "1 Thes", "1 Th"], 5, "1_thessalonians", "1Th"],
	["2 Thessalonians", ["2 Thess", "2 Thes", "2 Th"], 3, "2_thessalonians", "2Th"],
	["1 Timothy", ["1 Tim", "1 Ti"], 6, "1_timothy", "1Ti"],
	["2 Timothy", ["2 Tim", "2 Ti"], 4, "2_timothy", "2Ti"],
	["Titus", ["Tit", "Ti"], 3, "titus", "Tit"],
	["Philemon", ["Philem", "Phlm", "Phm"], 1, "philemon", "Phm"],
	["Hebrews", ["Heb"], 13, "hebrews", "Heb"],
	["James", ["Jas", "Jm"], 5, "james", "Jas"],
	["1 Peter", ["1 Pet", "1 Pe", "1 Pt"], 5, "1_peter", "1Pe"],
	["2 Peter", ["2 Pet", "2 Pe", "2 Pt"], 3, "2_peter", "2Pe"],
	["1 John", ["1 Jhn", "1 Jn"], 5, "1_john", "1Jo"],
	["2 John", ["2 Jhn", "2 Jn"], 1, "2_john", "2Jo"],
	["3 John", ["3 Jhn", "3 Jn"], 1, "3_john", "3Jo"],
	["Jude", ["Jud", "Jd"], 1, "jude", "Jde"],
	["Revelation", ["Rev", "Re", "Apocalypse"], 22, "revelation", "Rev"],
];

export function normBook(s: string): string {
	return s.toLowerCase().replace(/\s+/g, "").replace(/\./g, "");
}

const USFM = [
	"GEN", "EXO", "LEV", "NUM", "DEU", "JOS", "JDG", "RUT", "1SA", "2SA",
	"1KI", "2KI", "1CH", "2CH", "EZR", "NEH", "EST", "JOB", "PSA", "PRO",
	"ECC", "SNG", "ISA", "JER", "LAM", "EZK", "DAN", "HOS", "JOL", "AMO",
	"OBA", "JON", "MIC", "NAM", "HAB", "ZEP", "HAG", "ZEC", "MAL", "MAT",
	"MRK", "LUK", "JHN", "ACT", "ROM", "1CO", "2CO", "GAL", "EPH", "PHP",
	"COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM", "HEB", "JAS", "1PE",
	"2PE", "1JN", "2JN", "3JN", "JUD", "REV",
];

export const BOOKS: BookEntry[] = RAW.map(([canon, aliases, chapters, hub, blb], i) => ({
	canon,
	abbr: aliases[0],
	aliases,
	chapters,
	num: i + 1,
	hub,
	blb,
	usfm: USFM[i],
}));

export const ALIAS_MAP = new Map<string, BookEntry>();
export const ALL_SURFACE: string[] = [];

for (const book of BOOKS) {
	const surfaces = new Set<string>([book.canon, ...book.aliases]);
	for (const s of [book.canon, ...book.aliases]) {
		const m = s.match(/^([123])\s*(.*)$/);
		if (m) surfaces.add(`${ROMAN[m[1]]} ${m[2]}`);
	}
	for (const s of surfaces) {
		ALL_SURFACE.push(s);
		ALIAS_MAP.set(normBook(s), book);
	}
}

ALL_SURFACE.sort((a, b) => b.length - a.length);

export function lookupBook(name: string): BookEntry | undefined {
	return ALIAS_MAP.get(normBook(name));
}

export function bookByCanon(canon: string): BookEntry | undefined {
	return BOOKS.find((b) => b.canon === canon);
}

export function stepChapter(
	canon: string,
	chapter: number,
	delta: 1 | -1,
): { canon: string; chapter: number; chapters: number } | null {
	const i = BOOKS.findIndex((b) => b.canon === canon);
	if (i < 0) return null;
	const book = BOOKS[i];
	const nextCh = chapter + delta;
	if (nextCh >= 1 && nextCh <= book.chapters) {
		return { canon: book.canon, chapter: nextCh, chapters: book.chapters };
	}
	const next = BOOKS[(i + delta + BOOKS.length) % BOOKS.length];
	return {
		canon: next.canon,
		chapter: delta > 0 ? 1 : next.chapters,
		chapters: next.chapters,
	};
}
