/**
 * Linear classifiers (Machine Learning, slides 20–22).
 *
 * - Two classes: f(x) = sgn(w1x1 + w2x2 + … + wDxD + b) = sgn(w · x + b)
 *   (slide 20). sgn(z) = +1 if z > 0, else −1, as on the Neural Networks deck,
 *   so a point exactly on the line counts as −1.
 * - Several classes: one score per class, f(x_i; W, b) = W x_i + b, one row of
 *   W per class (slide 21); the predicted class has the highest score (ties:
 *   the first such row).
 */
import type { Bounds, PointSet } from './points';

/** +1 if z > 0, else −1. */
export const sgn = (z: number): 1 | -1 => (z > 0 ? 1 : -1);

export interface LinearModel {
	/** Weights (w1, w2) of the two features. */
	w: [number, number];
	b: number;
}

export const linearScore = (m: LinearModel, x: number, y: number): number =>
	m.w[0] * x + m.w[1] * y + m.b;

export interface LinearPointResult {
	index: number;
	/** w · x + b. */
	score: number;
	sign: 1 | -1;
	predicted: string;
	correct: boolean;
}

export interface LinearClassification {
	positive: string;
	/** The class predicted for −1: the other class, or "not <positive>" with three or more classes. */
	negative: string;
	results: LinearPointResult[];
	errors: number;
	errorRate: number;
}

/** The −1 class name for a point set: the one other class, or "not …" when there are several. */
export function negativeClass(set: PointSet, positive: string): string {
	const others = set.classes.filter((c) => c !== positive);
	return others.length === 1 ? others[0] : `not ${positive}`;
}

/** Classifies every point with sgn(w · x + b): +1 is `positive`, −1 the rest. */
export function classifyLinear(
	set: PointSet,
	model: LinearModel,
	positive: string
): LinearClassification {
	const negative = negativeClass(set, positive);
	const results = set.points.map((p, index) => {
		const score = linearScore(model, p.x, p.y);
		const sign = sgn(score);
		const predicted = sign === 1 ? positive : negative;
		const correct = sign === 1 ? p.label === positive : p.label !== positive;
		return { index, score, sign, predicted, correct };
	});
	const errors = results.filter((r) => !r.correct).length;
	return {
		positive,
		negative,
		results,
		errors,
		errorRate: results.length ? errors / results.length : 0
	};
}

/**
 * The part of the line w · x + b = 0 inside `bounds`, as two end points, or
 * null when the line misses the box (or w = 0).
 */
export function lineInBounds(
	m: LinearModel,
	bounds: Bounds
): [{ x: number; y: number }, { x: number; y: number }] | null {
	const [a, c] = m.w;
	const pts: { x: number; y: number }[] = [];
	const add = (x: number, y: number) => {
		const eps = 1e-9 * (1 + Math.abs(bounds.x1 - bounds.x0) + Math.abs(bounds.y1 - bounds.y0));
		if (x < bounds.x0 - eps || x > bounds.x1 + eps || y < bounds.y0 - eps || y > bounds.y1 + eps)
			return;
		if (pts.some((p) => Math.abs(p.x - x) < eps && Math.abs(p.y - y) < eps)) return;
		pts.push({ x, y });
	};
	if (Math.abs(c) > 1e-12) {
		add(bounds.x0, -(a * bounds.x0 + m.b) / c);
		add(bounds.x1, -(a * bounds.x1 + m.b) / c);
	}
	if (Math.abs(a) > 1e-12) {
		add(-(c * bounds.y0 + m.b) / a, bounds.y0);
		add(-(c * bounds.y1 + m.b) / a, bounds.y1);
	}
	if (pts.length < 2) return null;
	// The two points farthest apart (corners can add a third).
	let best: [number, number] = [0, 1];
	let far = -1;
	for (let i = 0; i < pts.length; i++)
		for (let j = i + 1; j < pts.length; j++) {
			const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
			if (d > far) {
				far = d;
				best = [i, j];
			}
		}
	return [pts[best[0]], pts[best[1]]];
}

/** "x2 = 1.7·x1 − 4.9" style slope form of w · x + b = 0 (null when w2 = 0). */
export function slopeForm(m: LinearModel): { slope: number; intercept: number } | null {
	if (Math.abs(m.w[1]) < 1e-12) return null;
	return { slope: -m.w[0] / m.w[1], intercept: -m.b / m.w[1] };
}

export interface MultiClassScores {
	/** terms[c][d] = W[c][d] · x[d]. */
	terms: number[][];
	/** (W x)[c]. */
	wx: number[];
	/** (W x + b)[c]. */
	scores: number[];
	/** Row with the highest score (first on ties). */
	best: number;
}

/** W x + b for a weight matrix with one row per class (slide 21). Missing entries count as 0. */
export function multiClassScores(
	W: readonly (readonly number[])[],
	x: readonly number[],
	b: readonly number[]
): MultiClassScores {
	const terms = W.map((row) => x.map((xd, d) => (row[d] ?? 0) * xd));
	const wx = terms.map((t) => roundSum(t));
	const scores = wx.map((v, c) => roundSum([v, b[c] ?? 0]));
	let best = 0;
	scores.forEach((s, c) => {
		if (s > scores[best]) best = c;
	});
	return { terms, wx, scores, best };
}

/** A sum with floating-point noise removed (12 significant decimals). */
function roundSum(values: readonly number[]): number {
	const s = values.reduce((a, v) => a + v, 0);
	return Number(s.toFixed(10));
}

/**
 * A linear model fitted by least squares to targets +1 (`positive`) and −1
 * (the rest). The slides leave training open ("How to train the linear
 * function?", slide 22); least squares is the choice used where a tool needs
 * a fitted line. Returns null when the points do not determine a line.
 */
export function leastSquaresLine(set: PointSet, positive: string): LinearModel | null {
	// Normal equations for [w1, w2, b] with rows (x, y, 1).
	const A = [
		[0, 0, 0],
		[0, 0, 0],
		[0, 0, 0]
	];
	const r = [0, 0, 0];
	for (const p of set.points) {
		const row = [p.x, p.y, 1];
		const t = p.label === positive ? 1 : -1;
		for (let i = 0; i < 3; i++) {
			r[i] += row[i] * t;
			for (let j = 0; j < 3; j++) A[i][j] += row[i] * row[j];
		}
	}
	const sol = solve3(A, r);
	if (!sol) return null;
	return { w: [sol[0], sol[1]], b: sol[2] };
}

/** Solves a 3 × 3 system by Gaussian elimination with partial pivoting; null when singular. */
function solve3(A: number[][], r: number[]): number[] | null {
	const m = A.map((row, i) => [...row, r[i]]);
	const n = 3;
	const scale = Math.max(1e-300, ...m.flat().map(Math.abs));
	for (let col = 0; col < n; col++) {
		let piv = col;
		for (let i = col + 1; i < n; i++) if (Math.abs(m[i][col]) > Math.abs(m[piv][col])) piv = i;
		if (Math.abs(m[piv][col]) < 1e-12 * scale) return null;
		[m[col], m[piv]] = [m[piv], m[col]];
		for (let i = 0; i < n; i++) {
			if (i === col) continue;
			const f = m[i][col] / m[col][col];
			for (let j = col; j <= n; j++) m[i][j] -= f * m[col][j];
		}
	}
	return m.map((row, i) => row[n] / row[i]);
}
