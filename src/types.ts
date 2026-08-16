export interface VerseRange {
	start: number;
	end: number;
}

export interface ScriptureRef {
	canon: string;
	chapters: number;
	chapter: number;
	/** Empty means the whole chapter. Same-chapter only. */
	ranges: VerseRange[];
	ref: string;
	display: string;
}

export type PopoverTrigger = "hover" | "click" | "both";
export type InsertTextFormat = "blockquote" | "callout";

export interface ScriptureSettings {
	translation: string;
	slot2: string;
	slot3: string;
	slot4: string;
	popoverTrigger: PopoverTrigger;
	showGateway: boolean;
	showBibleHub: boolean;
	showLogos: boolean;
	showBlb: boolean;
	insertTextFormat: InsertTextFormat;
	lastCanon: string;
	lastChapter: number;
	collapsedSlots: boolean[];
}

export interface Verse {
	verse: number;
	text: string;
	heading?: string | null;
	inscription?: string | null;
	para?: boolean;
	poet?: boolean;
}

export type VersionSrc = "bolls" | "bibleapi";
export type VersionScope = "all" | "ot" | "nt";

export interface BibleVersion {
	key: string;
	name: string;
	lang: string;
	src: VersionSrc;
	gw: string;
	blb: string;
	/** Default "all". Some sources only have OT or NT text. */
	scope?: VersionScope;
}

export const DEFAULT_SETTINGS: ScriptureSettings = {
	translation: "niv2011",
	slot2: "esv",
	slot3: "nkjv",
	slot4: "nlt",
	popoverTrigger: "click",
	showGateway: true,
	showBibleHub: true,
	showLogos: true,
	showBlb: false,
	insertTextFormat: "blockquote",
	lastCanon: "Genesis",
	lastChapter: 1,
	collapsedSlots: [false, false, false, false],
};
