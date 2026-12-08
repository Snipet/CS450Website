/**
 * DBSCAN (Clustering, slide 46) with a step trace:
 *
 * - Two parameters: radius Eps and a count MinPts.
 * - Core: at least MinPts points (itself included) within Eps.
 * - Border: not core, but within Eps of a core point.
 * - Noise: neither core nor border.
 * - Link core points within Eps; each connected group is a cluster.
 * - Attach border points; discard noise.
 *
 * Conventions (the slides leave these open): "within Eps" means a distance
 * ≤ Eps; clusters are numbered in the order of their lowest-numbered core
 * point; a border point within Eps of core points of several clusters joins
 * the cluster of the nearest such core point (ties: the lowest point index).
 */
import { distance, type Metric, type Vector } from './vector';

export type PointKind = 'core' | 'border' | 'noise';

export const MIN_PTS_MAX = 50;

export interface DbscanOptions {
	eps: number;
	minPts: number;
	metric?: Metric;
}

export type DbscanStep =
	| {
			kind: 'count';
			point: number;
			/** Points within Eps, the point itself included, ascending. */
			neighbors: number[];
			core: boolean;
	  }
	| {
			kind: 'label';
			point: number;
			label: 'border' | 'noise';
			/** Border: the nearest core point within Eps. */
			via: number | null;
	  }
	| {
			kind: 'cluster';
			cluster: number;
			/** Its core points, ascending. */
			core: number[];
			/** Pairs of its core points within Eps of each other. */
			links: [number, number][];
	  }
	| { kind: 'attach'; point: number; cluster: number; via: number }
	| { kind: 'done'; clusters: number; noise: number[] };

export interface DbscanResult {
	eps: number;
	minPts: number;
	neighbors: number[][];
	kinds: PointKind[];
	/** Cluster index of each point; null for noise. */
	cluster: (number | null)[];
	/** Members of each cluster (core and border points), ascending. */
	clusters: number[][];
	/** Border points: the core point they are attached through. */
	via: (number | null)[];
	/** Every pair of core points within Eps. */
	links: [number, number][];
	steps: DbscanStep[];
}

/** Whether d is within Eps (≤, with a tolerance for rounding). */
export const withinEps = (d: number, eps: number): boolean => d <= eps + 1e-9 * Math.max(1, eps);

/** Indices of the points within Eps of point i (itself included), ascending. */
export function epsNeighbors(
	points: readonly Vector[],
	i: number,
	eps: number,
	metric: Metric = 'euclidean'
): number[] {
	const out: number[] = [];
	points.forEach((q, j) => {
		if (withinEps(distance(points[i], q, metric), eps)) out.push(j);
	});
	return out;
}

export function dbscan(points: readonly Vector[], options: DbscanOptions): DbscanResult {
	const { eps, minPts } = options;
	const metric = options.metric ?? 'euclidean';
	const n = points.length;
	const steps: DbscanStep[] = [];
	const neighbors = points.map((_, i) => epsNeighbors(points, i, eps, metric));
	const isCore = neighbors.map((nb) => nb.length >= minPts);
	neighbors.forEach((nb, i) =>
		steps.push({ kind: 'count', point: i, neighbors: nb, core: isCore[i] })
	);

	const kinds: PointKind[] = isCore.map((c) => (c ? 'core' : 'noise'));
	const via: (number | null)[] = new Array(n).fill(null);
	for (let i = 0; i < n; i++) {
		if (isCore[i]) continue;
		let best: number | null = null;
		let bestD = Infinity;
		for (const j of neighbors[i]) {
			if (!isCore[j]) continue;
			const d = distance(points[i], points[j], metric);
			if (d < bestD) {
				best = j;
				bestD = d;
			}
		}
		if (best !== null) {
			kinds[i] = 'border';
			via[i] = best;
		}
		steps.push({ kind: 'label', point: i, label: kinds[i] as 'border' | 'noise', via: best });
	}

	const cluster: (number | null)[] = new Array(n).fill(null);
	const clusters: number[][] = [];
	const links: [number, number][] = [];
	for (let i = 0; i < n; i++)
		for (const j of neighbors[i]) if (j > i && isCore[i] && isCore[j]) links.push([i, j]);
	for (let i = 0; i < n; i++) {
		if (!isCore[i] || cluster[i] !== null) continue;
		const c = clusters.length;
		const core: number[] = [];
		const queue = [i];
		cluster[i] = c;
		while (queue.length) {
			const p = queue.shift()!;
			core.push(p);
			for (const q of neighbors[p])
				if (isCore[q] && cluster[q] === null) {
					cluster[q] = c;
					queue.push(q);
				}
		}
		core.sort((a, b) => a - b);
		clusters.push([...core]);
		steps.push({
			kind: 'cluster',
			cluster: c,
			core,
			links: links.filter(([a]) => cluster[a] === c)
		});
	}
	for (let i = 0; i < n; i++) {
		if (kinds[i] !== 'border') continue;
		const c = cluster[via[i]!]!;
		cluster[i] = c;
		clusters[c].push(i);
		steps.push({ kind: 'attach', point: i, cluster: c, via: via[i]! });
	}
	for (const members of clusters) members.sort((a, b) => a - b);
	const noise = kinds.flatMap((k, i) => (k === 'noise' ? [i] : []));
	steps.push({ kind: 'done', clusters: clusters.length, noise });

	return { eps, minPts, neighbors, kinds, cluster, clusters, via, links, steps };
}

/** Each point's distance to its k-th nearest other point, sorted descending (slide 47's k-NN plot). */
export function kDistances(
	points: readonly Vector[],
	k: number,
	metric: Metric = 'euclidean'
): number[] {
	if (k < 1 || points.length <= k) return [];
	return points
		.map((p, i) => {
			const ds = points.flatMap((q, j) => (j === i ? [] : [distance(p, q, metric)]));
			ds.sort((a, b) => a - b);
			return ds[k - 1];
		})
		.sort((a, b) => b - a);
}
