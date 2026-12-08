/**
 * Candidate splits at a node (Decision Trees, slides 22–25, 31, 38–43): for
 * each attribute, the partition of the node's examples, the impurity of each
 * part, the size-weighted impurity, the gain, and the gain ratio.
 *
 * - Categorical attributes: a multiway split, one branch per value (slide 22);
 *   or, with `nominal: 'binary'`, the best grouping of the values into two
 *   (CART, slide 22).
 * - Numeric attributes: a binary split A ≤ v / A > v (slide 24). Candidate
 *   positions are the midpoints between adjacent distinct values of the
 *   sorted examples (slide 41); `thresholds: 'class-change'` keeps only the
 *   midpoints where the class changes ("Only need to consider 80 and 97").
 *
 * Defaults where the slides are silent:
 * - Ties between positions of one attribute go to the smallest threshold;
 *   ties between groupings to the first in enumeration order.
 * - Binary groupings of more than MAX_GROUP_VALUES values are limited to one
 *   value against the rest.
 *
 * Rows are indices into the example list and may repeat (a bootstrap sample);
 * weights, when given, are per row entry.
 */
import {
	type ImpurityMeasure,
	gain as gainOf,
	gainRatio as gainRatioOf,
	impurity,
	splitInfo as splitInfoOf
} from './impurity';
import type { Condition, Dataset, Example } from './types';

export type Criterion = 'gain' | 'gain-ratio';
export type NominalSplit = 'multiway' | 'binary';
export type ThresholdMode = 'all' | 'class-change';
export type SplitKind = 'value' | 'group' | 'threshold';

/** Binary groupings are enumerated in full up to this many values. */
export const MAX_GROUP_VALUES = 12;

export interface SplitOptions {
	measure: ImpurityMeasure;
	criterion: Criterion;
	nominal: NominalSplit;
	thresholds: ThresholdMode;
	/** Multiway splits: a branch for every value of the attribute, even with no examples (Hunt's). */
	emptyBranches: boolean;
	/** Each non-empty part needs at least this many examples (pre-pruning). */
	minLeaf: number;
	/**
	 * Numeric attributes: score the positions from running class counts and
	 * build only the best split (no `positions` or `sorted` table). Same
	 * choice, faster and with far less memory; for forests, which grow many
	 * trees, and for views that only draw the tree.
	 */
	lean?: boolean;
}

export const DEFAULT_SPLIT_OPTIONS: SplitOptions = {
	measure: 'entropy',
	criterion: 'gain',
	nominal: 'multiway',
	thresholds: 'all',
	emptyBranches: false,
	minLeaf: 1,
	lean: false
};

/** One part (child) of a split. */
export interface Part {
	condition: Condition;
	/** The examples in this part (indices into the examples; may repeat). */
	rows: number[];
	/** Positions of those rows in the node's `rows` list. */
	entries: number[];
	/** Class counts (weighted), in class order. */
	counts: number[];
	/** Number of row entries. */
	size: number;
	/** Total weight (equals `size` without weights). */
	weight: number;
	impurity: number;
}

export interface Split {
	attribute: number;
	kind: SplitKind;
	parts: Part[];
	/** Σ (N(v_j)/N) I(v_j): the weighted average impurity of the parts. */
	weighted: number;
	/** I(parent) − weighted (information gain for entropy). */
	gain: number;
	/** −Σ P(v_i) log₂ P(v_i) over the non-empty parts. */
	splitInfo: number;
	/** gain / splitInfo (0 when splitInfo is 0). */
	gainRatio: number;
	/** Threshold splits: v in A ≤ v / A > v. */
	threshold?: number;
	/** Group splits: the values in the first group. */
	left?: string[];
	/** Whether every non-empty part has at least `minLeaf` examples. */
	allowed: boolean;
}

/** A row of the sorted-values table of a numeric attribute (slide 41). */
export interface SortedValue {
	value: number;
	/** Class counts of the examples with this value. */
	counts: number[];
}

/** Why an attribute offers no split at a node. */
export type NoSplitReason = 'one-value' | 'min-leaf';

export interface Candidate {
	attribute: number;
	/** The attribute's best split, or null when it cannot split the examples. */
	best: Split | null;
	reason?: NoSplitReason;
	/** Numeric: every candidate position in ascending order. */
	positions?: Split[];
	/** Numeric: the distinct values in ascending order with their classes. */
	sorted?: SortedValue[];
	/** Binary groupings: every grouping evaluated. */
	groupings?: Split[];
	/** When no split is allowed (`min-leaf`): the best one ignoring `minLeaf`. */
	rejected?: Split;
}

