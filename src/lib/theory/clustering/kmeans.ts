/**
 * Basic K-means (Clustering, slide 17) with a step trace:
 *
 * ```
 * 1: Select K points as the initial centroids.
 * 2: repeat
 * 3:    Form K clusters by assigning all points to the closest centroid.
 * 4:    Recompute the centroid of each cluster.
 * 5: until The centroids don't change
 * ```
 *
 * Conventions (the slides leave these open):
 * - A point equidistant from several centroids goes to the lowest-numbered one.
 * - The centroid of a cluster is the mean of its points (slide 14), with either
 *   distance measure (slide 23).
 * - SSE (slide 25) is Σ dist(cᵢ, x)² over every point x and its cluster's
 *   centroid cᵢ, with the selected distance measure.
 * - Stop rules: "until the centroids don't change" (slide 17), or "repeat until
 *   only 1% of the points change clusters" (slide 22): stop after the
 *   iteration whose assignment step moved at most 1% of the points to another
 *   cluster (every point counts as changed in the first iteration). Both rules
 *   are checked after the update step, so the final centroids are the means of
 *   the final clusters. Every run stops after `maxIterations` iterations.
 * - Empty clusters (slide 28): `keep` leaves the centroid where it is (basic
 *   k-means); `farthest` moves it to the point farthest from its closest
 *   centroid (centroids of the clusters that have points); `highest-sse` moves
 *   it to the point of the highest-SSE cluster that is farthest from that
 *   cluster's centroid. Ties go to the lowest point or cluster index.
 * - Random initialization (slide 20) picks k distinct data points uniformly
 *   at random; k-means++ (slide 27) picks the first uniformly at random and
 *   each next point with probability D(x)² / Σ D(y)², D(x) being the distance
 *   to the nearest centroid chosen so far. Both are seeded (mulberry32).
 */
import type { Diagnostic } from '../diagnostics';
import { seededRandom } from './random';
import { distance, meanOf, sameVector, squaredDistance, type Metric, type Vector } from './vector';

export type StopRule = 'unchanged' | 'one-percent';
export type EmptyClusterRule = 'keep' | 'farthest' | 'highest-sse';
export type InitMethod = 'manual' | 'random' | 'kmeans++';
export type StopReason = 'unchanged' | 'one-percent' | 'limit';

export const STOP_RULES: readonly StopRule[] = ['unchanged', 'one-percent'];
export const EMPTY_RULES: readonly EmptyClusterRule[] = ['keep', 'farthest', 'highest-sse'];
export const INIT_METHODS: readonly InitMethod[] = ['manual', 'random', 'kmeans++'];

export const isStopRule = (v: unknown): v is StopRule =>
	(STOP_RULES as readonly unknown[]).includes(v);
export const isEmptyClusterRule = (v: unknown): v is EmptyClusterRule =>
	(EMPTY_RULES as readonly unknown[]).includes(v);
export const isInitMethod = (v: unknown): v is InitMethod =>
	(INIT_METHODS as readonly unknown[]).includes(v);

export const MAX_K = 10;
export const MAX_ITERATIONS = 100;
/** The share of points of the slide 22 stop rule. */
export const ONE_PERCENT = 0.01;

export interface KMeansOptions {
	metric?: Metric;
	stop?: StopRule;
	empty?: EmptyClusterRule;
	maxIterations?: number;
	/** Keep the step trace (default true); false keeps only the history and final clusters. */
	record?: boolean;
}

export interface KMeansSettings extends KMeansOptions {
	k: number;
	init: InitMethod;
	/** Initial centroids for `init: 'manual'` (k is their number). */
	centroids?: readonly Vector[];
	seed?: number;
}

/** One k-means++ pick (slide 27). */
export interface SeedStep {
	kind: 'seed';
	/** 0-based: the pick-th centroid chosen. */
	pick: number;
	/** The point chosen. */
	point: number;
	/** The random number drawn, in [0, 1). */
	draw: number;
	/** D(x)² of every point before this pick; null for the first (uniform) pick. */
	weights: number[] | null;
	/** Σ D(x)² (0 for the first pick). */
	total: number;
	/** Probability the chosen point had. */
	probability: number;
	/** Points chosen so far, this one included. */
	chosen: number[];
	centroids: Vector[];
}

export interface InitStep {
	kind: 'init';
	method: 'manual' | 'random';
	/** Random initialization: the points chosen, in order. */
	points: number[] | null;
	centroids: Vector[];
}

export interface AssignStep {
	kind: 'assign';
	iteration: number;
	centroids: Vector[];
	assignment: number[];
	/** The previous assignment (null in the first iteration). */
	previous: number[] | null;
	/** Points whose cluster changed (all points in the first iteration). */
	changed: number;
	sizes: number[];
	sse: number;
	clusterSse: number[];
}

