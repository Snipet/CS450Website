/**
 * The k-means tool's run and what it shows at each step: the points' clusters,
 * the centroids (in the data's original units when the features are scaled),
 * the k-means++ weights D(x)², the pseudocode line, and the cluster table.
 */
import {
	applyScales,
	distance,
	medoidOf,
	runKMeans,
	scaleFeatures,
	unscale,
	type KMeansResult,
	type KMeansSettings,
	type KMeansStep,
	type PointsText,
	type Scaled,
	type Vector
} from '$lib/theory/clustering';
import type { KMeansScenario } from './state';

export interface ToolRun {
	data: PointsText;
	/** The points k-means works on (scaled when a scaling is chosen). */
	scaled: Scaled;
	settings: KMeansSettings;
	/** Number of clusters. */
	k: number;
	result: KMeansResult;
}

/** Runs k-means on the parsed data with the scenario's settings. */
export function runTool(data: PointsText, s: KMeansScenario): ToolRun {
	const scaled = scaleFeatures(data.points, s.scaling);
	const manual = s.init === 'manual';
	const centroids = manual ? data.centroids.map((c) => applyScales(c, scaled.scales)) : undefined;
	const k = manual ? data.centroids.length : s.k;
	const settings: KMeansSettings = {
		k,
		init: s.init,
		centroids,
		seed: s.seed,
		metric: s.metric,
		stop: s.stop,
		empty: s.empty
	};
	return { data, scaled, settings, k, result: runKMeans(scaled.points, settings) };
}

/** Pseudocode lines of slide 17: 1 select, 3 assign, 4 recompute, 5 until. */
export type CodeLine = 1 | 3 | 4 | 5;

export interface ClusterRow {
	cluster: number;
	size: number;
	/** Centroid in original units. */
	centroid: Vector;
	sse: number;
	/** The medoid's point index, or -1 for an empty cluster. */
	medoid: number;
}

export interface StepView {
	kind: KMeansStep['kind'] | 'none';
	iteration: number | null;
	/** Centroids in original units; null before the first is chosen. */
	centroids: Vector[] | null;
	/** Update steps: the centroids before the update (original units). */
	previous: Vector[] | null;
	/** Cluster of each point; null before the first assignment. */
	assignment: number[] | null;
	/** Points that changed cluster in this assignment step (not in the first). */
	changed: boolean[] | null;
	/** k-means++: D(x)² used for this pick (null: uniform); chosen points; the point picked now. */
	weights: number[] | null;
	chosen: number[];
	pick: number | null;
	sse: number | null;
	line: CodeLine;
	done: boolean;
}

const toOriginal = (run: ToolRun, cs: readonly Vector[]) =>
	cs.map((c) => unscale(c, run.scaled.scales));

export function viewAt(run: ToolRun, index: number): StepView {
	const steps = run.result.steps;
	const s = steps[Math.max(0, Math.min(index, steps.length - 1))];
	const empty: StepView = {
		kind: 'none',
		iteration: null,
		centroids: null,
		previous: null,
		assignment: null,
		changed: null,
		weights: null,
		chosen: [],
		pick: null,
		sse: null,
		line: 1,
		done: false
	};
	if (!s) return empty;
	switch (s.kind) {
		case 'seed':
			return {
				...empty,
				kind: 'seed',
				centroids: toOriginal(run, s.centroids),
				weights: s.weights,
				chosen: s.chosen,
				pick: s.point
			};
		case 'init':
			return {
				...empty,
				kind: 'init',
				centroids: toOriginal(run, s.centroids),
				chosen: s.points ?? []
			};
		case 'assign':
			return {
				...empty,
				kind: 'assign',
				iteration: s.iteration,
				centroids: toOriginal(run, s.centroids),
				assignment: s.assignment,
				changed: s.previous ? s.assignment.map((a, i) => a !== s.previous![i]) : null,
				sse: s.sse,
				line: 3
			};
		case 'update':
			return {
				...empty,
				kind: 'update',
				iteration: s.iteration,
				centroids: toOriginal(run, s.centroids),
				previous: toOriginal(run, s.previous),
				assignment: s.assignment,
				sse: s.sse,
				line: 4
			};
		case 'stop':
			return {
				...empty,
				kind: 'stop',
				iteration: s.iteration,
				centroids: toOriginal(run, s.centroids),
				assignment: s.assignment,
				sse: s.sse,
				line: 5,
				done: true
			};
	}
}