/** The value a split is chosen by. */
export function score(split: Split, criterion: Criterion): number {
	return criterion === 'gain-ratio' ? split.gainRatio : split.gain;
}

/** Scores closer than this are equal (ties). */
export const SCORE_EPS = 1e-9;
const EPS = SCORE_EPS;

interface NodeRows {
	examples: readonly Example[];
	rows: readonly number[];
	weights: readonly number[] | undefined;
	classes: readonly string[];
	parent: number[];
}

function countsOf(n: NodeRows, entries: readonly number[]): number[] {
	const counts = n.classes.map(() => 0);
	for (const i of entries) {
		const label = n.examples[n.rows[i]].label;
		const k = label === null ? -1 : n.classes.indexOf(label);
		if (k >= 0) counts[k] += n.weights ? n.weights[i] : 1;
	}
	return counts;
}

function makeSplit(
	n: NodeRows,
	options: SplitOptions,
	attribute: number,
	kind: SplitKind,
	groups: { condition: Condition; entries: number[] }[],
	extra: { threshold?: number; left?: string[] } = {}
): Split {
	const parts: Part[] = groups.map((g) => {
		const counts = countsOf(n, g.entries);
		const weight = counts.reduce((s, c) => s + c, 0);
		return {
			condition: g.condition,
			rows: g.entries.map((i) => n.rows[i]),
			entries: [...g.entries],
			counts,
			size: g.entries.length,
			weight,
			impurity: impurity(options.measure, counts)
		};
	});
	return splitOf(n, options, attribute, kind, parts, extra);
}

/**
 * One side of a threshold split, from the entries sorted by value: its class
 * counts come from running totals, and its row lists are built only when read
 * (a node has a position per distinct value, and only the chosen one is used).
 */
class ThresholdPart implements Part {
	readonly size: number;
	readonly weight: number;
	readonly impurity: number;
	private lists: { entries: number[]; rows: number[] } | null = null;

	constructor(
		readonly condition: Condition,
		readonly counts: number[],
		measure: ImpurityMeasure,
		private readonly node: NodeRows,
		private readonly sorted: readonly number[],
		private readonly from: number,
		private readonly to: number
	) {
		this.size = to - from;
		this.weight = counts.reduce((s, c) => s + c, 0);
		this.impurity = impurity(measure, counts);
	}

	private built(): { entries: number[]; rows: number[] } {
		if (!this.lists) {
			const entries = this.sorted.slice(this.from, this.to);
			this.lists = { entries, rows: entries.map((i) => this.node.rows[i]) };
		}
		return this.lists;
	}

	get entries(): number[] {
		return this.built().entries;
	}

	get rows(): number[] {
		return this.built().rows;
	}
}

/** The split A ≤ v / A > v with `cut` of the sorted entries on the ≤ side. */
function thresholdSplit(
	n: NodeRows,
	options: SplitOptions,
	attribute: number,
	sorted: readonly number[],
	cut: number,
	v: number,
	left: number[],
	right: number[]
): Split {
	const parts = [
		new ThresholdPart({ op: '<=', value: v }, left, options.measure, n, sorted, 0, cut),
		new ThresholdPart({ op: '>', value: v }, right, options.measure, n, sorted, cut, sorted.length)
	];
	return splitOf(n, options, attribute, 'threshold', parts, { threshold: v });
}

function splitOf(
	n: NodeRows,
	options: SplitOptions,
	attribute: number,
	kind: SplitKind,
	parts: Part[],
	extra: { threshold?: number; left?: string[] }
): Split {
	const total = parts.reduce((s, p) => s + p.weight, 0);
	const weighted = total > 0 ? parts.reduce((s, p) => s + (p.weight / total) * p.impurity, 0) : 0;
	const g = gainOf(
		options.measure,
		n.parent,
		parts.map((p) => p.counts)
	);
	const info = splitInfoOf(parts.filter((p) => p.size > 0).map((p) => p.weight));
	return {
		attribute,
		kind,
		parts,
		weighted,
		gain: g,
		splitInfo: info,
		gainRatio: gainRatioOf(g, info),
		...extra,
		allowed: parts.every((p) => p.size === 0 || p.size >= options.minLeaf)
	};
}

