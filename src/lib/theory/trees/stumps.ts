/**
 * One-dimensional data and decision stumps (Ensemble Methods, slides 19–37):
 * instances with one predictor x and a target y of 1 or -1, and the
 * "one-level binary decision tree" with splitting condition x <= k.
 *
 * Text format (as the slide 19 table, a row of x and a row of y):
 *
 *   # Bagging example (Ensemble Methods, slide 19)
 *   x: 0.1 0.2 0.3 0.4 0.5 0.6 0.7 0.8 0.9 1
 *   y: 1 1 1 -1 -1 -1 -1 1 1 1
 *
 * Numbers are separated by spaces or commas; `#` starts a comment.
 *
 * Stumps are learned with the trees engine (`learnTree` with depth 1).
 * Defaults where the slides are silent (they reproduce every stump of
 * slides 21–22 and 33–34):
 * - Candidate split points are the midpoints between adjacent distinct x
 *   values of the sample (slide 41 of the Decision Trees deck); the split
 *   point with the lowest weighted entropy is chosen; ties go to the smallest
 *   split point (bagging round 5 ties 0.35 with 0.8).
 * - Each side predicts the majority y of its sample instances; a tie goes
 *   to 1 (the class listed first).
 * - A sample with one class gives a constant stump. The slides write it with
 *   split point 0.05, below every x (bagging round 10, AdaBoost round 2):
 *   the smallest x minus half the gap to the next x.
 */
import type { HighlightToken } from '$lib/components/ui/types';
import type { Diagnostic } from '../diagnostics';
import { makeDataset, numberText } from './dataset';
import type { ImpurityMeasure } from './impurity';
import { learnTree } from './learn';
import type { Dataset } from './types';

export type Label = 1 | -1;

/** Instances with one predictor x and a target y (1 or -1). */
export interface Data1D {
	x: number[];
	y: Label[];
}

export const MAX_POINTS_1D = 30;
export const MAX_TEXT_1D = 4000;

/** The two classes in the order ties go: 1 first. */
export const LABELS: readonly Label[] = [1, -1];

const NUMBER = /^[-−]?(\d+\.?\d*|\.\d+)$/;

interface Token {
	text: string;
	start: number;
	end: number;
}

function tokens(body: string, offset: number): Token[] {
	const out: Token[] = [];
	const re = /[^\s,]+/g;
	let m: RegExpExecArray | null;
	while ((m = re.exec(body)))
		out.push({ text: m[0], start: offset + m.index, end: offset + m.index + m[0].length });
	return out;
}

const toNumber = (t: string) => Number(t.replace('−', '-'));

export interface Parsed1D {
	data: Data1D | null;
	diagnostics: Diagnostic[];
}

/** Reads the x and y rows; problems are diagnostics with spans. */
export function parseData1D(text: string): Parsed1D {
	const diagnostics: Diagnostic[] = [];
	const err = (message: string, start?: number, end?: number) =>
		diagnostics.push({
			severity: 'error',
			message,
			...(start !== undefined ? { span: { start, end: end ?? start, source: null } } : {})
		});
	if (text.length > MAX_TEXT_1D) {
		err(`The text is longer than ${MAX_TEXT_1D.toLocaleString('en-US')} characters.`);
		return { data: null, diagnostics };
	}
	const rows: Partial<Record<'x' | 'y', { values: Token[]; start: number; end: number }>> = {};
	let pos = 0;
	for (const line of text.split('\n')) {
		const start = pos;
		pos += line.length + 1;
		const hash = line.indexOf('#');
		const body = hash >= 0 ? line.slice(0, hash) : line;
		if (!body.trim()) continue;
		const m = /^\s*([A-Za-z]+)\s*:/.exec(body);
		const lead = body.length - body.trimStart().length;
		if (!m || !['x', 'y'].includes(m[1].toLowerCase())) {
			err('Expected a line “x: …” or “y: …”.', start + lead, start + body.trimEnd().length);
			continue;
		}
		const key = m[1].toLowerCase() as 'x' | 'y';
		if (rows[key]) {
			err(`A second ${key} line.`, start + lead, start + m[0].length);
			continue;
		}
		rows[key] = {
			values: tokens(body.slice(m[0].length), start + m[0].length),
			start: start + lead,
			end: start + body.trimEnd().length
		};
	}
	if (!rows.x) err('Missing the x line (x: 0.1 0.2 …).');
	if (!rows.y) err('Missing the y line (y: 1 -1 …).');
	if (!rows.x || !rows.y) return { data: null, diagnostics };
	const x: number[] = [];
	for (const t of rows.x.values) {
		if (!NUMBER.test(t.text)) err(`“${t.text}” is not a number.`, t.start, t.end);
		else x.push(toNumber(t.text));
	}
	const y: Label[] = [];
	for (const t of rows.y.values) {
		const v = NUMBER.test(t.text) ? toNumber(t.text) : NaN;
		if (v !== 1 && v !== -1) err(`y must be 1 or -1, not “${t.text}”.`, t.start, t.end);
		else y.push(v);
	}
	if (diagnostics.length) return { data: null, diagnostics };
	if (x.length !== y.length) {
		const longer = x.length > y.length ? rows.x : rows.y;
		err(`${x.length} x values but ${y.length} y values.`, longer.start, longer.end);
	} else if (x.length < 2) err('Give at least 2 instances.', rows.x.start, rows.x.end);
	else if (x.length > MAX_POINTS_1D)
		err(`At most ${MAX_POINTS_1D} instances.`, rows.x.start, rows.x.end);
	if (diagnostics.length) return { data: null, diagnostics };
	return { data: { x, y }, diagnostics };
}

