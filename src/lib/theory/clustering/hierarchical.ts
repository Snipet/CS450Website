/**
 * Agglomerative hierarchical clustering (Clustering, slide 34) with a step
 * trace:
 *
 * ```
 * 1. Compute the proximity matrix
 * 2. Let each data point be a cluster
 * 3. Repeat
 * 4.        Merge the two closest clusters
 * 5.        Update the proximity matrix
 * 6. Until only a single cluster remains
 * ```
 *
 * Cluster proximity (slides 35–38, 40): MIN (single link), MAX (complete
 * link) and group average from the proximity matrix (a given matrix, or
 * Euclidean distances of the points); distance between centroids and Ward's
 * linkage (the increase in total SSE, |A||B| / (|A| + |B|) · ‖c_A − c_B‖²)
 * from the coordinates. Merge heights are these proximities.
 *
 * Conventions (the slides leave these open):
 * - Ties: clusters are ordered by their smallest point index; the matrix is
 *   scanned row by row above the diagonal and the first smallest value wins.
 *   This reproduces slide 42 (MIN({3,6},{2,5}) = 0.15 is merged before the
 *   tied MIN({3,6},{4}) = 0.15). Values within 10⁻⁹ (relative) are ties.
 * - Dendrogram order: in each merge the cluster formed by the earlier merge
 *   goes left, a merged cluster goes left of a single point, and two single
 *   points go in index order. For slide 42 the leaves read 3 6 2 5 4 1.
 */
import type { Diagnostic } from '../diagnostics';
import { euclidean, meanOf, squaredDistance, type Vector } from './vector';

export type Linkage = 'min' | 'max' | 'average' | 'centroid' | 'ward';

export const LINKAGES: readonly Linkage[] = ['min', 'max', 'average', 'centroid', 'ward'];

export const LINKAGE_NAMES: Record<Linkage, string> = {
	min: 'MIN (single link)',
	max: 'MAX (complete link)',
	average: 'Group average',
	centroid: 'Distance between centroids',
	ward: 'Ward’s linkage'
};

export const isLinkage = (v: unknown): v is Linkage => (LINKAGES as readonly unknown[]).includes(v);

/** Centroid and Ward need coordinates; the others work from the proximity matrix. */
export const linkageUsesCoordinates = (l: Linkage): boolean => l === 'centroid' || l === 'ward';

export const MAX_HIER_POINTS = 30;
const TIE = 1e-9;

export interface HierInput {
	/** A proximity matrix (symmetric, zero diagonal), or null to use the points. */
	distances: readonly (readonly number[])[] | null;
	/** Coordinates, or null when only a matrix is given. */
	points: readonly Vector[] | null;
}

export interface HCluster {
	id: number;
	/** Point indices, ascending. */
	members: number[];
	left: number | null;
	right: number | null;
	/** Merge height (0 for a point). */
	height: number;
	/** The merge step that formed it (1-based; 0 for a point). */
	formed: number;
}

export interface Merge {
	/** 1-based. */
	step: number;
	left: number;
	right: number;
	/** Id of the new cluster. */
	cluster: number;
	height: number;
	/** Other pairs (cluster ids) at the same smallest proximity. */
	ties: [number, number][];
}

/** How a new matrix entry was computed. */
export interface EntryUpdate {
	/** The other cluster. */
	other: number;
	value: number;
	/**
	 * MIN, MAX: the merged clusters' old entries [d(A, X), d(B, X)]. Group
	 * average: every point-to-point distance between the merged cluster and X.
	 * Centroid, Ward: empty (computed from the coordinates).
	 */
	parts: number[];
}

export interface HierStep {
	kind: 'init' | 'merge' | 'update' | 'done';
	/** Index into `merges` (merge and update steps). */
	merge: number | null;
	/** Cluster ids in matrix order (by smallest point index). */
	active: number[];
	/** Proximities between the active clusters, in that order. */
	matrix: number[][];
	/** update: the merged cluster's new entries. */
	updates?: EntryUpdate[];
}

export interface HierResult {
	linkage: Linkage;
	n: number;
	/** Points first (ids 0 … n−1), then one cluster per merge (ids n, n+1, …). */
	clusters: HCluster[];
	merges: Merge[];
	steps: HierStep[];
	root: number;
	/** Leaf order of the dendrogram (point indices). */
	order: number[];
	/** The point-to-point proximity matrix the run started from. */
	base: number[][];
	diagnostics: Diagnostic[];
}

/** Euclidean distance matrix of the points. */
export function euclideanMatrix(points: readonly Vector[]): number[][] {
	return points.map((p) => points.map((q) => euclidean(p, q)));
}

/** Ward's increase in SSE when merging clusters with these sizes and centroids. */
export function wardIncrease(na: number, ca: Vector, nb: number, cb: Vector): number {
	return ((na * nb) / (na + nb)) * squaredDistance(ca, cb);
}

interface Context {
	linkage: Linkage;
	base: readonly (readonly number[])[];
	points: readonly Vector[] | null;
}

