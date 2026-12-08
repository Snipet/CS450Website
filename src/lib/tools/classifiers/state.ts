/**
 * The classifiers tool's URL state: the open tab, the training data (points
 * text), the k-NN query, k, tie rule and regions, the two-class line, the
 * slide 21 scores, and the k-NN step. A link with only `{ preset }`
 * (LinkStates['classifiers']) opens that preset; fields given next to it
 * override the preset's.
 */
import { hasErrors } from '$lib/theory/diagnostics';
import { TIE_RULES, parsePoints, type TieRule } from '$lib/theory/learning';
import type { LinkStates } from '$lib/tools/links';
import {
	CLASSIFIER_PRESETS,
	TABS,
	presetById,
	type ClassifiersScenario,
	type ClassifiersTab
} from './presets';

export const MAX_K = 50;
/** Longest points text kept in a link. */
export const MAX_DATA_TEXT = 20_000;
/** Largest |value| of a query coordinate, weight, or bias. */
export const VALUE_LIMIT = 1_000_000;
/** Largest |value| in the W x + b grid. */
export const SCORE_LIMIT = 10_000;
export const SCORE_ROWS = 3;
export const SCORE_COLUMNS = 4;

export interface ClassifiersState extends ClassifiersScenario {
	/** The k-NN step; −1 for the last step. */
	step: number;
}

export type SavedClassifiersState = LinkStates['classifiers'] & Partial<ClassifiersState>;

export function defaultClassifiersState(): ClassifiersState {
	return { ...presetById('nearest-neighbor')!.value, step: -1 };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown, limit = VALUE_LIMIT): v is number =>
	typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= limit;
const isNums = (v: unknown, n: number, limit = VALUE_LIMIT): v is number[] =>
	Array.isArray(v) && v.length === n && v.every((x) => isNum(x, limit));

export const isTab = (v: unknown): v is ClassifiersTab => (TABS as readonly unknown[]).includes(v);
export const isTieRule = (v: unknown): v is TieRule =>
	(TIE_RULES as readonly unknown[]).includes(v);

/** Points text that parses without errors and is not too long. */
export function isValidData(v: unknown): v is string {
	return (
		typeof v === 'string' && v.length <= MAX_DATA_TEXT && !hasErrors(parsePoints(v).diagnostics)
	);
}

/** Accepts saved state whose fields, when present, have the right type and range. */
export function isSavedClassifiersState(value: unknown): value is SavedClassifiersState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && presetById(x) !== undefined],
		['tab', isTab],
		['data', isValidData],
		['query', (x) => isNums(x, 2)],
		['k', (x) => typeof x === 'number' && Number.isInteger(x) && x >= 1 && x <= MAX_K],
		['tie', isTieRule],
		['regions', (x) => typeof x === 'boolean'],
		['w', (x) => isNums(x, 2)],
		['b', (x) => isNum(x)],
		['positive', (x) => typeof x === 'string' && x.length <= 60],
		[
			'W',
			(x) =>
				Array.isArray(x) &&
				x.length === SCORE_ROWS &&
				x.every((row) => isNums(row, SCORE_COLUMNS, SCORE_LIMIT))
		],
		['x', (x) => isNums(x, SCORE_COLUMNS, SCORE_LIMIT)],
		['bias', (x) => isNums(x, SCORE_ROWS, SCORE_LIMIT)],
		['step', (x) => typeof x === 'number' && Number.isInteger(x) && x >= -1 && x <= 10_000]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

/** Saved state with the preset's values (if any) and defaults for missing fields. */
export function completeClassifiersState(saved: SavedClassifiersState): ClassifiersState {
	const base = (saved.preset && presetById(saved.preset)?.value) || defaultClassifiersState();
	return {
		tab: saved.tab ?? base.tab,
		data: saved.data ?? base.data,
		query: saved.query ? [saved.query[0], saved.query[1]] : [...base.query],
		k: saved.k ?? base.k,
		tie: saved.tie ?? base.tie,
		regions: saved.regions ?? base.regions,
		w: saved.w ? [saved.w[0], saved.w[1]] : [...base.w],
		b: saved.b ?? base.b,
		positive: saved.positive ?? base.positive,
		W: (saved.W ?? base.W).map((r) => [...r]),
		x: [...(saved.x ?? base.x)],
		bias: [...(saved.bias ?? base.bias)],
		step: saved.step ?? -1
	};
}

export { CLASSIFIER_PRESETS };