export interface EmptyFix {
	cluster: number;
	rule: EmptyClusterRule;
	/** The point that became the cluster's centroid; null when the centroid stayed. */
	point: number | null;
	/** highest-sse: the cluster the point came from and its SSE. */
	from?: number;
	fromSse?: number;
	/** farthest: the point's distance to its closest centroid. */
	distance?: number;
}

export interface UpdateStep {
	kind: 'update';
	iteration: number;
	previous: Vector[];
	centroids: Vector[];
	assignment: number[];
	/** How far each centroid moved. */
	moved: number[];
	sizes: number[];
	/** SSE of the clusters with the new centroids. */
	sse: number;
	clusterSse: number[];
	empty: EmptyFix[];
}

export interface StopStep {
	kind: 'stop';
	iteration: number;
	reason: StopReason;
	/** Points that changed cluster in the last assignment step. */
	changed: number;
	centroids: Vector[];
	assignment: number[];
	sizes: number[];
	sse: number;
	clusterSse: number[];
}

export type KMeansStep = SeedStep | InitStep | AssignStep | UpdateStep | StopStep;

export interface IterationRecord {
	iteration: number;
	/** SSE after the assignment step (old centroids). */
	sseAssign: number;
	/** SSE after the update step (new centroids). */
	sseUpdate: number;
	changed: number;
	/** Largest centroid move in the update step. */
	maxMove: number;
}

export interface KMeansResult {
	steps: KMeansStep[];
	initial: Vector[];
	centroids: Vector[];
	assignment: number[];
	sizes: number[];
	sse: number;
	clusterSse: number[];
	iterations: number;
	reason: StopReason;
	history: IterationRecord[];
	diagnostics: Diagnostic[];
}

/** The closest centroid to p; ties go to the lowest index. */
export function closestCentroid(p: Vector, centroids: readonly Vector[], metric: Metric): number {
	let best = 0;
	let bestD = Infinity;
	for (let j = 0; j < centroids.length; j++) {
		const d = distance(p, centroids[j], metric);
		if (d < bestD) {
			best = j;
			bestD = d;
		}
	}
	return best;
}

/** Each point's closest centroid (assignment step, line 3). */
export function assignPoints(
	points: readonly Vector[],
	centroids: readonly Vector[],
	metric: Metric = 'euclidean'
): number[] {
	return points.map((p) => closestCentroid(p, centroids, metric));
}

export function clusterSizes(assignment: readonly number[], k: number): number[] {
	const sizes = new Array<number>(k).fill(0);
	for (const a of assignment) sizes[a]++;
	return sizes;
}

/** Point indices of each cluster, ascending. */
export function clusterMembers(assignment: readonly number[], k: number): number[][] {
	const out: number[][] = Array.from({ length: k }, () => []);
	assignment.forEach((a, i) => out[a].push(i));
	return out;
}

/** SSE of each cluster: Σ dist(cᵢ, x)² over its points (slide 25). */
export function clusterSse(
	points: readonly Vector[],
	assignment: readonly number[],
	centroids: readonly Vector[],
	metric: Metric = 'euclidean'
): number[] {
	const out = new Array<number>(centroids.length).fill(0);
	points.forEach((p, i) => {
		out[assignment[i]] += squaredDistance(p, centroids[assignment[i]], metric);
	});
	return out;
}

/** Total SSE (slide 25). */
export function sse(
	points: readonly Vector[],
	assignment: readonly number[],
	centroids: readonly Vector[],
	metric: Metric = 'euclidean'
): number {
	return clusterSse(points, assignment, centroids, metric).reduce((a, b) => a + b, 0);
}

/** k distinct points chosen uniformly at random (slide 20), in pick order. */
export function randomPoints(n: number, k: number, seed: number): number[] {
	const rand = seededRandom(seed);
	const idx = Array.from({ length: n }, (_, i) => i);
	const out: number[] = [];
	for (let i = 0; i < Math.min(k, n); i++) {
		const j = i + Math.floor(rand() * (n - i));
		[idx[i], idx[j]] = [idx[j], idx[i]];
		out.push(idx[i]);
	}
	return out;
}

/** D(x)²: squared distance from each point to its nearest chosen centroid. */
export function seedWeights(
	points: readonly Vector[],
	chosen: readonly Vector[],
	metric: Metric = 'euclidean'
): number[] {
	return points.map((p) => {
		let best = Infinity;
		for (const c of chosen) best = Math.min(best, squaredDistance(p, c, metric));
		return best;
	});
}

/**
 * k-means++ seeding (slide 27) with one step per pick. When every remaining
 * point has D(x) = 0, the next pick is uniform among the points not yet chosen.
 */
