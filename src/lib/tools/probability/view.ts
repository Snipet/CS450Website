/**
 * What the probability tool shows: tab choices made consistent with the
 * table, the steps of marginalization and of the normalization trick, which
 * atomic events to highlight, and the table sizes with and without
 * independence. Computed values are printed with three decimals (trailing
 * zeros dropped) as on the Probability Review slides; given entries as typed.
 */
import {
	conditionalDistribution,
	formatDecimals,
	marginal,
	rowValues,
	tableSize,
	type ConditionalDistribution,
	type JointDistribution,
	type Marginal,
	type RandomVariable
} from '$lib/theory/probability';
import type { ProbabilityScenario } from './state';

/** Three decimals as on the slides (0.059, 0.667, 0.5). */
export const fmt = (x: number): string => formatDecimals(x, 3);

const names = (joint: JointDistribution) => joint.variables.map((v) => v.name);
const inTableOrder = (joint: JointDistribution, list: readonly string[]) =>
	names(joint).filter((n) => list.includes(n));
const uniqueRows = (joint: JointDistribution, rows: readonly number[]) =>
	[...new Set(rows)].filter((r) => r >= 0 && r < joint.p.length).sort((x, y) => x - y);

/** The scenario's choices restricted to the table: unknown names dropped, defaults filled in. */
export function normalizeChoices(
	joint: JointDistribution,
	s: ProbabilityScenario
): ProbabilityScenario {
	const all = names(joint);
	const keep = inTableOrder(joint, s.keep);
	const evidence: Record<string, string> = {};
	for (const v of joint.variables) {
		const value = s.evidence[v.name];
		if (value !== undefined && v.values.includes(value) && !s.query.includes(v.name))
			evidence[v.name] = value;
	}
	let query = inTableOrder(joint, s.query).filter((n) => !(n in evidence));
	if (!query.length) query = [all.find((n) => !(n in evidence)) ?? all[0]];
	for (const q of query) delete evidence[q];
	let x = all.includes(s.x) ? s.x : all[0];
	let y = all.includes(s.y) && s.y !== x ? s.y : (all.find((n) => n !== x) ?? x);
	if (x === y && all.length > 1) [x, y] = [all[0], all[1]];
	const order =
		s.order.length === all.length && all.every((n) => s.order.includes(n)) ? [...s.order] : all;
	return {
		table: s.table,
		tab: s.tab,
		keep: keep.length ? keep : [all[0]],
		query,
		evidence,
		a: uniqueRows(joint, s.a),
		b: uniqueRows(joint, s.b),
		x,
		y,
		given: inTableOrder(joint, s.given).filter((n) => n !== x && n !== y),
		order,
		row: s.row >= 0 && s.row < joint.p.length ? s.row : 0
	};
}

/** "Cavity = false, Toothache = true". */
export const assignmentText = (
	variables: readonly RandomVariable[],
	values: readonly string[],
	sep = ', '
): string => variables.map((v, i) => `${v.name} = ${values[i]}`).join(sep);

/** "P(Cavity, Toothache)". */
export const tableTitle = (variables: readonly RandomVariable[]): string =>
	`P(${variables.map((v) => v.name).join(', ')})`;

/** Typed entries joined with +, long sums shortened: "0.8 + 0.1", "1/36 + 1/36 + … + 1/36 (6 terms)". */
export function sumText(texts: readonly string[], rows: readonly number[], max = 8): string {
	const t = rows.map((r) => texts[r] ?? '0');
	if (t.length === 0) return '0';
	if (t.length <= max) return t.join(' + ');
	return `${t.slice(0, 3).join(' + ')} + … + ${t[t.length - 1]} (${t.length} terms)`;
}

// ---------------------------------------------------------------------------
// Marginal tab
// ---------------------------------------------------------------------------

export function marginalView(joint: JointDistribution, keep: readonly string[]): Marginal {
	return marginal(joint, keep);
}

// ---------------------------------------------------------------------------
// Conditional tab: Select, (Sum out), Sum, Renormalize
// ---------------------------------------------------------------------------

export type Stage = 'select' | 'sum-out' | 'total' | 'renormalize';

export function conditionalView(
	joint: JointDistribution,
	query: readonly string[],
	evidence: Readonly<Record<string, string>>
): { dist: ConditionalDistribution; stages: Stage[] } {
	const dist = conditionalDistribution(joint, query, evidence);
	const stages: Stage[] = dist.hidden.length
		? ['select', 'sum-out', 'total', 'renormalize']
		: ['select', 'total', 'renormalize'];
	return { dist, stages };
}

/** "P(Toothache | Cavity = false)", or "P(Toothache)" without evidence. */
export function conditionalTitle(dist: ConditionalDistribution): string {
	const q = dist.query.map((v) => v.name).join(', ');
	const ev = Object.entries(dist.evidence).map(([k, v]) => `${k} = ${v}`);
	return ev.length ? `P(${q} | ${ev.join(', ')})` : `P(${q})`;
}

