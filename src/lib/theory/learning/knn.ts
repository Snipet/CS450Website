/**
 * Nearest-neighbor and k-nearest-neighbor classification (Machine Learning,
 * slides 16–18): f(x) = label of the training example nearest to x; for k > 1,
 * find the k closest training points and vote for the class label.
 *
 * Choices where the slides are silent:
 * - Distance: Euclidean (slide 16: "All we need is a distance function").
 * - Equal distances: the point listed first ranks first.
 * - Tied votes (`TieRule`): 'nearest' (default) gives the vote to the tied
 *   class whose member comes first in the ranked neighbors, i.e. the nearest;
 *   'none' leaves the point unclassified, like the white areas of the slide 18
 *   5-NN figure.
 */
import type { Bounds, LabeledPoint, PointSet } from './points';

export type TieRule = 'nearest' | 'none';
export const TIE_RULES: readonly TieRule[] = ['nearest', 'none'];
export const DEFAULT_TIE_RULE: TieRule = 'nearest';

export interface Neighbor {
	/** Index of the training point. */
	index: number;
	distance: number;
	label: string;
}

export interface Vote {
	label: string;
	count: number;
}

export interface KnnResult {
	k: number;
	/** The k nearest training points, nearest first. */
	neighbors: Neighbor[];
	/** Votes per class, in class order (classes with no vote included). */
	votes: Vote[];
	/** The predicted class, or null for a tie under the 'none' rule. */
	winner: string | null;
	/** Classes sharing the most votes when there is a tie (empty otherwise). */
	tied: string[];
	/** Distance to the k-th neighbor: the radius of the circle around the query. */
	radius: number;
}

export const distance = (ax: number, ay: number, bx: number, by: number): number =>
	Math.hypot(ax - bx, ay - by);

/** All training points ranked by distance to the query (ties: listed first ranks first). */
export function rankNeighbors(
	points: readonly LabeledPoint[],
	query: { x: number; y: number }
): Neighbor[] {
	return points
		.map((p, index) => ({ index, distance: distance(p.x, p.y, query.x, query.y), label: p.label }))
		.sort((a, b) => a.distance - b.distance || a.index - b.index);
}

/** The vote among ranked neighbors (the first k of `ranked`). */
export function voteOf(
	ranked: readonly Neighbor[],
	classes: readonly string[],
	k: number,
	tie: TieRule = DEFAULT_TIE_RULE
): { votes: Vote[]; winner: string | null; tied: string[] } {
	const first = ranked.slice(0, Math.max(0, k));
	const votes = classes.map((label) => ({ label, count: 0 }));
	for (const n of first) {
		const v = votes.find((x) => x.label === n.label);
		if (v) v.count++;
	}
	const most = Math.max(0, ...votes.map((v) => v.count));
	if (most === 0) return { votes, winner: null, tied: [] };
	const top = votes.filter((v) => v.count === most).map((v) => v.label);
	if (top.length === 1) return { votes, winner: top[0], tied: [] };
	const winner =
		tie === 'nearest' ? (first.find((n) => top.includes(n.label))?.label ?? null) : null;
	return { votes, winner, tied: top };
}

/** k-NN classification of one query point. k is clamped to 1 … number of points. */
export function knnClassify(
	set: PointSet,
	query: { x: number; y: number },
	k: number,
	tie: TieRule = DEFAULT_TIE_RULE
): KnnResult {
	const kk = clampK(k, set.points.length);
	const ranked = rankNeighbors(set.points, query);
	const neighbors = ranked.slice(0, kk);
	const { votes, winner, tied } = voteOf(ranked, set.classes, kk, tie);
	return { k: kk, neighbors, votes, winner, tied, radius: neighbors[kk - 1]?.distance ?? 0 };
}

/** k as a whole number in 1 … n (1 when there are no points). */
export function clampK(k: number, n: number): number {
	if (!Number.isFinite(k)) return 1;
	return Math.max(1, Math.min(Math.round(k), Math.max(1, n)));
}

export type KnnStepKind = 'distances' | 'neighbor' | 'vote';

export interface KnnStep {
	kind: KnnStepKind;
	/** Neighbors taken so far (0 at 'distances', i at the i-th 'neighbor', k at 'vote'). */
	taken: number;
	/** The neighbor taken at this step ('neighbor' only). */
	neighbor?: Neighbor;
	/** Votes counted so far. */
	votes: Vote[];
}

/**
 * The classification as steps: compute the distances, take the neighbors one
 * at a time (the circle grows to each), then vote. k + 2 steps.
 */