export function kMeansPlusPlus(
	points: readonly Vector[],
	k: number,
	seed: number,
	metric: Metric = 'euclidean'
): SeedStep[] {
	const rand = seededRandom(seed);
	const n = points.length;
	const steps: SeedStep[] = [];
	const chosen: number[] = [];
	for (let pick = 0; pick < Math.min(k, n); pick++) {
		const draw = rand();
		let point: number;
		let weights: number[] | null = null;
		let total = 0;
		let probability: number;
		if (pick === 0) {
			point = Math.min(n - 1, Math.floor(draw * n));
			probability = 1 / n;
		} else {
			weights = seedWeights(
				points,
				chosen.map((i) => points[i]),
				metric
			);
			total = weights.reduce((a, b) => a + b, 0);
			if (total > 0) {
				const r = draw * total;
				let cum = 0;
				point = -1;
				let last = -1;
				for (let i = 0; i < n; i++) {
					if (weights[i] <= 0) continue;
					last = i;
					cum += weights[i];
					if (cum > r) {
						point = i;
						break;
					}
				}
				if (point < 0) point = last;
				probability = weights[point] / total;
			} else {
				const free = points.map((_, i) => i).filter((i) => !chosen.includes(i));
				point = free[Math.min(free.length - 1, Math.floor(draw * free.length))];
				probability = 1 / free.length;
			}
		}
		chosen.push(point);
		steps.push({
			kind: 'seed',
			pick,
			point,
			draw,
			weights,
			total,
			probability,
			chosen: [...chosen],
			centroids: chosen.map((i) => [...points[i]])
		});
	}
	return steps;
}

function recompute(
	points: readonly Vector[],
	assignment: readonly number[],
	previous: readonly Vector[],
	metric: Metric,
	rule: EmptyClusterRule
): { centroids: Vector[]; fixes: EmptyFix[] } {
	const k = previous.length;
	const members = clusterMembers(assignment, k);
	const next: (Vector | null)[] = members.map((m) => (m.length ? meanOf(points, m) : null));
	const fixes: EmptyFix[] = [];
	const used = new Set<number>();
	for (let j = 0; j < k; j++) {
		if (members[j].length) continue;
		if (rule === 'farthest') {
			const current = next.filter((c): c is Vector => c !== null);
			let best = -1;
			let bestD = 0;
			points.forEach((p, i) => {
				if (used.has(i)) return;
				let d = Infinity;
				for (const c of current) d = Math.min(d, distance(p, c, metric));
				if (d > bestD) {
					best = i;
					bestD = d;
				}
			});
			if (best >= 0 && current.length) {
				used.add(best);
				next[j] = [...points[best]];
				fixes.push({ cluster: j, rule, point: best, distance: bestD });
				continue;
			}
		} else if (rule === 'highest-sse') {
			let from = -1;
			let fromSse = 0;
			for (let c = 0; c < k; c++) {
				const centroid = next[c];
				if (!members[c].length || !centroid) continue;
				let s = 0;
				for (const i of members[c]) {
					if (used.has(i)) continue;
					s += squaredDistance(points[i], centroid, metric);
				}
				if (s > fromSse) {
					from = c;
					fromSse = s;
				}
			}
			if (from >= 0) {
				const centroid = next[from]!;
				let best = -1;
				let bestD = -1;
				for (const i of members[from]) {
					if (used.has(i)) continue;
					const d = distance(points[i], centroid, metric);
					if (d > bestD) {
						best = i;
						bestD = d;
					}
				}
				used.add(best);
				next[j] = [...points[best]];
				fixes.push({ cluster: j, rule, point: best, from, fromSse });
				continue;
			}
		}
		next[j] = [...previous[j]];
		fixes.push({ cluster: j, rule, point: null });
	}
	return { centroids: next as Vector[], fixes };
}