/** The slide 22 heading of the selected entries: "Toothache, Cavity = false". */
export function selectTitle(joint: JointDistribution, dist: ConditionalDistribution): string {
	const free = joint.variables.filter((v) => !(v.name in dist.evidence)).map((v) => v.name);
	const ev = Object.entries(dist.evidence).map(([k, v]) => `${k} = ${v}`);
	return [...free, ...ev].join(', ');
}

/** "P(Cavity = false)" for the evidence (P(True) when there is none). */
export function evidenceText(dist: ConditionalDistribution): string {
	const ev = Object.entries(dist.evidence).map(([k, v]) => `${k} = ${v}`);
	return ev.length ? `P(${ev.join(', ')})` : 'P(True)';
}

// ---------------------------------------------------------------------------
// Highlighted atomic events
// ---------------------------------------------------------------------------

export type RowMark = 'active' | 'selected' | null;

/** How each atomic event is marked in the joint table for the tab and step. */
export function rowMarks(
	joint: JointDistribution,
	s: ProbabilityScenario,
	step: number
): RowMark[] {
	const marks: RowMark[] = joint.p.map(() => null);
	if (s.tab === 'marginal') {
		const m = marginal(joint, s.keep);
		const e = m.entries[Math.min(step, m.entries.length - 1)];
		for (const r of e?.rows ?? []) marks[r] = 'active';
	} else if (s.tab === 'conditional') {
		const { dist } = conditionalView(joint, s.query, s.evidence);
		for (const sel of dist.selected) marks[sel.row] = 'selected';
	} else if (s.tab === 'chain') {
		marks[s.row] = 'active';
	}
	return marks;
}

// ---------------------------------------------------------------------------
// Independence: table sizes (slides 26, 29)
// ---------------------------------------------------------------------------

export interface TableCounts {
	/** Independent numbers of the full table over X, Y (and Z). */
	full: number;
	fullText: string;
	/** With the independence: P(X) P(Y), or P(Z) P(X | Z) P(Y | Z). */
	factored: number;
	factoredText: string;
}

const domainSize = (joint: JointDistribution, n: string) =>
	joint.variables.find((v) => v.name === n)?.values.length ?? 1;

/**
 * Independent numbers for the variables X, Y (and the given Z) with a full
 * table, and when X ⟂ Y (| Z) holds: (dx − 1) + (dy − 1), or
 * (dz − 1) + dz ((dx − 1) + (dy − 1)). For the dentist variables:
 * 2 × 2 × 2 − 1 = 7 against 1 + 2 × (1 + 1) = 5 (slide 29).
 */
export function tableCounts(
	joint: JointDistribution,
	x: string,
	y: string,
	given: readonly string[]
): TableCounts {
	const dx = domainSize(joint, x);
	const dy = domainSize(joint, y);
	const dz = given.reduce((n, g) => n * domainSize(joint, g), 1);
	const sizes = [dx, dy, ...given.map((g) => domainSize(joint, g))];
	const full = dx * dy * dz - 1;
	const fullText = `${sizes.join(' × ')} − 1 = ${full}`;
	if (!given.length) {
		const factored = dx - 1 + (dy - 1);
		return { full, fullText, factored, factoredText: `${dx - 1} + ${dy - 1} = ${factored}` };
	}
	const factored = dz - 1 + dz * (dx - 1 + dy - 1);
	return {
		full,
		fullText,
		factored,
		factoredText: `${dz - 1} + ${dz} × (${dx - 1} + ${dy - 1}) = ${factored}`
	};
}

/** Size of the full table: dⁿ atomic events (slide 15). */
export function sizeText(joint: JointDistribution): string {
	const d = joint.variables.map((v) => v.values.length);
	const n = tableSize(joint.variables);
	const same = d.every((x) => x === d[0]);
	const product = same && d.length > 1 ? `${d[0]}${superscript(d.length)}` : d.join(' × ');
	const events = `${n} atomic event${n === 1 ? '' : 's'}`;
	const numbers = `${n - 1} independent number${n - 1 === 1 ? '' : 's'}`;
	return d.length > 1 ? `${product} = ${events}, ${numbers}` : `${events}, ${numbers}`;
}

const superscript = (n: number) =>
	String(n)
		.split('')
		.map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)])
		.join('');

/** Atomic event `row` without the observed variables: "Toothache = false" (slide 22's Select table). */
export function freeValuesText(
	joint: JointDistribution,
	evidence: Readonly<Record<string, string>>,
	row: number
): string {
	const values = rowValues(joint, row);
	const parts = joint.variables.flatMap((v, i) =>
		v.name in evidence ? [] : [`${v.name} = ${values[i]}`]
	);
	return parts.join(', ') || 'the entry';
}

/** The values of atomic event `row`, joined: "false, true". */
export const rowText = (joint: JointDistribution, row: number): string =>
	rowValues(joint, row).join(', ');
