/**
 * Joint probability distributions over discrete random variables
 * (Probability Review, slides 10–29): atomic events, events as sets of atomic
 * events, marginalization, conditioning with the normalization trick, the
 * product and chain rules, and independence checked with the numbers.
 *
 * A table lists every atomic event once. Rows are in row-major order with the
 * first variable outermost and each domain in its listed order, as on the
 * slides (Cavity outer, false before true; Toothache inner).
 */
import { approxEqual } from './numbers';

export interface RandomVariable {
	name: string;
	/** The domain: mutually exclusive and exhaustive values, in table order. */
	values: readonly string[];
}

export interface JointDistribution {
	variables: readonly RandomVariable[];
	/** One probability per atomic event, row-major (first variable outermost). */
	p: readonly number[];
}

/** Values of some variables, by variable name ("Cavity" → "true"). */
export type Assignment = Readonly<Record<string, string>>;

/**
 * Absolute tolerance when comparing probabilities computed from typed
 * numbers: sums to 1, P(A ∧ B) against P(A) P(B), and the like.
 */
export const PROBABILITY_TOLERANCE = 1e-6;

export const sameProbability = (a: number, b: number): boolean =>
	Math.abs(a - b) <= PROBABILITY_TOLERANCE || approxEqual(a, b);

/** Number of atomic events: the product of the domain sizes (dⁿ for n variables of size d). */
export const tableSize = (variables: readonly RandomVariable[]): number =>
	variables.reduce((n, v) => n * v.values.length, 1);

/** Independent numbers in a full joint table: dⁿ − 1 (2³ − 1 = 7, slide 29). */
export const fullJointCount = (variables: readonly RandomVariable[]): number =>
	tableSize(variables) - 1;

/** Independent numbers when every variable is independent of the others: Σ (dᵢ − 1). */
export const independentCount = (variables: readonly RandomVariable[]): number =>
	variables.reduce((n, v) => n + v.values.length - 1, 0);

export function variableIndex(joint: JointDistribution, name: string): number {
	return joint.variables.findIndex((v) => v.name === name);
}

/** The value of each variable in atomic event `row`, in variable order. */
export function rowValues(joint: JointDistribution, row: number): string[] {
	const out: string[] = new Array(joint.variables.length);
	let r = row;
	for (let i = joint.variables.length - 1; i >= 0; i--) {
		const d = joint.variables[i].values.length;
		out[i] = joint.variables[i].values[r % d];
		r = Math.floor(r / d);
	}
	return out;
}

/** The row of the atomic event with these values (one per variable), or −1. */
export function rowIndex(joint: JointDistribution, values: readonly string[]): number {
	if (values.length !== joint.variables.length) return -1;
	let r = 0;
	for (let i = 0; i < values.length; i++) {
		const k = joint.variables[i].values.indexOf(values[i]);
		if (k < 0) return -1;
		r = r * joint.variables[i].values.length + k;
	}
	return r;
}

/** The atomic event as an assignment of every variable. */
export function rowAssignment(joint: JointDistribution, row: number): Record<string, string> {
	const values = rowValues(joint, row);
	return Object.fromEntries(joint.variables.map((v, i) => [v.name, values[i]]));
}

/** Whether atomic event `row` agrees with `assignment` (names not in the table never match). */
export function matches(joint: JointDistribution, row: number, assignment: Assignment): boolean {
	const values = rowValues(joint, row);
	for (const [name, value] of Object.entries(assignment)) {
		const i = variableIndex(joint, name);
		if (i < 0 || values[i] !== value) return false;
	}
	return true;
}

/** Rows of the atomic events that agree with `assignment`, in table order. */
export function rowsMatching(joint: JointDistribution, assignment: Assignment): number[] {
	const out: number[] = [];
	for (let r = 0; r < joint.p.length; r++) if (matches(joint, r, assignment)) out.push(r);
	return out;
}

/** P of a set of atomic events: the sum of their entries. */
export function eventProbability(joint: JointDistribution, rows: Iterable<number>): number {
	let s = 0;
	for (const r of rows) s += joint.p[r] ?? 0;
	return s;
}

/** P(assignment), summing the matching atomic events (marginalization, slide 18). */
export function probabilityOf(
	joint: JointDistribution,
	assignment: Assignment
): { value: number; rows: number[] } {
	const rows = rowsMatching(joint, assignment);
	return { value: eventProbability(joint, rows), rows };
}

