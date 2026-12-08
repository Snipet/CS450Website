/**
 * The ensemble methods tool's URL state: the view, the majority-vote inputs
 * (n, ε), the 1-D data text, how bagging and AdaBoost draw their samples,
 * the class-label example, the n of the bootstrap probability, and the step
 * of each traced view. A link carrying only LinkStates['ensembles'] is
 * accepted: `{ preset }` opens that preset, and `view`, `n`, `eps`, `data`
 * override it (or the defaults).
 */
import { hasErrors } from '$lib/theory/diagnostics';
import {
	ENSEMBLE_DATA,
	ERROR_CONVENTIONS,
	MAX_BASE_CLASSIFIERS,
	MAX_ROUNDS,
	MAX_TEXT_1D,
	type ErrorConvention,
	parseData1D
} from '$lib/theory/trees';
import type { LinkStates } from '$lib/tools/links';

export type View = 'why' | 'construct' | 'bagging' | 'boosting' | 'compare';
export const VIEWS: readonly View[] = ['why', 'construct', 'bagging', 'boosting', 'compare'];

/** Samples D_i: the slide's (for the slide's data) or drawn at random with a seed. */
export type SampleSource = 'slide' | 'random';
export const SAMPLE_SOURCES: readonly SampleSource[] = ['slide', 'random'];

export const MAX_SEED = 99_999;
export const MAX_DRAWS = 10_000;
export const MAX_LABEL_CLASSES = 8;
export const MAX_CODERS = 12;
export const MAX_CLASS_NAME = 12;

/** The class-label example (slide 14): classes, and per base classifier A₁ and its prediction. */
export interface LabelExample {
	classes: string[];
	coders: { ones: string[]; prediction: 0 | 1 }[];
}

export interface EnsemblesState {
	view: View;
	/** Number of base classifiers (odd) and their error rate ε. */
	n: number;
	eps: number;
	/** The 1-D data text (x and y rows). */
	data: string;
	bagSource: SampleSource;
	bagRounds: number;
	bagSeed: number;
	boostSource: SampleSource;
	boostRounds: number;
	boostSeed: number;
	convention: ErrorConvention;
	labels: LabelExample;
	/** n of the bootstrap probability (1 − 1/n)ⁿ. */
	draws: number;
	steps: { bagging: number; boosting: number };
}

/** A configuration without the steps (what a preset sets). */
export type EnsemblesScenario = Omit<EnsemblesState, 'steps'>;

export type SavedEnsemblesState = LinkStates['ensembles'] &
	Partial<Omit<EnsemblesState, keyof LinkStates['ensembles'] | 'steps'>> & {
		steps?: Partial<EnsemblesState['steps']>;
	};

/** The class-label example: four classes, three base classifiers (A₁ = {c, d}, {b, d}, {b, c}). */
export function defaultLabels(): LabelExample {
	return {
		classes: ['a', 'b', 'c', 'd'],
		coders: [
			{ ones: ['c', 'd'], prediction: 1 },
			{ ones: ['b', 'd'], prediction: 1 },
			{ ones: ['b', 'c'], prediction: 0 }
		]
	};
}