/** Proximity of two clusters given as point index lists, with how it was computed. */
export function clusterProximity(
	linkage: Linkage,
	a: readonly number[],
	b: readonly number[],
	base: readonly (readonly number[])[],
	points: readonly Vector[] | null = null
): number {
	return proximity({ linkage, base, points }, a, b);
}

/**
 * The proximities of every pair of points, one from each cluster, in the order
 * a₁b₁, a₁b₂, …, a₂b₁, … (each cluster's points as given): the values MIN
 * takes the smallest of, MAX the largest, and group average the mean of
 * (slides 35–37). |a|·|b| values.
 */
export function crossDistances(
	a: readonly number[],
	b: readonly number[],
	base: readonly (readonly number[])[]
): number[] {
	const out: number[] = [];
	for (const i of a) for (const j of b) out.push(base[i][j]);
	return out;
}

function proximity(ctx: Context, a: readonly number[], b: readonly number[]): number {
	switch (ctx.linkage) {
		case 'min': {
			let v = Infinity;
			for (const i of a) for (const j of b) v = Math.min(v, ctx.base[i][j]);
			return v;
		}
		case 'max': {
			let v = -Infinity;
			for (const i of a) for (const j of b) v = Math.max(v, ctx.base[i][j]);
			return v;
		}
		case 'average': {
			let s = 0;
			for (const i of a) for (const j of b) s += ctx.base[i][j];
			return s / (a.length * b.length);
		}
		case 'centroid':
			return euclidean(meanOf(ctx.points!, a), meanOf(ctx.points!, b));
		case 'ward':
			return wardIncrease(a.length, meanOf(ctx.points!, a), b.length, meanOf(ctx.points!, b));
	}
}

const sameValue = (x: number, y: number) =>
	Math.abs(x - y) <= TIE * Math.max(1, Math.abs(x), Math.abs(y));

/** Problems with the input for a linkage. */
export function hierDiagnostics(input: HierInput, linkage: Linkage): Diagnostic[] {
	const n = input.distances?.length ?? input.points?.length ?? 0;
	const out: Diagnostic[] = [];
	if (n === 0) out.push({ severity: 'error', message: 'There are no points.' });
	if (n > MAX_HIER_POINTS)
		out.push({ severity: 'error', message: `At most ${MAX_HIER_POINTS} points.` });
	if (linkageUsesCoordinates(linkage) && !input.points)
		out.push({
			severity: 'error',
			message: `${LINKAGE_NAMES[linkage]} needs the points’ coordinates; the text only has a proximity matrix.`
		});
	return out;
}

/** Runs agglomerative clustering (slide 34) with the given cluster proximity. */
export function agglomerate(input: HierInput, linkage: Linkage): HierResult {
	const diagnostics = hierDiagnostics(input, linkage);
	const n = input.distances?.length ?? input.points?.length ?? 0;
	const base: number[][] =
		linkageUsesCoordinates(linkage) || !input.distances
			? input.points
				? euclideanMatrix(input.points)
				: []
			: input.distances.map((r) => [...r]);
	if (diagnostics.some((d) => d.severity === 'error'))
		return {
			linkage,
			n: 0,
			clusters: [],
			merges: [],
			steps: [],
			root: -1,
			order: [],
			base,
			diagnostics
		};

	const ctx: Context = { linkage, base, points: input.points };
	const clusters: HCluster[] = Array.from({ length: n }, (_, i) => ({
		id: i,
		members: [i],
		left: null,
		right: null,
		height: 0,
		formed: 0
	}));
	let active = clusters.map((c) => c.id);
	// Proximities between active clusters, by id pair.
	const prox = new Map<string, number>();
	const key = (x: number, y: number) => (x < y ? `${x},${y}` : `${y},${x}`);
	for (let i = 0; i < n; i++)
		for (let j = i + 1; j < n; j++) prox.set(key(i, j), proximity(ctx, [i], [j]));
	const get = (x: number, y: number) => (x === y ? 0 : prox.get(key(x, y))!);
	const order = () => [...active].sort((x, y) => clusters[x].members[0] - clusters[y].members[0]);
	const matrixOf = (ids: number[]) => ids.map((x) => ids.map((y) => get(x, y)));

	const steps: HierStep[] = [];
	const merges: Merge[] = [];
	{
		const ids = order();
		steps.push({ kind: 'init', merge: null, active: ids, matrix: matrixOf(ids) });
	}

	while (active.length > 1) {
		const ids = order();
		let best: [number, number] | null = null;
		let bestV = Infinity;
		let ties: [number, number][] = [];
		for (let i = 0; i < ids.length; i++)
			for (let j = i + 1; j < ids.length; j++) {
				const v = get(ids[i], ids[j]);
				if (best === null || (v < bestV && !sameValue(v, bestV))) {
					best = [ids[i], ids[j]];
					bestV = v;
					ties = [];
				} else if (sameValue(v, bestV)) ties.push([ids[i], ids[j]]);
			}
		const [x, y] = best!;
		const rank = (c: HCluster) => (c.formed > 0 ? c.formed : Infinity);
		const cx = clusters[x];
		const cy = clusters[y];
		const xFirst = rank(cx) !== rank(cy) ? rank(cx) < rank(cy) : cx.members[0] < cy.members[0];
		const [left, right] = xFirst ? [x, y] : [y, x];
		const step = merges.length + 1;
		const id = clusters.length;
		const merged: HCluster = {
			id,
			members: [...cx.members, ...cy.members].sort((a, b) => a - b),
			left,
			right,
			height: bestV,
			formed: step
		};
		clusters.push(merged);
		merges.push({ step, left, right, cluster: id, height: bestV, ties });
		steps.push({ kind: 'merge', merge: merges.length - 1, active: ids, matrix: matrixOf(ids) });

		active = active.filter((c) => c !== x && c !== y);
		const updates: EntryUpdate[] = [];
		for (const other of active) {
			const value = proximity(ctx, merged.members, clusters[other].members);
			let parts: number[] = [];
			if (linkage === 'min' || linkage === 'max') parts = [get(left, other), get(right, other)];
			else if (linkage === 'average')
				for (const i of merged.members)
					for (const j of clusters[other].members) parts.push(base[i][j]);
			updates.push({ other, value, parts });
		}
		for (const u of updates) prox.set(key(id, u.other), u.value);
		active.push(id);
		const after = order();
		updates.sort((u, v) => after.indexOf(u.other) - after.indexOf(v.other));
		steps.push({
			kind: 'update',
			merge: merges.length - 1,
			active: after,
			matrix: matrixOf(after),
			updates
		});
	}
	const root = active[0];
	steps.push({ kind: 'done', merge: null, active: [root], matrix: [[0]] });

	return {
		linkage,
		n,
		clusters,
		merges,
		steps,
		root,
		order: leafOrder(clusters, root),
		base,
		diagnostics
	};
}

