/**
 * The random forest tool's URL state: the view, the data table text, how the
 * forest is grown (trees, m or top k, bootstrap, seed, measure, algorithm),
 * the record the forest votes on, the generated data of the curves and of
 * the comparison with a single tree, and the step of the build trace. A link
 * carrying only LinkStates['random-forest'] is accepted: `{ preset }` opens
 * that preset, and `view`, `data`, `trees`, `m`, `bootstrap`, `seed` override
 * it (or the defaults).
 */
import { hasErrors } from '$lib/theory/diagnostics';
import {
	type BoundaryRule,
	MAX_GENERATED,
	MAX_TEXT,
	TENNIS_DATA,
	parseDataset
} from '$lib/theory/trees';
import type { LinkStates } from '$lib/tools/links';

export type View = 'build' | 'vote' | 'curves' | 'compare';
export const VIEWS: readonly View[] = ['build', 'vote', 'curves', 'compare'];

/** m: ⌊√d⌋, ⌊log₂ d + 1⌋, all d (bagged trees), or a number. */
export type SubsetChoice = 'sqrt' | 'log2' | 'all' | 'custom';
export const SUBSET_CHOICES: readonly SubsetChoice[] = ['sqrt', 'log2', 'all', 'custom'];

/** Random feature subsets at each split (Forest-RI), or one of the top k splits (slide 15). */
export type Randomize = 'features' | 'top-k';

export const MAX_BUILD_TREES = 30;
export const MAX_M = 16;
export const MAX_TOP_K = 5;
export const MAX_SEED = 99_999;
export const MIN_POINTS = 20;
export const MAX_CURVE_POINTS = 300;
export const MAX_COMPARE_POINTS = 200;
export const MAX_CURVE_TREES = 100;
export const MAX_COMPARE_TREES = 50;
export const MAX_NOISE = 0.3;
export const MAX_EXTRA = 6;

export interface CurveSettings {
	source: BoundaryRule;
	/** Training points (the test set has as many). */
	n: number;
	/** Fraction of labels flipped. */
	noise: number;
	/** Features of pure noise next to X1 and X2. */
	extra: number;
	seed: number;
	/** Trees of the largest forest. */
	trees: number;
}

export interface CompareSettings {
	source: BoundaryRule;
	n: number;
	noise: number;
	seed: number;
	trees: number;
	/** Features per split: 1 or 2 (all: bagged trees). */
	m: 1 | 2;
}

export interface RandomForestState {
	view: View;
	/** Data table text (formatDataset). */
	data: string;
	trees: number;
	randomize: Randomize;
	subset: SubsetChoice;
	/** m when `subset` is 'custom'. */
	m: number;
	topK: number;
	bootstrap: boolean;
	seed: number;
	measure: 'entropy' | 'gini';
	algorithm: 'id3' | 'hunt';
	/** The record the forest votes on: one value text per attribute. */
	record: string[];
	curves: CurveSettings;
	compare: CompareSettings;
	steps: { build: number };
}

export type RandomForestScenario = Omit<RandomForestState, 'steps'>;

export type SavedRandomForestState = LinkStates['random-forest'] &
	Partial<
		Omit<RandomForestState, keyof LinkStates['random-forest'] | 'steps' | 'curves' | 'compare'>
	> & {
		curves?: Partial<CurveSettings>;
		compare?: Partial<CompareSettings>;
		steps?: Partial<RandomForestState['steps']>;
	};

export function defaultCurves(): CurveSettings {
	return { source: 'box', n: 150, noise: 0.1, extra: 2, seed: 1, trees: 60 };
}

export function defaultCompare(): CompareSettings {
	return { source: 'box', n: 120, noise: 0.1, seed: 1, trees: 25, m: 1 };
}

