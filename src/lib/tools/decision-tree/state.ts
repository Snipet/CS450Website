/**
 * The decision tree tool's URL state: the view, the data table text, the
 * learning settings and hand-picked splits, the tree text, the record to
 * classify, the regions and impurity inputs, and the step of each traced
 * view. A link carrying only LinkStates['decision-tree'] is accepted:
 * `{ preset }` opens that preset, and `data`, `tree`, `view`, `measure`,
 * `algorithm` override it (or the defaults).
 */
import { hasErrors } from '$lib/theory/diagnostics';
import {
	IMPURITY_MEASURES,
	MAX_SAMPLE,
	MAX_TEXT,
	TENNIS_DATA,
	TENNIS_TREE,
	parseDataset,
	type Criterion,
	type ImpurityMeasure,
	type NominalSplit,
	type ThresholdMode,
	type TreeAlgorithm
} from '$lib/theory/trees';
import type { LinkStates } from '$lib/tools/links';

export type View = 'build' | 'classify' | 'prune' | 'regions' | 'impurity';
export const VIEWS: readonly View[] = ['build', 'classify', 'prune', 'regions', 'impurity'];

/** Where the tree of the Classify, Prune and Regions views comes from. */
export type TreeSource = 'learned' | 'text';
/** The points of the Regions view: the data table, or generated from slide 93 or 94. */
export type RegionSource = 'data' | 'linear' | 'box';

export const ALGORITHMS: readonly TreeAlgorithm[] = ['id3', 'hunt'];
export const CRITERIA: readonly Criterion[] = ['gain', 'gain-ratio'];
export const NOMINAL_SPLITS: readonly NominalSplit[] = ['multiway', 'binary'];
export const THRESHOLD_MODES: readonly ThresholdMode[] = ['all', 'class-change'];

/** Limits of the number fields. */
export const MAX_DEPTH_LIMIT = 12;
export const MAX_MIN_EXAMPLES = 100;
export const MAX_MIN_GAIN = 4;
export const MAX_CHOICES = 60;
export const MAX_SEED = 99_999;
export const MAX_NOISE = 0.4;
export const MIN_POINTS = 10;
export const MAX_CLASS_COUNT = 9_999;
export const MIN_CLASSES = 2;
export const MAX_CLASSES_IMPURITY = 6;
export const MAX_UNIFORM = 64;

export interface RegionSettings {
	source: RegionSource;
	/** Generated points per set (training and test). */
	n: number;
	seed: number;
	/** Fraction of generated labels flipped. */
	noise: number;
	/** Attribute names on the axes (data source). */
	x: string;
	y: string;
	/** Depth limit of the regions tree (null: none). */
	depth: number | null;
	/** Show the least-squares line. */
	line: boolean;
}

export interface DecisionTreeState {
	view: View;
	/** Data table text. */
	data: string;
	algorithm: TreeAlgorithm;
	measure: ImpurityMeasure;
	criterion: Criterion;
	nominal: NominalSplit;
	thresholds: ThresholdMode;
	/** Pre-pruning (null: no depth limit). */
	maxDepth: number | null;
	minSplit: number;
	minLeaf: number;
	minGain: number;
	/** Hand-picked splits: node path key → split key (see build.ts). */
	choices: Record<string, string>;
	/** Decimals in gain tables (3 as most slides print, or 4). */
	decimals: 3 | 4;
	/** Attributes whose details are open in the gain table. */
	open: string[];
	source: TreeSource;
	/** Tree text (formatTreeText). */
	tree: string;
	/** The record to classify: one value text per attribute. */
	record: string[];
	regions: RegionSettings;
	/** Class counts for the impurity calculator. */
	counts: number[];
	/** Number of equally likely outcomes (slide 29: 52 cards, 4 suits). */
	uniform: number;
	/** Current step of the Build, Classify and Prune views. */
	steps: { build: number; classify: number; prune: number };
}

/** A configuration without the steps (what a preset sets). */
export type DecisionTreeScenario = Omit<DecisionTreeState, 'steps'>;

export type SavedDecisionTreeState = LinkStates['decision-tree'] &
	Partial<Omit<DecisionTreeState, keyof LinkStates['decision-tree'] | 'steps' | 'regions'>> & {
		steps?: Partial<DecisionTreeState['steps']>;
		regions?: Partial<RegionSettings>;
	};

export function defaultRegions(): RegionSettings {
	return { source: 'box', n: 120, seed: 1, noise: 0, x: 'X1', y: 'X2', depth: null, line: true };
}