/** The best split by `criterion` among allowed ones; ties go to the first. */
function pickBest(splits: readonly Split[], criterion: Criterion, any = false): Split | null {
	let best: Split | null = null;
	for (const s of splits) {
		if (!s.allowed && !any) continue;
		if (!best || score(s, criterion) > score(best, criterion) + EPS) best = s;
	}
	return best;
}

function evaluateNumeric(n: NodeRows, options: SplitOptions, attribute: number): Candidate {
	const values = new Float64Array(n.rows.length);
	const entries: number[] = [];
	n.rows.forEach((r, i) => {
		const v = n.examples[r].values[attribute];
		if (v === null) return;
		values[i] = v as number;
		entries.push(i);
	});
	const valueAt = (i: number) => values[i];
	entries.sort((a, b) => values[a] - values[b] || a - b);
	if (options.lean) return leanNumeric(n, options, attribute, entries, valueAt);
	const sorted: SortedValue[] = [];
	for (const i of entries) {
		const v = valueAt(i);
		let last = sorted[sorted.length - 1];
		if (!last || last.value !== v) {
			last = { value: v, counts: n.classes.map(() => 0) };
			sorted.push(last);
		}
		const label = n.examples[n.rows[i]].label;
		const k = label === null ? -1 : n.classes.indexOf(label);
		if (k >= 0) last.counts[k] += n.weights ? n.weights[i] : 1;
	}
	if (sorted.length < 2)
		return { attribute, best: null, reason: 'one-value', positions: [], sorted };
	// Class counts on each side from running totals: O(k) per position, not O(n).
	const all = n.classes.map((_, k) => sorted.reduce((s, x) => s + x.counts[k], 0));
	const left = n.classes.map(() => 0);
	const positions: Split[] = [];
	let cut = 0;
	for (let s = 0; s < sorted.length - 1; s++) {
		while (cut < entries.length && valueAt(entries[cut]) <= sorted[s].value) cut++;
		sorted[s].counts.forEach((c, k) => (left[k] += c));
		const right = all.map((c, k) => (Math.abs(c - left[k]) < 1e-9 ? 0 : c - left[k]));
		const v = (sorted[s].value + sorted[s + 1].value) / 2;
		positions.push(thresholdSplit(n, options, attribute, entries, cut, v, [...left], right));
	}
	const considered =
		options.thresholds === 'class-change'
			? positions.filter((_, s) => classChange(sorted[s], sorted[s + 1]))
			: positions;
	const best = pickBest(considered, options.criterion);
	return {
		attribute,
		best,
		reason: best ? undefined : 'min-leaf',
		positions,
		sorted,
		rejected: best ? undefined : (pickBest(considered, options.criterion, true) ?? undefined)
	};
}

/**
 * impurity(measure, counts) for counts summing to `total`, computed in place
 * (the same operations in the same order, so the same number).
 */
function countsImpurity(
	measure: ImpurityMeasure,
	counts: readonly number[],
	total: number
): number {
	if (total <= 0) return 0;
	if (measure === 'entropy') {
		let h = 0;
		for (const c of counts) {
			const p = c / total;
			if (p > 0) h -= p * Math.log2(p);
		}
		return h <= 0 ? 0 : h;
	}
	if (measure === 'gini') {
		let sq = 0;
		for (const c of counts) sq += (c / total) * (c / total);
		const g = 1 - sq;
		return Math.abs(g) < 1e-15 ? 0 : g;
	}
	let top = -Infinity;
	for (const c of counts) top = Math.max(top, c / total);
	const e = 1 - top;
	return Math.abs(e) < 1e-15 ? 0 : e;
}

/** Split_Info of two parts of weights a and b (splitInfo([a, b])). */
function twoPartInfo(a: number, b: number, total: number): number {
	if (total <= 0) return 0;
	let h = 0;
	for (const w of [a, b]) {
		const p = w / total;
		if (p > 0) h -= p * Math.log2(p);
	}
	return h <= 0 ? 0 : h;
}

/**
 * The best threshold of a numeric attribute from running class counts: the
 * same choice as scoring every position with `makeSplit` (ties to the
 * smallest threshold), in O(n) after sorting, without the per-value table.
 * Only the best split (and, when none is allowed, the best rejected one) is
 * built.
 */