// ---------------------------------------------------------------------------
// Marginalization (slides 17–18)
// ---------------------------------------------------------------------------

export interface MarginalEntry {
	/** Values of the kept variables. */
	values: string[];
	/** Atomic events summed, in table order. */
	rows: number[];
	value: number;
}

export interface Marginal {
	variables: RandomVariable[];
	entries: MarginalEntry[];
}

/** Assignments of `variables` in row-major order. */
export function assignments(variables: readonly RandomVariable[]): string[][] {
	let out: string[][] = [[]];
	for (const v of variables) out = out.flatMap((prefix) => v.values.map((x) => [...prefix, x]));
	return out;
}

const toAssignment = (variables: readonly RandomVariable[], values: readonly string[]) =>
	Object.fromEntries(variables.map((v, i) => [v.name, values[i]]));

/**
 * The marginal distribution of the `keep` variables (kept in table order):
 * each entry sums the atomic events that agree with it, summing out the rest.
 */
export function marginal(joint: JointDistribution, keep: readonly string[]): Marginal {
	const variables = joint.variables.filter((v) => keep.includes(v.name));
	const entries = assignments(variables).map((values) => {
		const { value, rows } = probabilityOf(joint, toAssignment(variables, values));
		return { values, rows, value };
	});
	return { variables, entries };
}

// ---------------------------------------------------------------------------
// Conditioning and the normalization trick (slides 19–23)
// ---------------------------------------------------------------------------

export interface ConditionalProbability {
	/** P(a ∧ b). */
	joint: number;
	/** P(b). */
	evidence: number;
	/** P(a | b) = P(a ∧ b) / P(b); NaN when P(b) = 0. */
	value: number;
	jointRows: number[];
	evidenceRows: number[];
}

/** P(a | b) = P(a ∧ b) / P(b) (slide 19). Conflicting values make P(a ∧ b) = 0. */
export function conditionalProbability(
	joint: JointDistribution,
	a: Assignment,
	b: Assignment
): ConditionalProbability {
	const both: Record<string, string> = { ...b };
	let conflict = false;
	for (const [k, v] of Object.entries(a)) {
		if (k in both && both[k] !== v) conflict = true;
		both[k] = v;
	}
	const ev = probabilityOf(joint, b);
	const jt = conflict ? { value: 0, rows: [] } : probabilityOf(joint, both);
	return {
		joint: jt.value,
		evidence: ev.value,
		value: ev.value > 0 ? jt.value / ev.value : NaN,
		jointRows: jt.rows,
		evidenceRows: ev.rows
	};
}

export interface ConditionalDistribution {
	/** The query variables X of P(X | e), in table order. */
	query: RandomVariable[];
	/** Variables neither queried nor observed; summed out after selecting. */
	hidden: RandomVariable[];
	evidence: Assignment;
	/** Step 1, Select: the atomic events that agree with the evidence, in table order. */
	selected: { row: number; value: number }[];
	/** The selected entries with the hidden variables summed out, one per query assignment. */
	summed: MarginalEntry[];
	/** The sum of the selected entries: P(e), the normalization constant's inverse. */
	total: number;
	/** Step 2, Renormalize: P(x | e) for each query assignment (NaN when P(e) = 0). */
	entries: { values: string[]; value: number }[];
}

/**
 * P(X | e) by the normalization trick (slide 22): select the entries that
 * match the evidence, sum out the variables that are neither queried nor
 * observed, and renormalize so the result sums to one.
 */
export function conditionalDistribution(
	joint: JointDistribution,
	query: readonly string[],
	evidence: Assignment
): ConditionalDistribution {
	const ev: Record<string, string> = {};
	for (const [k, v] of Object.entries(evidence)) if (variableIndex(joint, k) >= 0) ev[k] = v;
	const queryVars = joint.variables.filter((v) => query.includes(v.name) && !(v.name in ev));
	const hidden = joint.variables.filter((v) => !query.includes(v.name) && !(v.name in ev));
	const selected = rowsMatching(joint, ev).map((row) => ({ row, value: joint.p[row] }));
	const total = selected.reduce((s, x) => s + x.value, 0);
	const summed = assignments(queryVars).map((values) => {
		const a = { ...ev, ...toAssignment(queryVars, values) };
		const { value, rows } = probabilityOf(joint, a);
		return { values, rows, value };
	});
	const entries = summed.map((e) => ({
		values: e.values,
		value: total > 0 ? e.value / total : NaN
	}));
	return { query: queryVars, hidden, evidence: ev, selected, summed, total, entries };
}