/** One row per cluster at a step with an assignment (sizes, centroids, SSE, medoids). */
export function clusterRows(run: ToolRun, index: number): ClusterRow[] {
	const s = run.result.steps[Math.max(0, Math.min(index, run.result.steps.length - 1))];
	if (!s || (s.kind !== 'assign' && s.kind !== 'update' && s.kind !== 'stop')) return [];
	const centroids = toOriginal(run, s.centroids);
	const members: number[][] = Array.from({ length: centroids.length }, () => []);
	s.assignment.forEach((a, i) => members[a].push(i));
	return centroids.map((centroid, j) => ({
		cluster: j,
		size: s.sizes[j],
		centroid,
		sse: s.clusterSse[j],
		medoid: medoidOf(run.scaled.points, members[j], run.settings.metric)
	}));
}

/** The k-means step index of the last step of iteration t (its update step), for the iteration table. */
export function stepOfIteration(run: ToolRun, iteration: number): number {
	return run.result.steps.findIndex((s) => s.kind === 'update' && s.iteration === iteration);
}

/** The iteration a step belongs to (0 for seeding and initialization). */
export function iterationOf(step: KMeansStep | undefined): number {
	return step && 'iteration' in step ? step.iteration : 0;
}

/** Points with the largest k-means++ weights at a seed step: [point, D(x)², probability]. */
export function topWeights(
	weights: readonly number[],
	count = 5
): { point: number; weight: number; p: number }[] {
	const total = weights.reduce((a, b) => a + b, 0);
	if (!(total > 0)) return [];
	return weights
		.map((w, i) => ({ point: i, weight: w, p: w / total }))
		.sort((a, b) => b.weight - a.weight || a.point - b.point)
		.slice(0, count);
}

/**
 * Distances (in the space k-means works in) from a point to the centroids
 * shown at a step, and the closest one; null when the step has no centroids.
 */
export function centroidDistances(
	run: ToolRun,
	index: number,
	point: number
): { distances: number[]; closest: number } | null {
	const s = run.result.steps[Math.max(0, Math.min(index, run.result.steps.length - 1))];
	const p = run.scaled.points[point];
	if (!s || !p) return null;
	const metric = run.settings.metric ?? 'euclidean';
	const centroids = s.centroids;
	if (!centroids.length) return null;
	const distances = centroids.map((c) => distance(p, c, metric));
	let closest = 0;
	distances.forEach((d, j) => {
		if (d < distances[closest]) closest = j;
	});
	return { distances, closest };
}

const CENTROID_LINE = /^[ \t]*centroid[ \t]*:.*(?:\r?\n|$)/gim;

/**
 * The text with its centroid: lines replaced by these centroids (written
 * with `digits` decimals) before the first line that is not a comment.
 */
export function setCentroidLines(text: string, centroids: readonly Vector[], digits = 3): string {
	const rest = text.replace(CENTROID_LINE, '');
	const lines = rest.split('\n');
	let at = 0;
	while (at < lines.length && /^\s*(#|$|x-axis\s*:|y-axis\s*:)/i.test(lines[at])) at++;
	const fmt = (v: number) => {
		const s = v.toFixed(digits).replace(/\.?0+$/, '');
		return s === '-0' ? '0' : s;
	};
	const block = centroids.map((c) => `centroid: ${fmt(c[0])} ${fmt(c[1])}`);
	return [...lines.slice(0, at), ...block, ...lines.slice(at)].join('\n');
}

export interface RunRow {
	seed: number;
	iterations: number;
	sse: number;
	sizes: number[];
}

/** Final SSE of k-means from `count` seeds starting at `from` (random or k-means++ initialization). */
export function compareRuns(run: ToolRun, from: number, count = 10): RunRow[] {
	if (run.settings.init === 'manual' || run.result.diagnostics.length) return [];
	return Array.from({ length: count }, (_, i) => {
		const seed = from + i;
		const r = runKMeans(run.scaled.points, { ...run.settings, seed, record: false });
		return { seed, iterations: r.iterations, sse: r.sse, sizes: r.sizes };
	});
}

/** Index of the smallest SSE (first on ties within 10⁻⁹). */
export function bestRun(rows: readonly RunRow[]): number {
	let best = -1;
	rows.forEach((r, i) => {
		if (best < 0 || r.sse < rows[best].sse - 1e-9 * Math.max(1, r.sse)) best = i;
	});
	return best;
}