export function defaultDecisionTreeState(): DecisionTreeState {
	return {
		view: 'build',
		data: TENNIS_DATA,
		algorithm: 'id3',
		measure: 'entropy',
		criterion: 'gain',
		nominal: 'multiway',
		thresholds: 'all',
		maxDepth: null,
		minSplit: 2,
		minLeaf: 1,
		minGain: 0,
		choices: {},
		decimals: 3,
		open: [],
		source: 'learned',
		tree: TENNIS_TREE,
		record: ['Sunny', 'Hot', 'High', 'Weak'],
		regions: defaultRegions(),
		counts: [9, 5],
		uniform: 4,
		steps: { build: 0, classify: 0, prune: 0 }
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
const isShortString = (v: unknown, max = 200): v is string =>
	typeof v === 'string' && v.length <= max;

/** Whether data text parses without errors. */
export function isValidDataText(text: unknown): text is string {
	return (
		typeof text === 'string' &&
		text.length <= MAX_TEXT &&
		!hasErrors(parseDataset(text).diagnostics)
	);
}

function isRegions(v: unknown): v is Partial<RegionSettings> {
	if (!isObject(v)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['source', oneOf(['data', 'linear', 'box'] as const)],
		['n', (x) => isIntIn(x, MIN_POINTS, MAX_SAMPLE)],
		['seed', (x) => isIntIn(x, 0, MAX_SEED)],
		['noise', (x) => isNumIn(x, 0, MAX_NOISE)],
		['x', (x) => isShortString(x)],
		['y', (x) => isShortString(x)],
		['depth', (x) => x === null || isIntIn(x, 0, MAX_DEPTH_LIMIT)],
		['line', (x) => typeof x === 'boolean']
	];
	return checks.every(([key, ok]) => v[key] === undefined || ok(v[key]));
}

function isChoices(v: unknown): v is Record<string, string> {
	if (!isObject(v)) return false;
	const entries = Object.entries(v);
	return (
		entries.length <= MAX_CHOICES &&
		entries.every(([k, x]) => k.length <= 2000 && isShortString(x, 400))
	);
}

/**
 * Accepts saved state whose fields, when present, have the right type and
 * range. The data text must parse; the tree text is checked by the page
 * (against the data) and may be invalid, as typed.
 */
export function isSavedDecisionTreeState(value: unknown): value is SavedDecisionTreeState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => isShortString(x, 80)],
		['view', oneOf(VIEWS)],
		['data', isValidDataText],
		['algorithm', oneOf(ALGORITHMS)],
		['measure', oneOf(IMPURITY_MEASURES)],
		['criterion', oneOf(CRITERIA)],
		['nominal', oneOf(NOMINAL_SPLITS)],
		['thresholds', oneOf(THRESHOLD_MODES)],
		['maxDepth', (x) => x === null || isIntIn(x, 0, MAX_DEPTH_LIMIT)],
		['minSplit', (x) => isIntIn(x, 2, MAX_MIN_EXAMPLES)],
		['minLeaf', (x) => isIntIn(x, 1, MAX_MIN_EXAMPLES)],
		['minGain', (x) => isNumIn(x, 0, MAX_MIN_GAIN)],
		['choices', isChoices],
		['decimals', oneOf([3, 4] as const)],
		['open', (x) => Array.isArray(x) && x.length <= 20 && x.every((s) => isShortString(s))],
		['source', oneOf(['learned', 'text'] as const)],
		['tree', (x) => isShortString(x, 20_000)],
		['record', (x) => Array.isArray(x) && x.length <= 20 && x.every((s) => isShortString(s, 60))],
		['regions', isRegions],
		[
			'counts',
			(x) =>
				Array.isArray(x) &&
				x.length >= MIN_CLASSES &&
				x.length <= MAX_CLASSES_IMPURITY &&
				x.every((c) => isIntIn(c, 0, MAX_CLASS_COUNT))
		],
		['uniform', (x) => isIntIn(x, 1, MAX_UNIFORM)],
		[
			'steps',
			(x) =>
				isObject(x) &&
				['build', 'classify', 'prune'].every(
					(k) => x[k] === undefined || isIntIn(x[k], 0, Number.MAX_SAFE_INTEGER)
				)
		]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

/**
 * Saved state with defaults for missing fields. `base` is where a link's
 * `preset` starts (the page passes the preset's scenario), else the default.
 */
export function completeDecisionTreeState(
	saved: SavedDecisionTreeState,
	base: DecisionTreeScenario = defaultDecisionTreeState()
): DecisionTreeState {
	const d = defaultDecisionTreeState();
	const pick = <K extends keyof DecisionTreeScenario>(k: K): DecisionTreeScenario[K] =>
		(saved as Partial<DecisionTreeScenario>)[k] === undefined
			? base[k]
			: ((saved as Partial<DecisionTreeScenario>)[k] as DecisionTreeScenario[K]);
	return {
		view: pick('view'),
		data: pick('data'),
		algorithm: pick('algorithm'),
		measure: pick('measure'),
		criterion: pick('criterion'),
		nominal: pick('nominal'),
		thresholds: pick('thresholds'),
		maxDepth: pick('maxDepth'),
		minSplit: pick('minSplit'),
		minLeaf: pick('minLeaf'),
		minGain: pick('minGain'),
		choices: { ...pick('choices') },
		decimals: pick('decimals'),
		open: [...pick('open')],
		// A link that carries a tree shows it.
		source: saved.tree !== undefined && saved.source === undefined ? 'text' : pick('source'),
		tree: pick('tree'),
		record: [...pick('record')],
		regions: { ...base.regions, ...(saved.regions ?? {}) },
		counts: [...pick('counts')],
		uniform: pick('uniform'),
		steps: { ...d.steps, ...(saved.steps ?? {}) }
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