/** Runs k-means from the given initial centroids (lines 2–5 of slide 17). */
export function kMeans(
	points: readonly Vector[],
	initial: readonly Vector[],
	options: KMeansOptions = {}
): KMeansResult {
	const metric = options.metric ?? 'euclidean';
	const stop = options.stop ?? 'unchanged';
	const rule = options.empty ?? 'keep';
	const maxIterations = Math.max(1, Math.min(options.maxIterations ?? MAX_ITERATIONS, 10_000));
	const record = options.record ?? true;
	const n = points.length;
	const k = initial.length;
	const steps: KMeansStep[] = [];
	const history: IterationRecord[] = [];
	let centroids: Vector[] = initial.map((c) => [...c]);
	let previous: number[] | null = null;
	let assignment: number[] = [];
	let reason: StopReason = 'limit';
	let iteration = 0;
	let changed = n;

	while (iteration < maxIterations) {
		iteration++;
		assignment = assignPoints(points, centroids, metric);
		changed = previous ? assignment.filter((a, i) => a !== previous![i]).length : n;
		const sizes = clusterSizes(assignment, k);
		const before = clusterSse(points, assignment, centroids, metric);
		const sseAssign = before.reduce((a, b) => a + b, 0);
		if (record)
			steps.push({
				kind: 'assign',
				iteration,
				centroids,
				assignment,
				previous,
				changed,
				sizes,
				sse: sseAssign,
				clusterSse: before
			});
		const { centroids: next, fixes } = recompute(points, assignment, centroids, metric, rule);
		const moved = next.map((c, j) => distance(centroids[j], c, metric));
		const after = clusterSse(points, assignment, next, metric);
		const sseUpdate = after.reduce((a, b) => a + b, 0);
		if (record)
			steps.push({
				kind: 'update',
				iteration,
				previous: centroids,
				centroids: next,
				assignment,
				moved,
				sizes,
				sse: sseUpdate,
				clusterSse: after,
				empty: fixes
			});
		history.push({
			iteration,
			sseAssign,
			sseUpdate,
			changed,
			maxMove: Math.max(0, ...moved)
		});
		const same = next.every((c, j) => sameVector(c, centroids[j]));
		centroids = next;
		previous = assignment;
		if (stop === 'one-percent' && changed <= ONE_PERCENT * n) {
			reason = 'one-percent';
			break;
		}
		if (same) {
			reason = 'unchanged';
			break;
		}
	}

	const sizes = clusterSizes(assignment, k);
	const final = clusterSse(points, assignment, centroids, metric);
	const total = final.reduce((a, b) => a + b, 0);
	if (record)
		steps.push({
			kind: 'stop',
			iteration,
			reason,
			changed,
			centroids,
			assignment,
			sizes,
			sse: total,
			clusterSse: final
		});
	return {
		steps,
		initial: initial.map((c) => [...c]),
		centroids,
		assignment,
		sizes,
		sse: total,
		clusterSse: final,
		iterations: iteration,
		reason,
		history,
		diagnostics: []
	};
}

function emptyResult(diagnostics: Diagnostic[]): KMeansResult {
	return {
		steps: [],
		initial: [],
		centroids: [],
		assignment: [],
		sizes: [],
		sse: 0,
		clusterSse: [],
		iterations: 0,
		reason: 'limit',
		history: [],
		diagnostics
	};
}

/** Problems with the settings for these points (k out of range, missing centroids). */
export function settingsDiagnostics(
	points: readonly Vector[],
	settings: Pick<KMeansSettings, 'k' | 'init' | 'centroids'>
): Diagnostic[] {
	const n = points.length;
	const out: Diagnostic[] = [];
	if (n === 0) out.push({ severity: 'error', message: 'There are no points.' });
	if (settings.init === 'manual') {
		const k = settings.centroids?.length ?? 0;
		if (k === 0)
			out.push({
				severity: 'error',
				message: 'Manual initialization needs centroid: lines in the points text.'
			});
		else if (k > MAX_K) out.push({ severity: 'error', message: `At most ${MAX_K} centroids.` });
		return out;
	}
	const k = settings.k;
	if (!Number.isInteger(k) || k < 1 || k > MAX_K)
		out.push({ severity: 'error', message: `k must be a whole number from 1 to ${MAX_K}.` });
	else if (n > 0 && k > n)
		out.push({
			severity: 'error',
			message: `k = ${k} is more than the ${n} point${n === 1 ? '' : 's'}; choose k ≤ ${n}.`
		});
	return out;
}

/**
 * The whole run: initial centroids by the chosen method (manual, random,
 * k-means++), then k-means. Seed and init steps come first in the trace.
 */
export function runKMeans(points: readonly Vector[], settings: KMeansSettings): KMeansResult {
	const diagnostics = settingsDiagnostics(points, settings);
	if (diagnostics.some((d) => d.severity === 'error')) return emptyResult(diagnostics);
	const metric = settings.metric ?? 'euclidean';
	const seed = settings.seed ?? 1;
	let initSteps: KMeansStep[];
	let initial: Vector[];
	if (settings.init === 'manual') {
		initial = settings.centroids!.map((c) => [...c]);
		initSteps = [{ kind: 'init', method: 'manual', points: null, centroids: initial }];
	} else if (settings.init === 'random') {
		const chosen = randomPoints(points.length, settings.k, seed);
		initial = chosen.map((i) => [...points[i]]);
		initSteps = [{ kind: 'init', method: 'random', points: chosen, centroids: initial }];
	} else {
		const picks = kMeansPlusPlus(points, settings.k, seed, metric);
		initial = picks[picks.length - 1].centroids;
		initSteps = picks;
	}
	const result = kMeans(points, initial, settings);
	return {
		...result,
		steps: settings.record === false ? [] : [...initSteps, ...result.steps],
		diagnostics
	};
}
