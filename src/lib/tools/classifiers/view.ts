/**
 * What the classifiers tool shows: the k-NN run with its steps and ranked
 * neighbor table, the linear classifier's formula and errors, and the slide
 * 21 score rows.
 */
import {
	classifyLinear,
	formatNumber,
	formatPercent,
	knnClassify,
	knnTrace,
	multiClassScores,
	pointName,
	rankNeighbors,
	slopeForm,
	type KnnResult,
	type KnnStep,
	type LinearClassification,
	type LinearModel,
	type MultiClassScores,
	type Neighbor,
	type PointSet,
	type TieRule
} from '$lib/theory/learning';

/** "(44, 36)". */
export const coords = (x: number, y: number): string =>
	`(${formatNumber(x, 3)}, ${formatNumber(y, 3)})`;

/** "S1 (44, 36)" or "point 7 (5.3, 3.8)". */
export function pointLabel(set: PointSet, index: number): string {
	const p = set.points[index];
	const name = p.name ?? `point ${index + 1}`;
	return `${name} ${coords(p.x, p.y)}`;
}

export interface KnnRun {
	set: PointSet;
	query: { x: number; y: number };
	tie: TieRule;
	result: KnnResult;
	steps: KnnStep[];
	/** Every training point ranked by distance. */
	ranked: Neighbor[];
}

export function runKnn(
	set: PointSet,
	query: { x: number; y: number },
	k: number,
	tie: TieRule
): KnnRun {
	const result = knnClassify(set, query, k, tie);
	return {
		set,
		query,
		tie,
		result,
		steps: knnTrace(result, set.classes),
		ranked: rankNeighbors(set.points, query)
	};
}

export type NeighborStatus = 'taken' | 'pending' | 'outside';

export interface NeighborRow {
	rank: number;
	index: number;
	name: string;
	label: string;
	distance: number;
	status: NeighborStatus;
}

/**
 * Rows of the ranked-neighbor table at a step: the k nearest (taken so far
 * or still pending) and up to `extra` points beyond k.
 */
export function neighborRows(run: KnnRun, step: number, extra = 3): NeighborRow[] {
	const taken = run.steps[Math.max(0, Math.min(step, run.steps.length - 1))]?.taken ?? 0;
	const k = run.result.k;
	return run.ranked.slice(0, k + extra).map((n, i) => ({
		rank: i + 1,
		index: n.index,
		name: pointName(run.set, n.index),
		label: n.label,
		distance: n.distance,
		status: i < taken ? 'taken' : i < k ? 'pending' : 'outside'
	}));
}

/** Training indices taken as neighbors by the step. */
export function takenAt(run: KnnRun, step: number): number[] {
	const s = run.steps[Math.max(0, Math.min(step, run.steps.length - 1))];
	return run.ranked.slice(0, s?.taken ?? 0).map((n) => n.index);
}

/** Radius of the circle at a step: through the last neighbor taken (0 before any). */
export function radiusAt(run: KnnRun, step: number): number {
	const s = run.steps[Math.max(0, Math.min(step, run.steps.length - 1))];
	if (!s || s.taken === 0) return 0;
	return run.ranked[s.taken - 1].distance;
}

const term = (coef: number, name: string, first: boolean): string => {
	const c = formatNumber(Math.abs(coef), 4);
	const sign = coef < 0 ? (first ? '−' : ' − ') : first ? '' : ' + ';
	return `${sign}${c}·${name}`;
};

/** "sgn(1.7·x1 − 1·x2 − 4.9)". */
export function formulaText(m: LinearModel): string {
	const b = m.b === 0 ? '' : `${m.b < 0 ? ' − ' : ' + '}${formatNumber(Math.abs(m.b), 4)}`;
	return `sgn(${term(m.w[0], 'x1', true)}${term(m.w[1], 'x2', false)}${b})`;
}

/** The line w · x + b = 0 solved for x2 (or x1 when it is vertical). */
export function lineText(m: LinearModel): string {
	const f = slopeForm(m);
	if (f) {
		const slope = f.slope === 0 ? '' : `${formatNumber(f.slope, 4)}·x1`;
		const icpt =
			f.intercept === 0 && slope
				? ''
				: slope
					? `${f.intercept < 0 ? ' − ' : ' + '}${formatNumber(Math.abs(f.intercept), 4)}`
					: formatNumber(f.intercept, 4);
		return `x2 = ${slope}${icpt}`;
	}
	if (m.w[0] !== 0) return `x1 = ${formatNumber(-m.b / m.w[0], 4)}`;
	return 'no line (w = 0)';
}

export interface LinearRun {
	classification: LinearClassification;
	/** Indices of misclassified points. */
	wrong: number[];
	summary: string;
}

export function runLinear(set: PointSet, m: LinearModel, positive: string): LinearRun {
	const classification = classifyLinear(set, m, positive);
	const wrong = classification.results.filter((r) => !r.correct).map((r) => r.index);
	const n = set.points.length;
	const summary =
		wrong.length === 0
			? `Every one of the ${n} points is on its class’s side: no errors.`
			: `${wrong.length} of ${n} points ${wrong.length === 1 ? 'is' : 'are'} on the wrong side: error rate ${wrong.length}/${n} = ${formatPercent(classification.errorRate)}.`;
	return { classification, wrong, summary };
}

/** The positive class name in use: the saved one when it is a class, else the second class. */
export function positiveClass(set: PointSet, saved: string): string {
	if (set.classes.includes(saved)) return saved;
	return set.classes[1] ?? set.classes[0] ?? '';
}

export interface ScoreRow {
	cls: string;
	/** "0.2·56 + (−0.5)·231 + 0.1·24 + 2·2 + 1.1". */
	sum: string;
	score: number;
	best: boolean;
}

const paren = (v: number) => (v < 0 ? `(${formatNumber(v, 4)})` : formatNumber(v, 4));

/** One row per class: the sum written out and the score. */
export function scoreRows(
	classes: readonly string[],
	W: readonly (readonly number[])[],
	x: readonly number[],
	b: readonly number[]
): { rows: ScoreRow[]; scores: MultiClassScores } {
	const scores = multiClassScores(W, x, b);
	const rows = classes.map((cls, c) => {
		const products = x.map((xd, d) => `${paren(W[c][d])}·${paren(xd)}`).join(' + ');
		const bias = b[c] < 0 ? ` − ${formatNumber(-b[c], 4)}` : ` + ${formatNumber(b[c], 4)}`;
		return { cls, sum: `${products}${bias}`, score: scores.scores[c], best: c === scores.best };
	});
	return { rows, scores };
}