/** The x and y rows as text (numbers as written by `numberText`). */
export function formatData1D(data: Data1D, comment?: string): string {
	const lines = comment ? [`# ${comment}`] : [];
	lines.push(`x: ${data.x.map((v) => numberText(v)).join(' ')}`);
	lines.push(`y: ${data.y.join(' ')}`);
	return lines.join('\n');
}

/** Highlighting: comments, the x: and y: keys, numbers, and y in its class color. */
export function highlightData1D(text: string): HighlightToken[] {
	if (text.length > MAX_TEXT_1D) return [];
	const out: HighlightToken[] = [];
	let pos = 0;
	for (const line of text.split('\n')) {
		const start = pos;
		pos += line.length + 1;
		const hash = line.indexOf('#');
		const body = hash >= 0 ? line.slice(0, hash) : line;
		if (hash >= 0)
			out.push({ from: start + hash, to: start + line.length, className: 'hl-comment' });
		const m = /^\s*([A-Za-z]+)\s*:/.exec(body);
		if (!m) continue;
		const key = m[1].toLowerCase();
		const lead = body.length - body.trimStart().length;
		out.push({ from: start + lead, to: start + m[0].length, className: 'hl-keyword' });
		for (const t of tokens(body.slice(m[0].length), start + m[0].length)) {
			if (!NUMBER.test(t.text)) continue;
			const v = toNumber(t.text);
			const className =
				key === 'y' && (v === 1 || v === -1) ? `hl-tok-${v === 1 ? 1 : 2}` : 'hl-number';
			out.push({ from: t.start, to: t.end, className });
		}
	}
	return out;
}

/** The data as a table for the trees engine: attribute x (numeric), class y with classes 1, -1. */
export function datasetOf(data: Data1D): Dataset {
	return makeDataset({
		attributes: [{ name: 'x', kind: 'numeric' }],
		className: 'y',
		classes: LABELS.map(String),
		training: data.x.map((x, i) => ({ id: String(i + 1), values: [x], label: String(data.y[i]) }))
	});
}

/** A candidate split point of a stump with the sample's class counts on each side. */
export interface StumpCandidate {
	threshold: number;
	/** Counts of y = 1 and y = -1 with x <= k, and with x > k. */
	left: [number, number];
	right: [number, number];
	/** Σ (N(v_j)/N) I(v_j): weighted impurity of the two sides. */
	weighted: number;
	gain: number;
}

/** A decision stump: If x <= k then y = left; If x > k then y = right. */
export interface StumpRule {
	threshold: number;
	left: Label;
	right: Label;
	/** The same prediction on both sides (a sample with one class, or one x). */
	constant: boolean;
}

/** A stump learned from a sample, with the split points it was chosen from. */
export interface Stump extends StumpRule {
	/** Weighted impurity of the chosen split (the sample's impurity when constant). */
	weighted: number;
	/** Every candidate split point of the sample, in ascending order. */
	candidates: StumpCandidate[];
	/** Candidates tied with the chosen one. */
	ties: number[];
}

/** Midpoints without floating-point noise (0.15, not 0.15000000000000002). */
const tidy = (v: number) => Math.round(v * 1e9) / 1e9;

/** Where the slides write a constant stump's split point: below every x (0.05 for x = 0.1, 0.2, …). */
export function constantSplitPoint(x: readonly number[]): number {
	const distinct = [...new Set(x)].sort((a, b) => a - b);
	if (!distinct.length) return 0;
	if (distinct.length === 1) return distinct[0] - 0.5;
	return tidy(distinct[0] - (distinct[1] - distinct[0]) / 2);
}

const labelOf = (s: string | null): Label => (s === '-1' ? -1 : 1);

/**
 * Learns a stump from a sample: `sample` lists instance indices (repeats
 * allowed, a bootstrap sample). Uses `learnTree` with depth 1.
 */
