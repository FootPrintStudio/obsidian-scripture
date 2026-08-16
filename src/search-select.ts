export interface ComboOption {
	value: string;
	label: string;
	hint?: string;
	search: string;
	group?: string;
}

function norm(s: string): string {
	return s.toLowerCase().replace(/\s+/g, " ").trim();
}

function matches(opt: ComboOption, q: string): boolean {
	if (!q) return true;
	return opt.search.includes(q) || norm(opt.label).includes(q);
}

export function mountSearchSelect(
	parent: HTMLElement,
	args: {
		cls?: string;
		placeholder: string;
		ariaLabel: string;
		value: string;
		options: ComboOption[];
		onChange: (value: string) => void;
	},
): HTMLInputElement {
	const wrap = parent.createDiv({ cls: `scr-combo${args.cls ? " " + args.cls : ""}` });
	const input = wrap.createEl("input", {
		cls: "scr-combo-input",
		attr: {
			type: "search",
			placeholder: args.placeholder,
			"aria-label": args.ariaLabel,
			autocomplete: "off",
			spellcheck: "false",
		},
	});
	const list = wrap.createDiv({ cls: "scr-combo-list" });
	list.hide();

	const current = args.options.find((o) => o.value === args.value);
	const display = current?.label ?? args.value;
	input.value = display;

	let open = false;
	let active = 0;
	let shown: ComboOption[] = args.options;
	let blurTimer: number | null = null;

	const close = () => {
		open = false;
		list.hide();
		list.empty();
	};

	const pick = (opt: ComboOption) => {
		if (blurTimer != null) window.clearTimeout(blurTimer);
		input.value = opt.label;
		close();
		if (opt.value !== args.value) args.onChange(opt.value);
	};

	const renderList = () => {
		list.empty();
		if (!shown.length) {
			list.createDiv({ cls: "scr-combo-empty", text: "No matches" });
			return;
		}
		let lastGroup = "";
		shown.forEach((opt, i) => {
			if (opt.group && opt.group !== lastGroup) {
				lastGroup = opt.group;
				list.createDiv({ cls: "scr-combo-group", text: opt.group });
			}
			const row = list.createDiv({
				cls: `scr-combo-item${i === active ? " is-active" : ""}`,
			});
			row.createSpan({ cls: "scr-combo-item-label", text: opt.label });
			if (opt.hint) row.createSpan({ cls: "scr-combo-item-hint", text: opt.hint });
			row.addEventListener("mousedown", (e) => {
				e.preventDefault();
				pick(opt);
			});
		});
		const activeEl = list.querySelector(".is-active");
		if (activeEl instanceof HTMLElement && list.isConnected) {
			activeEl.scrollIntoView({ block: "nearest" });
		}
	};

	const show = (query?: string) => {
		const q = norm(query ?? input.value);
		const looking = q === norm(display) ? "" : q;
		shown = args.options.filter((o) => matches(o, looking));
		if (looking && /^\d+$/.test(looking)) {
			shown.sort((a, b) => {
				const as = a.label === looking || a.value === looking ? 0 : 1;
				const bs = b.label === looking || b.value === looking ? 0 : 1;
				return as - bs;
			});
		}
		active = shown.findIndex((o) => o.value === args.value);
		if (active < 0) active = 0;
		open = true;
		list.show();
		renderList();
	};

	input.addEventListener("focus", () => {
		if (blurTimer != null) window.clearTimeout(blurTimer);
		input.select();
		show("");
	});
	input.addEventListener("input", () => show(input.value));
	input.addEventListener("blur", () => {
		blurTimer = window.setTimeout(() => {
			blurTimer = null;
			if (!wrap.isConnected) return;
			if (wrap.contains(wrap.ownerDocument.activeElement)) return;
			input.value = display;
			close();
		}, 120);
	});
	input.addEventListener("keydown", (e) => {
		if (e.key === "Escape") {
			e.preventDefault();
			e.stopPropagation();
			input.value = display;
			close();
			input.blur();
			return;
		}
		if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter") {
			e.stopPropagation();
		}
		if (!open) {
			if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter") {
				e.preventDefault();
				show("");
			}
			return;
		}
		if (e.key === "ArrowDown") {
			e.preventDefault();
			if (!shown.length) return;
			active = Math.min(shown.length - 1, active + 1);
			renderList();
		} else if (e.key === "ArrowUp") {
			e.preventDefault();
			if (!shown.length) return;
			active = Math.max(0, active - 1);
			renderList();
		} else if (e.key === "Enter") {
			e.preventDefault();
			const hit = shown[active];
			if (hit) pick(hit);
		}
	});

	return input;
}