// ---------------------------------------------------------------------------
// Events (slides 11, 12, 19, 24, 26)
// ---------------------------------------------------------------------------

export interface EventFacts {
	pA: number;
	pB: number;
	/** P(¬A) = 1 − P(A). */
	pNotA: number;
	/** P(A ∧ B): the atomic events in both. */
	pAandB: number;
	/** P(A ∨ B): the atomic events in either. */
	pAorB: number;
	/** P(A) + P(B) − P(A ∧ B) (slide 12); equals pAorB. */
	inclusionExclusion: number;
	/** No atomic event is in both. */
	mutuallyExclusive: boolean;
	/** P(A ∧ B) = P(A) P(B) (slide 26). */
	independent: boolean;
	/** P(A | B) = P(A ∧ B) / P(B); NaN when P(B) = 0. */
	pAgivenB: number;
	pBgivenA: number;
}

/** Probabilities of two events given as sets of atomic events. */
export function eventFacts(
	joint: JointDistribution,
	a: readonly number[],
	b: readonly number[]
): EventFacts {
	const A = new Set(a.filter((r) => r >= 0 && r < joint.p.length));
	const B = new Set(b.filter((r) => r >= 0 && r < joint.p.length));
	const both = [...A].filter((r) => B.has(r));
	const either = new Set([...A, ...B]);
	const pA = eventProbability(joint, A);
	const pB = eventProbability(joint, B);
	const pAandB = eventProbability(joint, both);
	return {
		pA,
		pB,
		pNotA: 1 - pA,
		pAandB,
		pAorB: eventProbability(joint, either),
		inclusionExclusion: pA + pB - pAandB,
		mutuallyExclusive: both.length === 0,
		independent: sameProbability(pAandB, pA * pB),
		pAgivenB: pB > 0 ? pAandB / pB : NaN,
		pBgivenA: pA > 0 ? pAandB / pA : NaN
	};
}

/** "Cavity = false ∧ Toothache = true" (slide 13). */
export function atomicEventText(joint: JointDistribution, row: number): string {
	const values = rowValues(joint, row);
	return joint.variables.map((v, i) => `${v.name} = ${values[i]}`).join(' ∧ ');
}

/** "V = a", "V = a ∨ V = b" (slide 11), "V ∈ {a, b, c, d}". */
function valueSetText(v: RandomVariable, values: readonly string[]): string {
	if (values.length === 1) return `${v.name} = ${values[0]}`;
	if (values.length <= 3) return values.map((x) => `${v.name} = ${x}`).join(' ∨ ');
	return `${v.name} ∈ {${values.join(', ')}}`;
}

/** Largest event listed atomic event by atomic event in `describeEvent`. */
const LIST_LIMIT = 6;

/**
 * An event (a set of atomic events) as a proposition about the random
 * variables, in the slides' notation: "True" (every atomic event), "False"
 * (none), a conjunction of value choices ("Cavity = true ∧ Toothache =
 * false", "W = Cloudy ∨ W = Snow") when the set is exactly the atomic events
 * allowed by such choices, otherwise the atomic events as tuples
 * ("(Die1, Die2) ∈ {(5, 6), (6, 5)}"), or a count when there are many.
 */
export function describeEvent(joint: JointDistribution, rows: readonly number[]): string {
	const set = new Set(rows.filter((r) => r >= 0 && r < joint.p.length));
	if (set.size === 0) return 'False';
	if (set.size === joint.p.length) return 'True';
	const seen = joint.variables.map(() => new Set<string>());
	for (const r of set) rowValues(joint, r).forEach((x, i) => seen[i].add(x));
	const boxSize = seen.reduce((n, s) => n * s.size, 1);
	if (boxSize === set.size) {
		const parts: { text: string; or: boolean }[] = [];
		joint.variables.forEach((v, i) => {
			if (seen[i].size === v.values.length) return;
			const vals = v.values.filter((x) => seen[i].has(x));
			parts.push({ text: valueSetText(v, vals), or: vals.length > 1 && vals.length <= 3 });
		});
		return parts.map((p) => (p.or && parts.length > 1 ? `(${p.text})` : p.text)).join(' ∧ ');
	}
	if (set.size <= LIST_LIMIT) {
		const names = joint.variables.map((v) => v.name);
		const tuples = [...set]
			.sort((x, y) => x - y)
			.map((r) => {
				const vals = rowValues(joint, r);
				return vals.length === 1 ? vals[0] : `(${vals.join(', ')})`;
			});
		const lhs = names.length === 1 ? names[0] : `(${names.join(', ')})`;
		return `${lhs} ∈ {${tuples.join(', ')}}`;
	}
	return `${set.size} atomic events`;
}

