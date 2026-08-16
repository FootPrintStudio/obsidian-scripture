export function eventElement(e: Event): HTMLElement | null {
	const t = e.target;
	if (t instanceof HTMLElement) return t;
	if (t instanceof Node && t.parentElement) return t.parentElement;
	return null;
}

export function closestEl(e: Event, selector: string): HTMLElement | null {
	return eventElement(e)?.closest(selector) ?? null;
}

export function isFormField(target: EventTarget | null): boolean {
	if (!(target instanceof HTMLElement)) return false;
	const tag = target.tagName;
	if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
	return target.isContentEditable;
}
