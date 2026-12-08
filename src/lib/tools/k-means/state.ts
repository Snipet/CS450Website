/**
 * The k-means tool's URL state: the points text (or the preset whose text it
 * is), the run settings, the step, the point inspected in the silhouette
 * panel, and the SSE values shown under “Choosing k”. A link with only
 * `{ preset }` (LinkStates['k-means']) opens that preset; fields given next
 * to it override the preset's.
 */
import { hasErrors } from '$lib/theory/diagnostics';
import {
	MAX_K,
	MAX_POINTS,
	MAX_SEED,
	MAX_TEXT,
	isEmptyClusterRule,
	isInitMethod,
	isMetric,
	isScaling,
	isStopRule,
	parsePointsText,
	type EmptyClusterRule,
	type InitMethod,
	type Metric,
	type Scaling,
	type StopRule
} from '$lib/theory/clustering';
import type { LinkStates } from '$lib/tools/links';
import { KMEANS_PRESETS, presetById } from './presets';

export type ChartSource = 'data' | 'slide';
export const CHART_SOURCES: readonly ChartSource[] = ['data', 'slide'];

export interface KMeansScenario {
	/** Points text (src/lib/theory/clustering/text.ts) with optional centroid: lines. */
	points: string;
	/** Number of clusters for random and k-means++ initialization. */
	k: number;
	init: InitMethod;
	seed: number;
	metric: Metric;
	stop: StopRule;
	empty: EmptyClusterRule;
	scaling: Scaling;
	/** The point inspected in the silhouette panel, or null. */
	point: number | null;
	/** “Choosing k”: this data's SSE curve or the slide 50 values. */
	chart: ChartSource;
}

export interface KMeansToolState extends KMeansScenario {
	step: number;
}

export type SavedKMeansState = LinkStates['k-means'] & Partial<KMeansToolState>;

export const PARSE_OPTIONS = { centroids: true } as const;

export function defaultKMeansState(): KMeansToolState {
	return { ...KMEANS_PRESETS[0].value, step: 0 };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);

const isIntIn = (v: unknown, min: number, max: number): v is number =>
	typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

/** Points text that parses without errors. */
export function isValidPointsText(v: unknown): v is string {
	return (
		typeof v === 'string' &&
		v.length <= MAX_TEXT &&
		!hasErrors(parsePointsText(v, PARSE_OPTIONS).diagnostics)
	);
}

/** Accepts saved state whose fields, when present, have the right type and range. */
export function isSavedKMeansState(value: unknown): value is SavedKMeansState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && presetById(x) !== undefined],
		['points', isValidPointsText],
		['k', (x) => isIntIn(x, 1, MAX_K)],
		['init', isInitMethod],
		['seed', (x) => isIntIn(x, 0, MAX_SEED)],
		['metric', isMetric],
		['stop', isStopRule],
		['empty', isEmptyClusterRule],
		['scaling', isScaling],
		['point', (x) => x === null || isIntIn(x, 0, MAX_POINTS - 1)],
		['chart', (x) => (CHART_SOURCES as readonly unknown[]).includes(x)],
		['step', (x) => isIntIn(x, 0, 100_000)]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

/** Saved state with the preset's values (if any) and defaults for missing fields. */
export function completeKMeansState(saved: SavedKMeansState): KMeansToolState {
	const base = (saved.preset && presetById(saved.preset)?.value) || defaultKMeansState();
	return {
		points: saved.points ?? base.points,
		k: saved.k ?? base.k,
		init: saved.init ?? base.init,
		seed: saved.seed ?? base.seed,
		metric: saved.metric ?? base.metric,
		stop: saved.stop ?? base.stop,
		empty: saved.empty ?? base.empty,
		scaling: saved.scaling ?? base.scaling,
		point: saved.point === undefined ? (saved.preset ? base.point : null) : saved.point,
		chart: saved.chart ?? base.chart,
		step: saved.step ?? 0
	};
}

/** A whole number in [min, max] (min for NaN). */
export function wholeIn(v: number, min: number, max: number): number {
	if (!Number.isFinite(v)) return Number.isNaN(v) ? min : v > 0 ? max : min;
	return Math.min(max, Math.max(min, Math.round(v)));
}
