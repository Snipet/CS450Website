/**
 * The Bayes' rule tool's URL state: the hypothesis and evidence names, the
 * three probabilities as typed, the natural-frequency population (null:
 * automatic), the view and the derivation step. A link with only
 * `{ preset }` (LinkStates['bayes-rule']) opens that preset; fields given
 * next to it override the preset's.
 */
import { MAX_POPULATION } from '$lib/theory/probability';
import type { LinkStates } from '$lib/tools/links';
import { BAYES_PRESETS, presetById, type BayesScenario } from './presets';

/** The derivation opens on its last line (every line shown). */
export const LAST_STEP = 4;

export type TreeView = 'probabilities' | 'counts';
export const TREE_VIEWS: readonly TreeView[] = ['probabilities', 'counts'];

export interface BayesRuleState extends BayesScenario {
	view: TreeView;
	step: number;
}

export type SavedBayesRuleState = LinkStates['bayes-rule'] & Partial<BayesRuleState>;

/** Longest typed probability and name. */
export const MAX_NUMBER_TEXT = 24;
export const MAX_NAME_TEXT = 20;

/** Names: letters, digits, spaces and = _ - . ' (no parentheses or bars, which would confuse P(h | e)). */
const NAME = /^[\p{L}\p{N} _='’.-]+$/u;

export const isEventName = (v: unknown): v is string =>
	typeof v === 'string' && v.trim().length > 0 && v.length <= MAX_NAME_TEXT && NAME.test(v);

export function defaultBayesRuleState(): BayesRuleState {
	return { ...BAYES_PRESETS[0].value, view: 'probabilities', step: LAST_STEP };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);

const isNumberText = (v: unknown) => typeof v === 'string' && v.length <= MAX_NUMBER_TEXT;

/** Accepts saved state whose fields, when present, have the right type and size. */
export function isSavedBayesRuleState(value: unknown): value is SavedBayesRuleState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && presetById(x) !== undefined],
		['h', isEventName],
		['e', isEventName],
		['prior', isNumberText],
		['likelihood', isNumberText],
		['falseAlarm', isNumberText],
		[
			'population',
			(x) =>
				x === null ||
				(typeof x === 'number' && Number.isInteger(x) && x >= 1 && x <= MAX_POPULATION)
		],
		['view', (x) => (TREE_VIEWS as readonly unknown[]).includes(x)],
		['step', (x) => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= 100]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

/** Saved state with the preset's values (if any) and defaults for missing fields. */
export function completeBayesRuleState(saved: SavedBayesRuleState): BayesRuleState {
	const base = (saved.preset && presetById(saved.preset)?.value) || defaultBayesRuleState();
	return {
		h: saved.h ?? base.h,
		e: saved.e ?? base.e,
		prior: saved.prior ?? base.prior,
		likelihood: saved.likelihood ?? base.likelihood,
		falseAlarm: saved.falseAlarm ?? base.falseAlarm,
		population: saved.population === undefined ? base.population : saved.population,
		view: saved.view ?? 'probabilities',
		step: saved.step ?? LAST_STEP
	};
}
