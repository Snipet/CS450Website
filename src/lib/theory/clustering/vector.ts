/**
 * Points as coordinate vectors, the two distance measures of the Clustering
 * deck (slide 23: "Euclidean distance", "Manhattan distance"), means
 * (centroids, slide 14), and medoids.
 */

/** A data point or centroid: its coordinates (the tools use two). */
export type Vector = readonly number[];

export type Metric = 'euclidean' | 'manhattan';

export const METRICS: readonly Metric[] = ['euclidean', 'manhattan'];

export const METRIC_NAMES: Record<Metric, string> = {
	euclidean: 'Euclidean distance',
	manhattan: 'Manhattan distance'
};

export const isMetric = (v: unknown): v is Metric => (METRICS as readonly unknown[]).includes(v);

/** √Σ (aᵢ − bᵢ)². */
export function euclidean(a: Vector, b: Vector): number {
	let s = 0;
	for (let i = 0; i < a.length; i++) {
		const d = a[i] - b[i];
		s += d * d;
	}
	return Math.sqrt(s);
}

/** Σ |aᵢ − bᵢ|. */
export function manhattan(a: Vector, b: Vector): number {
	let s = 0;
	for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
	return s;
}

export function distance(a: Vector, b: Vector, metric: Metric = 'euclidean'): number {
	return metric === 'manhattan' ? manhattan(a, b) : euclidean(a, b);
}

/** The squared distance: Σ (aᵢ − bᵢ)² (Euclidean), or the squared Manhattan distance. */
export function squaredDistance(a: Vector, b: Vector, metric: Metric = 'euclidean'): number {
	if (metric === 'manhattan') {
		const d = manhattan(a, b);
		return d * d;
	}
	let s = 0;
	for (let i = 0; i < a.length; i++) {
		const d = a[i] - b[i];
		s += d * d;
	}
	return s;
}

/**
 * The mean of the points with the given indices (all points when omitted):
 * the centroid of a cluster (slide 14). Throws on an empty set (a programming
 * error: callers handle empty clusters).
 */
export function meanOf(points: readonly Vector[], members?: readonly number[]): Vector {
	const ids = members ?? points.map((_, i) => i);
	if (ids.length === 0) throw new Error('meanOf: no points');
	const dim = points[ids[0]].length;
	const sum = new Array<number>(dim).fill(0);
	for (const i of ids) for (let d = 0; d < dim; d++) sum[d] += points[i][d];
	return sum.map((s) => s / ids.length);
}

/** Exactly equal coordinates. */
export function sameVector(a: Vector, b: Vector): boolean {
	return a.length === b.length && a.every((v, i) => v === b[i]);
}

/**
 * The medoid of a cluster (slide 14: the most representative point): the
 * member with the smallest sum of distances to the other members. Ties go to
 * the lowest point index. Returns -1 for an empty cluster.
 */
export function medoidOf(
	points: readonly Vector[],
	members: readonly number[],
	metric: Metric = 'euclidean'
): number {
	let best = -1;
	let bestSum = Infinity;
	for (const i of members) {
		let sum = 0;
		for (const j of members) if (j !== i) sum += distance(points[i], points[j], metric);
		if (sum < bestSum - 1e-12 * Math.max(1, sum) || (best >= 0 && sum === bestSum && i < best)) {
			best = i;
			bestSum = sum;
		}
	}
	return best;
}

/** Smallest box holding the points: [minX, minY, maxX, maxY] over the first two coordinates. */
export function boundsOf(points: readonly Vector[]): [number, number, number, number] | null {
	if (points.length === 0) return null;
	let x0 = Infinity;
	let y0 = Infinity;
	let x1 = -Infinity;
	let y1 = -Infinity;
	for (const p of points) {
		x0 = Math.min(x0, p[0]);
		x1 = Math.max(x1, p[0]);
		y0 = Math.min(y0, p[1]);
		y1 = Math.max(y1, p[1]);
	}
	return [x0, y0, x1, y1];
}
