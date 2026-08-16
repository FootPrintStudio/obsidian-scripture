import type { Verse } from "./types";

const MAX_ENTRIES = 80;

export class ChapterCache {
	private map = new Map<string, Verse[]>();

	key(version: string, canon: string, chapter: number): string {
		return `${version}|${canon}|${chapter}`;
	}

	get(version: string, canon: string, chapter: number): Verse[] | undefined {
		const k = this.key(version, canon, chapter);
		const hit = this.map.get(k);
		if (!hit) return undefined;
		this.map.delete(k);
		this.map.set(k, hit);
		return hit;
	}

	set(version: string, canon: string, chapter: number, verses: Verse[]): void {
		const k = this.key(version, canon, chapter);
		if (this.map.has(k)) this.map.delete(k);
		this.map.set(k, verses);
		if (this.map.size > MAX_ENTRIES) {
			const oldest = this.map.keys().next().value;
			if (oldest !== undefined) this.map.delete(oldest);
		}
	}

	clear(): void {
		this.map.clear();
	}
}
