/**
 * The decoding tool's URL state: the toy-model run (prompt, number of
 * passes), the decoding settings shared by the run and the single
 * distribution, the distribution text, the slide 8 text, the loss
 * probability, the in-context prompt, and the current step. A link carrying
 * LinkStates['decoding'] is accepted; `preset` opens that preset and the
 * other fields override it.
 */
import { hasErrors } from '$lib/theory/diagnostics';
import {
	DECODING_METHODS,
	DISTRIBUTION_KINDS,
	MAX_GENERATED,
	MAX_SAMPLES,
	MAX_TEMPERATURE,
	MIN_TEMPERATURE,
	MAX_TOKENS,
	MAX_WORDS_CHARS,
	parseDistribution,
	toyPrompt,
	type DecodingMethod,
	type DistributionKind
} from '$lib/theory/llm';
import type { LinkStates } from '$lib/tools/links';

export type Shots = 'zero' | 'one' | 'few';
export const SHOTS: readonly Shots[] = ['zero', 'one', 'few'];

export const MAX_SEED = 99_999;
export const SAMPLE_SIZES = [10, 100, 1000] as const;
export const MIN_LOSS_P = 0.001;

/** Slide 33's next-token probabilities. */
export const SLIDE_33_TEXT = `mat 0.40
floor 0.25
sofa 0.15
roof 0.10
other 0.10`;

/** Slide 4's next-word probabilities ("The cat sat on the ___"). */
export const SLIDE_4_TEXT = `mat 0.40
floor 0.25
sofa 0.15
roof 0.10
bed 0.05
other 0.05`;

/** Slide 34's scores (the same for every temperature). */
export const SLIDE_34_TEXT = `mat 2
floor 1
sofa 0
roof -1`;

/** Slide 8's text. */
export const SLIDE_8_TEXT = 'The cat sat on the';

export interface DecodingScenario {
	/** Toy-model prompt id (TOY_PROMPTS). */
	prompt: string;
	/** Most model passes in the run. */
	maxTokens: number;
	method: DecodingMethod;
	temperature: number;
	k: number;
	p: number;
	seed: number;
	/** Distribution text (parseDistribution). */
	dist: string;
	kind: DistributionKind;
}

export interface DecodingToolState extends DecodingScenario {
	/** Draws for the sample counts. */
	samples: number;
	/** The text whose training pairs are listed (slide 8). */
	pairs: string;
	/** Probability given to the true next token (slide 30). */
	lossP: number;
	shots: Shots;
	step: number;
}

export type SavedDecodingState = LinkStates['decoding'] & Partial<DecodingToolState>;

export function defaultScenario(): DecodingScenario {
	return {
		prompt: 'cat',
		maxTokens: 3,
		method: 'greedy',
		temperature: 1,
		k: 2,
		p: 0.9,
		seed: 1,
		dist: SLIDE_33_TEXT,
		kind: 'probabilities'
	};
}

export function defaultDecodingState(): DecodingToolState {
	return {
		...defaultScenario(),
		samples: 100,
		pairs: SLIDE_8_TEXT,
		lossP: 0.4,
		shots: 'few',
		step: 0
	};
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const isIntIn = (v: unknown, min: number, max: number): v is number =>
	typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const isNumIn = (v: unknown, min: number, max: number): v is number =>
	typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

export const isMethod = (v: unknown): v is DecodingMethod =>
	(DECODING_METHODS as readonly unknown[]).includes(v);
export const isKind = (v: unknown): v is DistributionKind =>
	(DISTRIBUTION_KINDS as readonly unknown[]).includes(v);

/** Whether distribution text parses without errors as `kind`. */
export function isValidDistribution(text: string, kind: DistributionKind): boolean {
	return !hasErrors(parseDistribution(text, kind).diagnostics);
}

/**
 * Accepts saved state whose fields, when present, have the right type and
 * range; `preset` must name a preset (checked by the caller's `isPresetId`).
 */
export function isSavedDecodingState(
	value: unknown,
	isPresetId: (id: string) => boolean = () => true
): value is SavedDecodingState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && isPresetId(x)],
		['prompt', (x) => typeof x === 'string' && toyPrompt(x) !== undefined],
		['maxTokens', (x) => isIntIn(x, 1, MAX_GENERATED)],
		['method', isMethod],
		['temperature', (x) => isNumIn(x, MIN_TEMPERATURE, MAX_TEMPERATURE)],
		['k', (x) => isIntIn(x, 1, MAX_TOKENS)],
		['p', (x) => isNumIn(x, 0.01, 1)],
		['seed', (x) => isIntIn(x, 0, MAX_SEED)],
		['dist', (x) => typeof x === 'string' && x.length <= 2000],
		['kind', isKind],
		['samples', (x) => isIntIn(x, 1, MAX_SAMPLES)],
		['pairs', (x) => typeof x === 'string' && x.length <= MAX_WORDS_CHARS],
		['lossP', (x) => isNumIn(x, MIN_LOSS_P, 1)],
		['shots', (x) => (SHOTS as readonly unknown[]).includes(x)],
		['step', (x) => isIntIn(x, 0, Number.MAX_SAFE_INTEGER)]
	];
	if (!checks.every(([key, ok]) => value[key] === undefined || ok(value[key]))) return false;
	// The distribution must parse as its kind (the kind defaults to probabilities).
	if (typeof value.dist === 'string') {
		const kind = isKind(value.kind) ? value.kind : 'probabilities';
		if (!isValidDistribution(value.dist, kind)) return false;
	}
	return true;
}

/**
 * Saved state with defaults for missing fields. A `preset` supplies the
 * scenario first (via `presetValue`); explicit fields override it.
 */
export function completeDecodingState(
	saved: SavedDecodingState,
	presetValue: (id: string) => DecodingScenario | undefined = () => undefined
): DecodingToolState {
	const d = defaultDecodingState();
	const base = (saved.preset && presetValue(saved.preset)) || defaultScenario();
	const out: DecodingToolState = { ...d, ...base, step: saved.step ?? 0 };
	for (const key of Object.keys(d) as (keyof DecodingToolState)[]) {
		const v = saved[key];
		if (v !== undefined) (out as unknown as Record<string, unknown>)[key] = v;
	}
	// A distribution given without its kind is read as probabilities (as the validator does).
	if (saved.dist !== undefined && saved.kind === undefined) out.kind = 'probabilities';
	// A kind given without a distribution may not fit the preset's (or the default) text, e.g.
	// the slide 34 scores read as probabilities: the text then keeps its own kind.
	if (saved.dist === undefined && !isValidDistribution(out.dist, out.kind)) out.kind = base.kind;
	return out;
}

/** A number in [min, max] rounded to `dp` decimals (min for NaN). */
export function clampTo(v: number, min: number, max: number, dp = 2): number {
	if (!Number.isFinite(v)) return Number.isNaN(v) ? min : v > 0 ? max : min;
	return Math.min(max, Math.max(min, Number(v.toFixed(dp))));
}