export function knnTrace(result: KnnResult, classes: readonly string[]): KnnStep[] {
	const steps: KnnStep[] = [
		{ kind: 'distances', taken: 0, votes: classes.map((label) => ({ label, count: 0 })) }
	];
	const counts = new Map(classes.map((c) => [c, 0]));
	result.neighbors.forEach((n, i) => {
		counts.set(n.label, (counts.get(n.label) ?? 0) + 1);
		steps.push({
			kind: 'neighbor',
			taken: i + 1,
			neighbor: n,
			votes: classes.map((label) => ({ label, count: counts.get(label) ?? 0 }))
		});
	});
	steps.push({ kind: 'vote', taken: result.neighbors.length, votes: result.votes });
	return steps;
}

/** The k nearest of `points` to (x, y) as indices, nearest first (ties: lower index first). */
function nearestIndices(
	points: readonly LabeledPoint[],
	x: number,
	y: number,
	k: number
): number[] {
	const idx: number[] = [];
	const dist: number[] = [];
	for (let i = 0; i < points.length; i++) {
		const d = (points[i].x - x) ** 2 + (points[i].y - y) ** 2;
		if (idx.length === k && d >= dist[k - 1]) continue;
		let j = idx.length < k ? idx.length : k - 1;
		while (j > 0 && dist[j - 1] > d) {
			if (j < k) {
				idx[j] = idx[j - 1];
				dist[j] = dist[j - 1];
			}
			j--;
		}
		idx[j] = i;
		dist[j] = d;
	}
	return idx;
}

/** A k-NN predictor over a training set: the class for a location, or null for a tie ('none'). */
export function knnPredictor(
	set: PointSet,
	k: number,
	tie: TieRule = DEFAULT_TIE_RULE
): (x: number, y: number) => string | null {
	const kk = clampK(k, set.points.length);
	return (x, y) => {
		if (!set.points.length) return null;
		const near = nearestIndices(set.points, x, y, kk);
		const ranked = near.map((index) => ({ index, distance: 0, label: set.points[index].label }));
		return voteOf(ranked, set.classes, kk, tie).winner;
	};
}

export interface RegionGrid {
	cols: number;
	rows: number;
	bounds: Bounds;
	/** Class index per cell, row by row from the top (y1) down; −1 for a tie. */
	cells: Int8Array;
}

/**
 * Decision regions: the predicted class at the center of each cell of a
 * cols × rows grid over `bounds` (row 0 at the top).
 */
export function regionGrid(
	predict: (x: number, y: number) => string | null,
	classes: readonly string[],
	bounds: Bounds,
	cols: number,
	rows: number
): RegionGrid {
	const c = Math.max(1, Math.min(400, Math.floor(cols)));
	const r = Math.max(1, Math.min(400, Math.floor(rows)));
	const cells = new Int8Array(c * r);
	const w = (bounds.x1 - bounds.x0) / c;
	const h = (bounds.y1 - bounds.y0) / r;
	for (let row = 0; row < r; row++) {
		const y = bounds.y1 - (row + 0.5) * h;
		for (let col = 0; col < c; col++) {
			const x = bounds.x0 + (col + 0.5) * w;
			const label = predict(x, y);
			cells[row * c + col] = label === null ? -1 : classes.indexOf(label);
		}
	}
	return { cols: c, rows: r, bounds, cells };
}

/**
 * For each query, the training indices ranked by distance (all of them), so
 * one ranking serves every k. Ties: lower index first.
 */
export function rankAll(
	train: readonly LabeledPoint[],
	queries: readonly { x: number; y: number }[]
): Int32Array[] {
	return queries.map((q) => {
		const d = train.map((p) => (p.x - q.x) ** 2 + (p.y - q.y) ** 2);
		const order = Int32Array.from(train.keys());
		order.sort((a, b) => d[a] - d[b] || a - b);
		return order;
	});
}

/** Predictions for every query at one k from `rankAll`'s rankings. */
export function predictRanked(
	train: readonly LabeledPoint[],
	classes: readonly string[],
	rankings: readonly Int32Array[],
	k: number,
	tie: TieRule = DEFAULT_TIE_RULE
): (string | null)[] {
	const kk = clampK(k, train.length);
	return rankings.map((order) => {
		const ranked = Array.from(order.subarray(0, kk), (index) => ({
			index,
			distance: 0,
			label: train[index].label
		}));
		return voteOf(ranked, classes, kk, tie).winner;
	});
}
