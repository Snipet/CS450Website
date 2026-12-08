/**
 * Display helpers shared by the constraint satisfaction tools (csp,
 * backtracking, arc-consistency): value colors, variable names with
 * subscripts, grouped domains, and short phrases.
 */
import { formatDomain, formatValue, type Csp, type Domains, type Value } from '$lib/theory/csp';

/** One row of a DomainTable (slide 32 style). */
export interface DomainRow {
	/** Row heading, e.g. "Initial domains", "After WA = red". */
	label: string;
	domains: Domains;
	/** Assigned values by variable index. */
	assigned?: readonly (Value | undefined)[];
	/** Values to show struck out (removed by this row's step). */
	removed?: readonly (readonly Value[] | undefined)[];
	/** Highlight this row (the current step). */
	current?: boolean;
}

/** Palette index (`--tok-N`) for color-name values: red, green, blue as on the slides. */
const COLOR_TONES: Record<string, number> = {
	red: 4,
	green: 1,
	blue: 0,
	yellow: 5,
	orange: 2,
	purple: 3,
	violet: 3
};

/** The palette index of a color-name value, or null for other values. */
export function valueTone(v: Value | undefined | null): number | null {
	if (typeof v !== 'string') return null;
	return COLOR_TONES[v.toLowerCase()] ?? null;
}

/** Whether every value of every domain is a color name (map coloring). */
export function allColors(domains: Domains): boolean {
	return domains.every((d) => d.every((v) => valueTone(v) !== null));
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';

/** "Q1" → "Q₁", "X11" → "X₁₁": a name of letters then digits gets subscript digits (as on the slides). */
export function displayName(name: string): string {
	const m = /^([A-Za-z]+)(\d+)$/.exec(name);
	if (!m) return name;
	return m[1] + [...m[2]].map((d) => SUB[Number(d)]).join('');
}

/** Variables with the same domain, grouped in order of first appearance. */
export function groupDomains(
	csp: Csp,
	domains: Domains
): { names: string[]; domain: readonly Value[] }[] {
	const groups: { names: string[]; domain: readonly Value[]; key: string }[] = [];
	csp.variables.forEach((v, i) => {
		const key = formatDomain(domains[i]);
		const g = groups.find((x) => x.key === key);
		if (g) g.names.push(v.name);
		else groups.push({ names: [v.name], domain: domains[i], key });
	});
	return groups.map(({ names, domain }) => ({ names, domain }));
}

/** "A, B and C" (or "A and B", "A"). */
export function listText(items: readonly string[], last = 'and'): string {
	if (items.length <= 1) return items.join('');
	return `${items.slice(0, -1).join(', ')} ${last} ${items[items.length - 1]}`;
}

/** "1 value", "3 values". */
export const plural = (n: number, one: string, many = `${one}s`): string =>
	`${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

/** Values as a phrase: "red", "red and blue", "{}" when empty. */
export const valuesText = (vals: readonly Value[]): string =>
	vals.length ? listText(vals.map(formatValue)) : 'no values';

/** "WA = red". */
export const assignText = (csp: Csp, v: number, x: Value): string =>
	`${csp.variables[v].name} = ${formatValue(x)}`;

/** Superscript digits for exponents: 4⁵. */
export function superscript(n: number | string): string {
	const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
	return String(n)
		.split('')
		.map((d) => (/\d/.test(d) ? SUP[Number(d)] : d))
		.join('');
}

/** Approximate text width in drawing units (for sizing SVG boxes). */
export function textWidth(text: string, fontSize: number, mono = false): number {
	return [...text].length * fontSize * (mono ? 0.62 : 0.58);
}