/** Leaves of the tree below `root`, left to right. */
export function leafOrder(clusters: readonly HCluster[], root: number): number[] {
	const out: number[] = [];
	const stack = [root];
	while (stack.length) {
		const c = clusters[stack.pop()!];
		if (c.left === null || c.right === null) out.push(c.members[0]);
		else stack.push(c.right, c.left);
	}
	return out;
}

/** The clusters after n − k merges (cutting the dendrogram into k clusters), by smallest member. */
export function cutClusters(result: HierResult, k: number): number[][] {
	const n = result.n;
	const kk = Math.max(1, Math.min(n, Math.round(k)));
	const active = new Set(Array.from({ length: n }, (_, i) => i));
	for (const m of result.merges.slice(0, n - kk)) {
		active.delete(m.left);
		active.delete(m.right);
		active.add(m.cluster);
	}
	return [...active].map((id) => result.clusters[id].members).sort((a, b) => a[0] - b[0]);
}

/** Cluster number (0-based, by smallest member) of each point after cutting into k clusters. */
export function cutAssignment(result: HierResult, k: number): number[] {
	const out = new Array<number>(result.n).fill(0);
	cutClusters(result, k).forEach((members, c) => {
		for (const i of members) out[i] = c;
	});
	return out;
}

/**
 * The heights between which a horizontal cut gives k clusters: (height of
 * merge n − k, height of merge n − k + 1). Null when k is out of range or the
 * heights are not increasing there (an inversion: no single height works).
 */
export function cutRange(result: HierResult, k: number): [number, number] | null {
	const n = result.n;
	if (k < 1 || k > n || n === 0) return null;
	const below = k === n ? 0 : result.merges[n - k - 1].height;
	const above = k === 1 ? Infinity : result.merges[n - k].height;
	if (k < n && result.merges.slice(0, n - k).some((m) => m.height > above)) return null;
	if (!(above > below)) return null;
	return [below, above];
}

/**
 * Names in cluster labels: when every name is one common prefix followed by
 * a distinct number (p1 … p6), just the numbers, as the slides write {3,6}.
 */
export function shortNames(names: readonly string[]): string[] {
	const parts = names.map((s) => /^(\D*)(\d+)$/.exec(s));
	if (parts.length === 0 || parts.some((p) => !p)) return [...names];
	const prefix = parts[0]![1];
	const nums = parts.map((p) => p![2]);
	if (parts.some((p) => p![1] !== prefix) || new Set(nums).size !== nums.length) return [...names];
	return nums;
}

/** "{3,6}"; long clusters are shortened to their first `max` names and "…". */
export function clusterLabel(
	members: readonly number[],
	short: readonly string[],
	max = Infinity
): string {
	const sorted = [...members].sort((a, b) => a - b);
	const shown =
		sorted.length > max
			? [...sorted.slice(0, max).map((i) => short[i]), '…']
			: sorted.map((i) => short[i]);
	return `{${shown.join(',')}}`;
}