export function defaultEnsemblesState(): EnsemblesState {
	return {
		view: 'why',
		n: 25,
		eps: 0.35,
		data: ENSEMBLE_DATA,
		bagSource: 'slide',
		bagRounds: 10,
		bagSeed: 1,
		boostSource: 'slide',
		boostRounds: 3,
		boostSeed: 1,
		convention: 'deck',
		labels: defaultLabels(),
		draws: 10,
		steps: { bagging: 0, boosting: 0 }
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

/** An odd number of base classifiers, 1 … MAX_BASE_CLASSIFIERS. */
export const isOddCount = (v: unknown): v is number =>
	isIntIn(v, 1, MAX_BASE_CLASSIFIERS) && v % 2 === 1;

/** Whether 1-D data text parses without errors. */
export function isValidData(text: unknown): text is string {
	return (
		typeof text === 'string' &&
		text.length <= MAX_TEXT_1D &&
		!hasErrors(parseData1D(text).diagnostics)
	);
}

/** A class name: 1–12 letters, digits, or _ . */
export const isClassName = (v: unknown): v is string =>
	typeof v === 'string' && /^[\p{L}\p{N}_]{1,12}$/u.test(v);

export function isLabelExample(v: unknown): v is LabelExample {
	if (!isObject(v) || !Array.isArray(v.classes) || !Array.isArray(v.coders)) return false;
	const classes = v.classes;
	if (
		classes.length < 2 ||
		classes.length > MAX_LABEL_CLASSES ||
		!classes.every(isClassName) ||
		new Set(classes).size !== classes.length
	)
		return false;
	return (
		v.coders.length <= MAX_CODERS &&
		v.coders.every(
			(c) =>
				isObject(c) &&
				(c.prediction === 0 || c.prediction === 1) &&
				Array.isArray(c.ones) &&
				c.ones.every((x) => classes.includes(x))
		)
	);
}

/** Accepts saved state whose fields, when present, have the right type and range. */
export function isSavedEnsemblesState(value: unknown): value is SavedEnsemblesState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && x.length <= 80],
		['view', oneOf(VIEWS)],
		['n', isOddCount],
		['eps', (x) => isNumIn(x, 0, 1)],
		['data', isValidData],
		['bagSource', oneOf(SAMPLE_SOURCES)],
		['bagRounds', (x) => isIntIn(x, 1, MAX_ROUNDS)],
		['bagSeed', (x) => isIntIn(x, 0, MAX_SEED)],
		['boostSource', oneOf(SAMPLE_SOURCES)],
		['boostRounds', (x) => isIntIn(x, 1, MAX_ROUNDS)],
		['boostSeed', (x) => isIntIn(x, 0, MAX_SEED)],
		['convention', oneOf(ERROR_CONVENTIONS)],
		['labels', isLabelExample],
		['draws', (x) => isIntIn(x, 1, MAX_DRAWS)],
		[
			'steps',
			(x) =>
				isObject(x) &&
				['bagging', 'boosting'].every(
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
export function completeEnsemblesState(
	saved: SavedEnsemblesState,
	base: EnsemblesScenario = defaultEnsemblesState()
): EnsemblesState {
	const d = defaultEnsemblesState();
	const pick = <K extends keyof EnsemblesScenario>(k: K): EnsemblesScenario[K] =>
		(saved as Partial<EnsemblesScenario>)[k] === undefined
			? base[k]
			: ((saved as Partial<EnsemblesScenario>)[k] as EnsemblesScenario[K]);
	const labels = pick('labels');
	return {
		view: pick('view'),
		n: pick('n'),
		eps: pick('eps'),
		data: pick('data'),
		bagSource: pick('bagSource'),
		bagRounds: pick('bagRounds'),
		bagSeed: pick('bagSeed'),
		boostSource: pick('boostSource'),
		boostRounds: pick('boostRounds'),
		boostSeed: pick('boostSeed'),
		convention: pick('convention'),
		labels: {
			classes: [...labels.classes],
			coders: labels.coders.map((c) => ({ ones: [...c.ones], prediction: c.prediction }))
		},
		draws: pick('draws'),
		steps: { ...d.steps, ...(saved.steps ?? {}) }
	};
}

/** A whole number in [min, max] (min for NaN). */
export function wholeIn(v: number, min: number, max: number): number {
	if (!Number.isFinite(v)) return Number.isNaN(v) ? min : v > 0 ? max : min;
	return Math.min(max, Math.max(min, Math.round(v)));
}

/** The nearest odd number in [1, max]. */
export function oddIn(v: number, max = MAX_BASE_CLASSIFIERS): number {
	const w = wholeIn(v, 1, max);
	return w % 2 === 1 ? w : Math.min(max % 2 === 1 ? max : max - 1, w + 1);
}
