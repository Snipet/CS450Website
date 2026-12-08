/**
 * What the hierarchical clustering tool shows: the input read from the points
 * text, the proximity matrix at a step with its highlighted cells, the lines
 * that define a merge's proximity on the plot (slides 35–38), and the number
 * of decimals for matrix values.
 */
import {
	agglomerate,
	clusterLabel,
	linkageUsesCoordinates,
	meanOf,
	shortNames,
	type HierInput,
	type HierResult,
	type Linkage,
	type PointsText,
	type Vector
} from '$lib/theory/clustering';

export interface HierRun {
	data: PointsText;
	input: HierInput;
	/** Display names (p1 …, or 1 … for unnamed points) and the short names used in {3,6}. */
	names: string[];
	short: string[];
	result: HierResult;
	/** Where the proximities come from. */
	source: 'matrix' | 'points' | 'coordinates';
}

export function hierInput(data: PointsText): HierInput {
	return {
		distances: data.matrix,
		points: data.points.length ? data.points : null
	};
}

export function runHier(data: PointsText, linkage: Linkage): HierRun {
	const input = hierInput(data);
	const names = data.names.map((n, i) => n ?? String(i + 1));
	const source = linkageUsesCoordinates(linkage)
		? 'coordinates'
		: input.distances
			? 'matrix'
			: 'points';
	return {
		data,
		input,
		names,
		short: shortNames(names),
		result: agglomerate(input, linkage),
		source
	};
}

/** "{3,6}" for a cluster id. */
export function labelOf(run: HierRun, id: number, max = 8): string {
	return clusterLabel(run.result.clusters[id].members, run.short, max);
}

/** Matrix header: a point's name for a single point, {3,6} for a merged cluster. */
export function headerOf(run: HierRun, id: number): string {
	const c = run.result.clusters[id];
	return c.members.length === 1 ? run.names[c.members[0]] : labelOf(run, id, 6);
}

/** Decimals the values need to be written exactly (0.15 → 2, 0.185 → 3), at most 6. */
export function exactDigits(values: readonly number[]): number {
	const finite = values.filter((v) => Number.isFinite(v));
	let exact = 0;
	while (
		exact < 6 &&
		finite.some((v) => Math.abs(v * 10 ** exact - Math.round(v * 10 ** exact)) > 1e-6 * 10 ** exact)
	)
		exact++;
	return exact;
}

/**
 * Decimals for matrix values: as many as the values need to be exact (0.15
 * stays 0.15), but at most three significant digits of the smallest positive
 * value (0.1020 → 3, 0.00520 → 5), between 0 and 6.
 */
export function matrixDigits(values: readonly number[]): number {
	const pos = values.filter((v) => v > 0 && Number.isFinite(v));
	if (!pos.length) return 2;
	const sig = Math.max(0, Math.min(6, Math.ceil(-Math.log10(Math.min(...pos)) - 1e-9) + 2));
	return Math.min(sig, exactDigits(pos));
}

/** Decimals for one step: its matrix, its new entries and its merge height. */
export function stepDigits(run: HierRun, index: number): number {
	const s = run.result.steps[index];
	if (!s) return 2;
	const values = [
		...s.matrix.flat(),
		...(s.updates ?? []).flatMap((u) => [u.value, ...u.parts]),
		...(s.merge !== null ? [run.result.merges[s.merge].height] : [])
	];
	return matrixDigits(values);
}

/** Cells to highlight in the matrix at a step (positions in step.active). */
export interface MatrixMarks {
	/** The pair merged at a merge step. */
	pair: [number, number] | null;
	/** Pairs tied with it. */
	ties: [number, number][];
	/** The new cluster's row and column at an update step. */
	fresh: number | null;
}

export function matrixMarks(run: HierRun, index: number): MatrixMarks {
	const s = run.result.steps[index];
	const none: MatrixMarks = { pair: null, ties: [], fresh: null };
	if (!s || s.merge === null) return none;
	const m = run.result.merges[s.merge];
	if (s.kind === 'merge') {
		const pos = (id: number) => s.active.indexOf(id);
		const pair = [pos(m.left), pos(m.right)].sort((a, b) => a - b) as [number, number];
		const ties = m.ties.map(([a, b]) => [pos(a), pos(b)].sort((x, y) => x - y) as [number, number]);
		return { pair, ties, fresh: null };
	}
	if (s.kind === 'update') return { ...none, fresh: s.active.indexOf(m.cluster) };
	return none;
}

/** A segment between two points (data coordinates). */
export type Segment = [Vector, Vector];

/**
 * The lines that show a merge's proximity (slides 35–38): MIN the closest
 * pair, MAX the farthest pair, group average every pair, centroid and Ward
 * the two centroids. Uses the run's base matrix for MIN and MAX.
 */
export function mergeSegments(
	run: HierRun,
	merge: number
): { lines: Segment[]; centroids: Vector[] } {
	const pts = run.input.points;
	const m = run.result.merges[merge];
	if (!pts || !m) return { lines: [], centroids: [] };
	const a = run.result.clusters[m.left].members;
	const b = run.result.clusters[m.right].members;
	const base = run.result.base;
	switch (run.result.linkage) {
		case 'min':
		case 'max': {
			let best: [number, number] = [a[0], b[0]];
			let bestV = base[a[0]][b[0]];
			for (const i of a)
				for (const j of b) {
					const v = base[i][j];
					if (run.result.linkage === 'min' ? v < bestV : v > bestV) {
						best = [i, j];
						bestV = v;
					}
				}
			return { lines: [[pts[best[0]], pts[best[1]]]], centroids: [] };
		}
		case 'average':
			return { lines: a.flatMap((i) => b.map((j) => [pts[i], pts[j]] as Segment)), centroids: [] };
		default: {
			const ca = meanOf(pts, a);
			const cb = meanOf(pts, b);
			return { lines: [[ca, cb]], centroids: [ca, cb] };
		}
	}
}

/** Depth of each cluster in the tree (points 0; a merge is 1 + its deeper child). */
export function clusterDepths(result: HierResult): number[] {
	const depth = new Array<number>(result.clusters.length).fill(0);
	for (const m of result.merges) depth[m.cluster] = 1 + Math.max(depth[m.left], depth[m.right]);
	return depth;
}