// ---------------------------------------------------------------------------
// Independence (slides 26–29)
// ---------------------------------------------------------------------------

export interface IndependenceCell {
	x: string;
	y: string;
	/** P(x, y | z) (P(x, y) when nothing is given). */
	pxy: number;
	/** P(x | z). */
	px: number;
	/** P(y | z). */
	py: number;
	/** P(x | z) P(y | z). */
	product: number;
	equal: boolean;
}

export interface IndependenceGroup {
	/** Values of the given variables (empty when nothing is given). */
	given: string[];
	/** P(z) for this group (1 when nothing is given). */
	pz: number;
	/** P(z) = 0: the conditional probabilities are not defined; the group is skipped. */
	skipped: boolean;
	cells: IndependenceCell[];
}

export interface IndependenceCheck {
	x: RandomVariable;
	y: RandomVariable;
	given: RandomVariable[];
	groups: IndependenceGroup[];
	/** Every defined cell has P(x, y | z) = P(x | z) P(y | z). */
	independent: boolean;
}

/**
 * Checks X ⟂ Y (P(x, y) = P(x) P(y) for every pair of values, slide 26) or,
 * with `given`, X ⟂ Y | Z (P(x, y | z) = P(x | z) P(y | z) for every z with
 * P(z) > 0, slide 27). Returns null when a variable is missing or repeated.
 */
export function checkIndependence(
	joint: JointDistribution,
	x: string,
	y: string,
	given: readonly string[] = []
): IndependenceCheck | null {
	const X = joint.variables.find((v) => v.name === x);
	const Y = joint.variables.find((v) => v.name === y);
	if (!X || !Y || x === y || given.includes(x) || given.includes(y)) return null;
	const Z = joint.variables.filter((v) => given.includes(v.name));
	const groups = assignments(Z).map((zValues) => {
		const z = toAssignment(Z, zValues);
		const pz = probabilityOf(joint, z).value;
		const skipped = !(pz > 0);
		const cells: IndependenceCell[] = [];
		if (!skipped) {
			for (const xv of X.values) {
				const px = probabilityOf(joint, { ...z, [x]: xv }).value / pz;
				for (const yv of Y.values) {
					const py = probabilityOf(joint, { ...z, [y]: yv }).value / pz;
					const pxy = probabilityOf(joint, { ...z, [x]: xv, [y]: yv }).value / pz;
					const product = px * py;
					cells.push({ x: xv, y: yv, pxy, px, py, product, equal: sameProbability(pxy, product) });
				}
			}
		}
		return { given: zValues, pz, skipped, cells };
	});
	return {
		x: X,
		y: Y,
		given: Z,
		groups,
		independent: groups.every((g) => g.cells.every((c) => c.equal))
	};
}

// ---------------------------------------------------------------------------
// Product rule and chain rule (slides 24–25, 29)
// ---------------------------------------------------------------------------

export interface ChainFactor {
	variable: string;
	value: string;
	/** The earlier variables (all of them, or a smaller set of parents). */
	given: string[];
	givenValues: string[];
	/** P(xᵢ | given values), computed from the table; NaN when the condition has P = 0. */
	probability: number;
}

/**
 * The chain rule for atomic event `row` with the variables in `order`:
 * P(x₁, …, xₙ) = Π P(xᵢ | x₁, …, xᵢ₋₁) (slide 25). With `parents`, factor i
 * conditions only on `parents[i]` (a subset of the earlier variables).
 */
