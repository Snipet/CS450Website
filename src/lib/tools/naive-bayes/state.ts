/**
 * The naïve Bayes tool's URL state: where the parameters come from (training
 * documents or slide 26), the training text, the smoothing constant k, the
 * message and the step. A link with only `{ preset }`
 * (LinkStates['naive-bayes']) opens that preset; fields given next to it win.
 */
import { MAX_CORPUS_TEXT, MAX_K, MAX_TEST_TEXT } from '$lib/theory/probability';
import type { LinkStates } from '$lib/tools/links';
import { NAIVE_BAYES_PRESETS, presetById, type NaiveBayesScenario } from './presets';

export const SOURCES = ['trained', 'slide'] as const;

export interface NaiveBayesState extends NaiveBayesScenario {
	step: number;
}

export type SavedNaiveBayesState = LinkStates['naive-bayes'] & Partial<NaiveBayesState>;

/** Steps go up to the message's words plus two; a larger step means the decision (the default). */
export const MAX_STEP = MAX_TEST_TEXT;

export function defaultNaiveBayesState(): NaiveBayesState {
	return { ...NAIVE_BAYES_PRESETS[0].value, step: MAX_STEP };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * A smoothing constant from 0 to MAX_K. The field steps by 0.5 but keeps any
 * typed value (0.25), so every number in range is accepted and a reload
 * restores it.
 */
export const isK = (v: unknown): v is number =>
	typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= MAX_K;

export function isSavedNaiveBayesState(value: unknown): value is SavedNaiveBayesState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && presetById(x) !== undefined],
		['source', (x) => (SOURCES as readonly unknown[]).includes(x)],
		['corpus', (x) => typeof x === 'string' && x.length <= MAX_CORPUS_TEXT],
		['k', isK],
		['message', (x) => typeof x === 'string' && x.length <= MAX_TEST_TEXT],
		['step', (x) => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= MAX_STEP]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

export function completeNaiveBayesState(saved: SavedNaiveBayesState): NaiveBayesState {
	const base = (saved.preset && presetById(saved.preset)?.value) || defaultNaiveBayesState();
	return {
		source: saved.source ?? base.source,
		corpus: saved.corpus ?? base.corpus,
		k: saved.k ?? base.k,
		message: saved.message ?? base.message,
		step: saved.step ?? MAX_STEP
	};
}