function leanNumeric(
	n: NodeRows,
	options: SplitOptions,
	attribute: number,
	entries: readonly number[],
	valueAt: (i: number) => number
): Candidate {
	const k = n.classes.length;
	const count = entries.length;
	// Per sorted entry: class index (-1 unknown) and weight.
	const cls = new Int32Array(count);
	const wts = new Float64Array(count);
	const all = new Array<number>(k).fill(0);
	// Runs of equal values: where each starts, and its classes (-1 none, -2 several, else the one).
	const starts: number[] = [];
	const kinds: number[] = [];
	for (let e = 0; e < count; e++) {
		const i = entries[e];
		const label = n.examples[n.rows[i]].label;
		const c = label === null ? -1 : n.classes.indexOf(label);
		const w = n.weights ? n.weights[i] : 1;
		cls[e] = c;
		wts[e] = w;
		if (c >= 0) all[c] += w;
		if (e === 0 || valueAt(i) !== valueAt(entries[e - 1])) {
			starts.push(e);
			kinds.push(-1);
		}
		const g = kinds.length - 1;
		if (c >= 0 && w > 0) kinds[g] = kinds[g] === -1 || kinds[g] === c ? c : -2;
	}
	if (starts.length < 2) return { attribute, best: null, reason: 'one-value' };
	// classChange of two adjacent runs: together they hold more than one class.
	const change = (g: number) =>
		kinds[g] === -2 ||
		kinds[g + 1] === -2 ||
		(kinds[g] >= 0 && kinds[g + 1] >= 0 && kinds[g] !== kinds[g + 1]);
	const left = new Array<number>(k).fill(0);
	const right = new Array<number>(k).fill(0);
	// The same numbers as gain() and splitInfo() on the two parts, without allocating per position.
	const parent = impurity(options.measure, n.parent);
	let cut = 0;
	let best: { score: number; cut: number; v: number } | null = null;
	let any: { score: number; cut: number; v: number } | null = null;
	for (let g = 0; g < starts.length - 1; g++) {
		for (; cut < starts[g + 1]; cut++) if (cls[cut] >= 0) left[cls[cut]] += wts[cut];
		if (options.thresholds === 'class-change' && !change(g)) continue;
		let wl = 0;
		let wr = 0;
		for (let j = 0; j < k; j++) {
			right[j] = all[j] - left[j];
			wl += left[j];
			wr += right[j];
		}
		const total = wl + wr;
		const weighted =
			total > 0
				? (wl / total) * countsImpurity(options.measure, left, wl) +
					(wr / total) * countsImpurity(options.measure, right, wr)
				: 0;
		const diff = parent - weighted;
		const gain = Math.abs(diff) < 1e-12 ? 0 : diff;
		const sc =
			options.criterion === 'gain-ratio' ? gainRatioOf(gain, twoPartInfo(wl, wr, total)) : gain;
		const v = (valueAt(entries[starts[g]]) + valueAt(entries[starts[g + 1]])) / 2;
		const at = { score: sc, cut, v };
		if (!any || sc > any.score + EPS) any = at;
		const allowed = cut >= options.minLeaf && count - cut >= options.minLeaf;
		if (allowed && (!best || sc > best.score + EPS)) best = at;
	}
	const build = (at: { cut: number; v: number }) =>
		makeSplit(
			n,
			options,
			attribute,
			'threshold',
			[
				{ condition: { op: '<=', value: at.v }, entries: entries.slice(0, at.cut) },
				{ condition: { op: '>', value: at.v }, entries: entries.slice(at.cut) }
			],
			{ threshold: at.v }
		);
	if (best) return { attribute, best: build(best) };
	return { attribute, best: null, reason: 'min-leaf', rejected: any ? build(any) : undefined };
}

/**
 * Whether the class changes between two adjacent sorted values: they do not
 * both hold examples of one and the same single class.
 */
export function classChange(a: SortedValue, b: SortedValue): boolean {
	const classes = new Set<number>();
	a.counts.forEach((c, k) => c > 0 && classes.add(k));
	b.counts.forEach((c, k) => c > 0 && classes.add(k));
	return classes.size > 1;
}

/**
 * The binary groupings of values (slide 22): the first group always holds
 * the first value, so each grouping appears once, e.g. for Single, Married,
 * Divorced: {Single} | {Married, Divorced}, {Single, Married} | {Divorced},
 * {Single, Divorced} | {Married}. Returns the first groups.
 */