export function chainRule(
	joint: JointDistribution,
	order: readonly string[],
	row: number,
	parents?: readonly (readonly string[])[]
): { factors: ChainFactor[]; product: number } {
	const all = rowAssignment(joint, row);
	const factors = order.map((name, i) => {
		const given = parents ? [...parents[i]] : order.slice(0, i);
		const cond = Object.fromEntries(given.map((g) => [g, all[g]]));
		const p = conditionalProbability(joint, { [name]: all[name] }, cond).value;
		return {
			variable: name,
			value: all[name],
			given,
			givenValues: given.map((g) => all[g]),
			probability: p
		};
	});
	const product = factors.reduce((s, f) => s * f.probability, 1);
	return { factors, product };
}

/** Whether `order` lists every variable of the table exactly once. */
export function isOrdering(joint: JointDistribution, order: readonly string[]): boolean {
	return (
		order.length === joint.variables.length &&
		new Set(order).size === order.length &&
		order.every((n) => variableIndex(joint, n) >= 0)
	);
}

/**
 * Whether P(X | S, R) = P(X | S) for every assignment with P(S, R) > 0: X is
 * conditionally independent of the variables R given S in the table.
 */
export function independentOfRest(
	joint: JointDistribution,
	x: string,
	s: readonly string[],
	rest: readonly string[]
): boolean {
	if (rest.length === 0) return true;
	const X = joint.variables.find((v) => v.name === x);
	if (!X) return false;
	const S = joint.variables.filter((v) => s.includes(v.name));
	const R = joint.variables.filter((v) => rest.includes(v.name));
	for (const sv of assignments(S)) {
		const sa = toAssignment(S, sv);
		for (const rv of assignments(R)) {
			const sr = { ...sa, ...toAssignment(R, rv) };
			const psr = probabilityOf(joint, sr).value;
			if (!(psr > 0)) continue;
			for (const xv of X.values) {
				const full = conditionalProbability(joint, { [x]: xv }, sr).value;
				const short = conditionalProbability(joint, { [x]: xv }, sa).value;
				if (!sameProbability(full, short)) return false;
			}
		}
	}
	return true;
}

export interface Factorization {
	variable: string;
	/** All earlier variables in the ordering. */
	predecessors: string[];
	/** The smallest set of earlier variables that leaves the rest irrelevant. */
	parents: string[];
	/** Independent numbers for P(X | parents): (d − 1) × the parents' domain sizes. */
	count: number;
	/** Independent numbers with all predecessors: (d − 1) × their domain sizes. */
	fullCount: number;
}

/** Subsets of `items` by size, then lexicographically by position. */
function subsetsBySize<T>(items: readonly T[]): T[][] {
	const out: T[][] = [];
	const n = items.length;
	for (let k = 0; k <= n; k++) {
		const pick = (start: number, acc: T[]) => {
			if (acc.length === k) {
				out.push([...acc]);
				return;
			}
			for (let i = start; i < n; i++) {
				acc.push(items[i]);
				pick(i + 1, acc);
				acc.pop();
			}
		};
		pick(0, []);
	}
	return out;
}

/**
 * The chain rule with conditional independence (slide 29): for each variable
 * in `order`, the smallest set of earlier variables S with
 * P(Xᵢ | X₁, …, Xᵢ₋₁) = P(Xᵢ | S) in the table (ties: the set that comes
 * first in the ordering), and the independent numbers each factor needs.
 * With the dentist table and the order Cavity, Catch, Toothache this gives
 * P(Cavity) P(Catch | Cavity) P(Toothache | Cavity): 1 + 2 + 2 = 5.
 */
export function factorize(joint: JointDistribution, order: readonly string[]): Factorization[] {
	const size = (names: readonly string[]) =>
		names.reduce(
			(n, name) => n * (joint.variables.find((v) => v.name === name)?.values.length ?? 1),
			1
		);
	return order.map((name, i) => {
		const predecessors = order.slice(0, i);
		const d = joint.variables.find((v) => v.name === name)?.values.length ?? 1;
		let parents = predecessors;
		for (const s of subsetsBySize(predecessors)) {
			const rest = predecessors.filter((p) => !s.includes(p));
			if (independentOfRest(joint, name, s, rest)) {
				parents = s;
				break;
			}
		}
		return {
			variable: name,
			predecessors,
			parents,
			count: (d - 1) * size(parents),
			fullCount: (d - 1) * size(predecessors)
		};
	});
}

// ---------------------------------------------------------------------------
// Checks
// ---------------------------------------------------------------------------

/** The sum of all entries (1 for a joint distribution). */
export const totalProbability = (joint: JointDistribution): number =>
	joint.p.reduce((s, x) => s + x, 0);