export function learnStump(
	data: Data1D,
	sample: readonly number[],
	measure: ImpurityMeasure = 'entropy',
	table: Dataset = datasetOf(data)
): Stump {
	const result = learnTree(table, { rows: sample, maxDepth: 1, measure });
	const root = result.tree.nodes[0];
	const step = result.steps[0];
	const positions = step.candidates[0]?.positions ?? [];
	const candidates: StumpCandidate[] = positions.map((p) => ({
		threshold: tidy(p.threshold!),
		left: [p.parts[0].counts[0], p.parts[0].counts[1]],
		right: [p.parts[1].counts[0], p.parts[1].counts[1]],
		weighted: p.weighted,
		gain: p.gain
	}));
	if (root.children.length === 0) {
		const label = labelOf(root.label);
		return {
			threshold: constantSplitPoint(data.x),
			left: label,
			right: label,
			constant: true,
			weighted: step.impurity,
			candidates,
			ties: []
		};
	}
	const split = step.split!;
	const threshold = tidy(split.threshold!);
	const best = Math.min(...candidates.map((c) => c.weighted));
	return {
		threshold,
		left: labelOf(result.tree.nodes[root.children[0]].label),
		right: labelOf(result.tree.nodes[root.children[1]].label),
		constant: false,
		weighted: split.weighted,
		candidates,
		ties: candidates
			.map((c, i) => (Math.abs(c.weighted - best) <= 1e-9 && c.threshold !== threshold ? i : -1))
			.filter((i) => i >= 0)
	};
}

/** The stump's prediction for x. */
export function stumpPredict(stump: StumpRule, x: number): Label {
	return x <= stump.threshold ? stump.left : stump.right;
}

/** The two lines the slides write: "If x <= 0.35 then y = 1", "If x > 0.35 then y = -1". */
export function stumpText(stump: StumpRule): [string, string] {
	const k = numberText(stump.threshold);
	return [`If x <= ${k} then y = ${stump.left}`, `If x > ${k} then y = ${stump.right}`];
}

/** Instances (indices) a stump misclassifies. */
export function stumpErrors(stump: StumpRule, data: Data1D): number[] {
	return data.x
		.map((x, i) => (stumpPredict(stump, x) === data.y[i] ? -1 : i))
		.filter((i) => i >= 0);
}

/**
 * The most accurate stumps on the whole data set (slide 19: x <= 0.35 or
 * x <= 0.75, 70%): every midpoint split point with majority predictions on
 * each side, and the constant stumps.
 */
export function bestStumps(data: Data1D): { stumps: StumpRule[]; accuracy: number } {
	const xs = [...new Set(data.x)].sort((a, b) => a - b);
	const n = data.x.length;
	const all = data.x.map((_, i) => i);
	const majorityOf = (idx: number[]): Label => {
		const pos = idx.filter((i) => data.y[i] === 1).length;
		return pos >= idx.length - pos ? 1 : -1;
	};
	const options: StumpRule[] = [];
	for (let s = 0; s < xs.length - 1; s++) {
		const k = tidy((xs[s] + xs[s + 1]) / 2);
		options.push({
			threshold: k,
			left: majorityOf(all.filter((i) => data.x[i] <= k)),
			right: majorityOf(all.filter((i) => data.x[i] > k)),
			constant: false
		});
	}
	const label = majorityOf(all);
	options.push({
		threshold: constantSplitPoint(data.x),
		left: label,
		right: label,
		constant: true
	});
	const correct = (s: StumpRule) => n - stumpErrors(s, data).length;
	const top = Math.max(...options.map(correct));
	const best = options.filter((s) => correct(s) === top);
	const splits = best.filter((s) => !s.constant);
	return { stumps: splits.length ? splits : best, accuracy: top / n };
}

/**
 * Indices of the instances with the given x values (a sample written as x
 * values, as the slides list them), or null when an x is not in the data.
 */
export function sampleFromX(data: Data1D, xs: readonly number[]): number[] | null {
	const out: number[] = [];
	for (const v of xs) {
		const i = data.x.findIndex((x) => Math.abs(x - v) < 1e-9);
		if (i < 0) return null;
		out.push(i);
	}
	return out;
}

/** Sample indices sorted by x (then index), the order the slides list a sample in. */
export function sortSample(data: Data1D, sample: readonly number[]): number[] {
	return [...sample].sort((a, b) => data.x[a] - data.x[b] || a - b);
}

/** Instances not in the sample (out of bag), in data order. */
export function outOfBag(n: number, sample: readonly number[]): number[] {
	const seen = new Set(sample);
	return Array.from({ length: n }, (_, i) => i).filter((i) => !seen.has(i));
}
