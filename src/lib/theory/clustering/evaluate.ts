/**
 * Cluster evaluation and choosing k (Clustering, slides 25, 49–51): the
 * silhouette coefficient, the elbow of an SSE curve, and SSE and average
 * silhouette for k = 1, 2, 3, … on a data set.
 *
 * Conventions (the slides leave these open):
 * - a(i) is the average distance from i to the *other* points of its cluster;
 *   a point alone in its cluster has s(i) = 0. b(i) is the smallest, over the
 *   other non-empty clusters, of the average distance from i to that
 *   cluster's points. s(i) = (b(i) − a(i)) / max(a(i), b(i)), and 0 when both
 *   are 0. The average silhouette needs at least two non-empty clusters.
 * - The elbow marked on an SSE curve is the k where the drop in SSE from
 *   adding one more cluster shrinks the most: the largest ratio
 *   (SSE(k−1) − SSE(k)) / (SSE(k) − SSE(k+1)). For the slide 50 values this
 *   is k = 4 (1,196 / 63 ≈ 19).
 * - "Choosing k" runs k-means++ several times for each k (seeds 1, 2, …) and
 *   keeps the run with the smallest SSE (slide 25: prefer the clustering with
 *   the smaller SSE).
 */
import { MAX_ITERATIONS, runKMeans, type KMeansOptions } from './kmeans';
import { distance, type Metric, type Vector } from './vector';

/** SSE for k = 1 … 8 on the slide 50 chart ("SSE vs. k: elbow at k = 4"). */
export const SLIDE_50_SSE: readonly number[] = [16535, 6850, 1843, 647, 584, 527, 475, 424];

export interface SilhouettePoint {
	/** Average distance to the other points of its own cluster; null when alone. */
	a: number | null;
	/** Smallest average distance to another cluster; null with one cluster. */
	b: number | null;
	s: number;
	cluster: number;
	/** The cluster that gives b(i). */
	nearest: number | null;
	/** Average distance from the point to each cluster (its own: to the other points; null if none). */
	averages: (number | null)[];
}

export interface SilhouetteResult {
	points: SilhouettePoint[];
	/** Average s(i) per cluster (null for an empty cluster). */
	clusters: (number | null)[];
	/** Average s(i) over all points; null with fewer than two non-empty clusters. */
	mean: number | null;
}

/** s(i) from a(i) and b(i) (slide 51). */
export function silhouetteValue(a: number, b: number): number {
	const m = Math.max(a, b);
	return m === 0 ? 0 : (b - a) / m;
}

/** The silhouette coefficient of every point (slide 51). O(n²). */
export function silhouette(
	points: readonly Vector[],
	assignment: readonly number[],
	metric: Metric = 'euclidean'
): SilhouetteResult {
	const k = assignment.length ? Math.max(...assignment) + 1 : 0;
	const sizes = new Array<number>(k).fill(0);
	for (const c of assignment) sizes[c]++;
	const nonEmpty = sizes.filter((s) => s > 0).length;
	const out: SilhouettePoint[] = points.map((p, i) => {
		const sums = new Array<number>(k).fill(0);
		points.forEach((q, j) => {
			if (j !== i) sums[assignment[j]] += distance(p, q, metric);
		});
		const own = assignment[i];
		const averages = sums.map((s, c) => {
			const count = c === own ? sizes[c] - 1 : sizes[c];
			return count > 0 ? s / count : null;
		});
		const a = averages[own];
		let b: number | null = null;
		let nearest: number | null = null;
		averages.forEach((v, c) => {
			if (c === own || v === null) return;
			if (b === null || v < b) {
				b = v;
				nearest = c;
			}
		});
		const s = a === null || b === null ? 0 : silhouetteValue(a, b);
		return { a, b, s, cluster: own, nearest, averages };
	});
	const clusters = sizes.map((size, c) => {
		if (!size) return null;
		let sum = 0;
		out.forEach((p) => {
			if (p.cluster === c) sum += p.s;
		});
		return sum / size;
	});
	const mean = nonEmpty >= 2 && out.length ? out.reduce((a, p) => a + p.s, 0) / out.length : null;
	return { points: out, clusters, mean };
}

/**
 * Index of the elbow in `values` (SSE for consecutive k): the largest ratio
 * of the drop before a point to the drop after it. Null with fewer than three
 * values or no drop. A zero drop after a positive one counts as an infinite
 * ratio; the first largest ratio wins.
 */
export function elbowIndex(values: readonly number[]): number | null {
	if (values.length < 3) return null;
	const scale = Math.max(...values.map(Math.abs), 1);
	const tiny = 1e-12 * scale;
	let best: number | null = null;
	let bestRatio = -Infinity;
	for (let i = 1; i < values.length - 1; i++) {
		const before = values[i - 1] - values[i];
		const after = values[i] - values[i + 1];
		if (before <= tiny) continue;
		const ratio = after <= tiny ? Infinity : before / after;
		if (ratio > bestRatio) {
			best = i;
			bestRatio = ratio;
		}
	}
	return best;
}

/** The drop ratios used by elbowIndex: entry i is for values[i] (null at the ends). */
export function elbowRatios(values: readonly number[]): (number | null)[] {
	const scale = Math.max(...values.map(Math.abs), 1);
	const tiny = 1e-12 * scale;
	return values.map((v, i) => {
		if (i === 0 || i === values.length - 1) return null;
		const before = values[i - 1] - v;
		const after = v - values[i + 1];
		if (before <= tiny) return null;
		return after <= tiny ? Infinity : before / after;
	});
}

export interface KChoice {
	k: number;
	/** Smallest final SSE over the runs. */
	sse: number;
	/** Average silhouette of that run (null for k = 1). */
	silhouette: number | null;
	/** The seed of the kept run. */
	seed: number;
}

export interface ChooseKOptions extends Pick<KMeansOptions, 'metric' | 'stop' | 'empty'> {
	/** Largest k (default 8, at most the number of points). */
	kMax?: number;
	/** k-means++ runs per k (default 10). */
	runs?: number;
}

/** SSE and average silhouette for k = 1 … kMax, each the best of `runs` k-means++ runs. */
export function chooseK(points: readonly Vector[], options: ChooseKOptions = {}): KChoice[] {
	const kMax = Math.min(options.kMax ?? 8, points.length);
	const runs = Math.max(1, options.runs ?? 10);
	const metric = options.metric ?? 'euclidean';
	const out: KChoice[] = [];
	for (let k = 1; k <= kMax; k++) {
		let best: { sse: number; assignment: number[]; seed: number } | null = null;
		for (let seed = 1; seed <= (k === 1 ? 1 : runs); seed++) {
			const r = runKMeans(points, {
				k,
				init: 'kmeans++',
				seed,
				metric,
				stop: options.stop,
				empty: options.empty,
				maxIterations: MAX_ITERATIONS,
				record: false
			});
			if (!best || r.sse < best.sse - 1e-12 * Math.max(1, r.sse))
				best = { sse: r.sse, assignment: r.assignment, seed };
		}
		out.push({
			k,
			sse: best!.sse,
			silhouette: k === 1 ? null : silhouette(points, best!.assignment, metric).mean,
			seed: best!.seed
		});
	}
	return out;
}