export function groupingsOf(values: readonly string[]): string[][] {
	const k = values.length;
	if (k < 2) return [];
	if (k > MAX_GROUP_VALUES) return values.map((v) => [v]);
	const rest = values.slice(1);
	const out: string[][] = [];
	const limit = (1 << (k - 1)) - 1;
	for (let mask = 0; mask < limit; mask++) {
		out.push([values[0], ...rest.filter((_, i) => mask & (1 << i))]);
	}
	return out;
}

function evaluateCategorical(
	n: NodeRows,
	options: SplitOptions,
	attribute: number,
	domain: readonly string[]
): Candidate {
	const byValue = new Map<string, number[]>();
	n.rows.forEach((r, i) => {
		const v = n.examples[r].values[attribute];
		if (v === null) return;
		const key = String(v);
		if (!byValue.has(key)) byValue.set(key, []);
		byValue.get(key)!.push(i);
	});
	const present = [...domain.filter((v) => byValue.has(v))];
	for (const v of byValue.keys()) if (!present.includes(v)) present.push(v);
	if (present.length < 2) return { attribute, best: null, reason: 'one-value' };
	if (options.nominal === 'binary') {
		const groupings = groupingsOf(present).map((left) => {
			const right = present.filter((v) => !left.includes(v));
			return makeSplit(
				n,
				options,
				attribute,
				'group',
				[
					{ condition: { op: 'in', values: left }, entries: left.flatMap((v) => byValue.get(v)!) },
					{ condition: { op: 'in', values: right }, entries: right.flatMap((v) => byValue.get(v)!) }
				],
				{ left }
			);
		});
		const best = pickBest(groupings, options.criterion);
		return {
			attribute,
			best,
			reason: best ? undefined : 'min-leaf',
			groupings,
			rejected: best ? undefined : (pickBest(groupings, options.criterion, true) ?? undefined)
		};
	}
	const values = options.emptyBranches
		? [...domain, ...present.filter((v) => !domain.includes(v))]
		: present;
	const split = makeSplit(
		n,
		options,
		attribute,
		'value',
		values.map((v) => ({ condition: { op: 'in', values: [v] }, entries: byValue.get(v) ?? [] }))
	);
	return split.allowed
		? { attribute, best: split }
		: { attribute, best: null, reason: 'min-leaf', rejected: split };
}

/**
 * Evaluates one attribute at a node. `rows` index `data.training` (or
 * `examples` when given); `weights` are per row entry.
 */
export function evaluateAttribute(
	data: Pick<Dataset, 'attributes' | 'classes' | 'training'>,
	rows: readonly number[],
	attribute: number,
	options: Partial<SplitOptions> = {},
	weights?: readonly number[],
	examples: readonly Example[] = data.training
): Candidate {
	const o = { ...DEFAULT_SPLIT_OPTIONS, ...options };
	const n: NodeRows = { examples, rows, weights, classes: data.classes, parent: [] };
	n.parent = countsOf(
		n,
		rows.map((_, i) => i)
	);
	const attr = data.attributes[attribute];
	return attr.kind === 'numeric'
		? evaluateNumeric(n, o, attribute)
		: evaluateCategorical(n, o, attribute, attr.values);
}

/** Evaluates each attribute in `attributes` (in that order) at a node. */
export function evaluateSplits(
	data: Pick<Dataset, 'attributes' | 'classes' | 'training'>,
	rows: readonly number[],
	attributes: readonly number[],
	options: Partial<SplitOptions> = {},
	weights?: readonly number[],
	examples: readonly Example[] = data.training
): Candidate[] {
	return attributes.map((a) => evaluateAttribute(data, rows, a, options, weights, examples));
}

/**
 * The best candidate by `criterion` (ties: the first, i.e. the attribute
 * listed first, slide 45), and every candidate tied with it.
 */
export function bestCandidate(
	candidates: readonly Candidate[],
	criterion: Criterion
): { best: number | null; ties: number[] } {
	let best = -1;
	let top = -Infinity;
	for (let i = 0; i < candidates.length; i++) {
		const split = candidates[i].best;
		if (split && score(split, criterion) > top + EPS) {
			best = i;
			top = score(split, criterion);
		}
	}
	if (best < 0) return { best: null, ties: [] };
	const ties = candidates
		.map((c, i) => (c.best && Math.abs(score(c.best, criterion) - top) <= EPS ? i : -1))
		.filter((i) => i >= 0);
	return { best, ties };
}