export function defaultRandomForestState(): RandomForestState {
	return {
		view: 'build',
		data: TENNIS_DATA,
		trees: 5,
		randomize: 'features',
		subset: 'sqrt',
		m: 2,
		topK: 2,
		bootstrap: true,
		seed: 1,
		measure: 'entropy',
		algorithm: 'id3',
		record: ['Sunny', 'Cool', 'High', 'Strong'],
		curves: defaultCurves(),
		compare: defaultCompare(),
		steps: { build: 0 }
	};
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const isIntIn = (v: unknown, min: number, max: number): v is number =>
	typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const isNumIn = (v: unknown, min: number, max: number): v is number =>
	typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const oneOf =
	<T>(list: readonly T[]) =>
	(v: unknown): v is T =>
		(list as readonly unknown[]).includes(v);
const RULES = ['box', 'linear'] as const;

/** Whether data text parses without errors. */
export function isValidDataText(text: unknown): text is string {
	return (
		typeof text === 'string' &&
		text.length <= MAX_TEXT &&
		!hasErrors(parseDataset(text).diagnostics)
	);
}

function fields(v: unknown, checks: [string, (x: unknown) => boolean][]): boolean {
	return isObject(v) && checks.every(([key, ok]) => v[key] === undefined || ok(v[key]));
}

export const isCurveSettings = (v: unknown): v is Partial<CurveSettings> =>
	fields(v, [
		['source', oneOf(RULES)],
		['n', (x) => isIntIn(x, MIN_POINTS, Math.min(MAX_CURVE_POINTS, MAX_GENERATED))],
		['noise', (x) => isNumIn(x, 0, MAX_NOISE)],
		['extra', (x) => isIntIn(x, 0, MAX_EXTRA)],
		['seed', (x) => isIntIn(x, 0, MAX_SEED)],
		['trees', (x) => isIntIn(x, 1, MAX_CURVE_TREES)]
	]);

export const isCompareSettings = (v: unknown): v is Partial<CompareSettings> =>
	fields(v, [
		['source', oneOf(RULES)],
		['n', (x) => isIntIn(x, MIN_POINTS, MAX_COMPARE_POINTS)],
		['noise', (x) => isNumIn(x, 0, MAX_NOISE)],
		['seed', (x) => isIntIn(x, 0, MAX_SEED)],
		['trees', (x) => isIntIn(x, 1, MAX_COMPARE_TREES)],
		['m', oneOf([1, 2] as const)]
	]);

/** Accepts saved state whose fields, when present, have the right type and range. */
export function isSavedRandomForestState(value: unknown): value is SavedRandomForestState {
	return fields(value, [
		['preset', (x) => typeof x === 'string' && x.length <= 80],
		['view', oneOf(VIEWS)],
		['data', isValidDataText],
		['trees', (x) => isIntIn(x, 1, MAX_BUILD_TREES)],
		['randomize', oneOf(['features', 'top-k'] as const)],
		['subset', oneOf(SUBSET_CHOICES)],
		['m', (x) => isIntIn(x, 1, MAX_M)],
		['topK', (x) => isIntIn(x, 2, MAX_TOP_K)],
		['bootstrap', (x) => typeof x === 'boolean'],
		['seed', (x) => isIntIn(x, 0, MAX_SEED)],
		['measure', oneOf(['entropy', 'gini'] as const)],
		['algorithm', oneOf(['id3', 'hunt'] as const)],
		[
			'record',
			(x) =>
				Array.isArray(x) &&
				x.length <= 20 &&
				x.every((s) => typeof s === 'string' && s.length <= 60)
		],
		['curves', isCurveSettings],
		['compare', isCompareSettings],
		[
			'steps',
			(x) => isObject(x) && (x.build === undefined || isIntIn(x.build, 0, Number.MAX_SAFE_INTEGER))
		]
	]);
}

/**
 * Saved state with defaults for missing fields. `base` is where a link's
 * `preset` starts (the page passes the preset's scenario), else the default.
 * A link's `m` sets a custom subset size.
 */
export function completeRandomForestState(
	saved: SavedRandomForestState,
	base: RandomForestScenario = defaultRandomForestState()
): RandomForestState {
	const pick = <K extends keyof RandomForestScenario>(k: K): RandomForestScenario[K] =>
		(saved as Partial<RandomForestScenario>)[k] === undefined
			? base[k]
			: ((saved as Partial<RandomForestScenario>)[k] as RandomForestScenario[K]);
	return {
		view: pick('view'),
		data: pick('data'),
		trees: pick('trees'),
		randomize:
			saved.m !== undefined && saved.randomize === undefined ? 'features' : pick('randomize'),
		subset: saved.m !== undefined && saved.subset === undefined ? 'custom' : pick('subset'),
		m: pick('m'),
		topK: pick('topK'),
		bootstrap: pick('bootstrap'),
		seed: pick('seed'),
		measure: pick('measure'),
		algorithm: pick('algorithm'),
		record: [...pick('record')],
		curves: { ...base.curves, ...(saved.curves ?? {}) },
		compare: { ...base.compare, ...(saved.compare ?? {}) },
		steps: { build: saved.steps?.build ?? 0 }
	};
}

/** A whole number in [min, max] (min for NaN). */
export function wholeIn(v: number, min: number, max: number): number {
	if (!Number.isFinite(v)) return Number.isNaN(v) ? min : v > 0 ? max : min;
	return Math.min(max, Math.max(min, Math.round(v)));
}

/** A number in [min, max] (min for NaN). */
export function numberIn(v: number, min: number, max: number): number {
	if (Number.isNaN(v)) return min;
	return Math.min(max, Math.max(min, v));
}
