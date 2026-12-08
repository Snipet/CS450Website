/**
 * The evaluation tool's URL state: the open tab, the data and model settings,
 * the split percentages, cross-validation and grid-search settings, the test
 * records (records text) or typed counts, and the step of each trace. A link
 * with only `{ preset }` (LinkStates['evaluation']) opens that preset; fields
 * given next to it override the preset's.
 */
import { hasErrors } from '$lib/theory/diagnostics';
import { MAX_FOLDS, MIN_FOLDS, parseRecords } from '$lib/theory/learning';
import type { LinkStates } from '$lib/tools/links';
import {
	EVALUATION_TABS,
	baseEvaluationScenario,
	presetById,
	type EvaluationScenario
} from './presets';
import { DATA_SOURCES, MODEL_KINDS } from './run';

export const MIN_N = 20;
export const MAX_N = 400;
export const MAX_NOISE = 0.4;
export const MAX_SEED = 9999;
export const MAX_DEPTH = 20;
export const MAX_LEAF = 50;
export const MAX_NEIGHBORS = 50;
export const MAX_CANDIDATES = 8;
/** min_samples_leaf values: fewer, so a grid stays at most 8 × 4 combinations (× 10 folds). */
export const MAX_LEAF_CANDIDATES = 4;
export const MAX_RECORDS_TEXT = 20_000;
export const MAX_COUNT = 100_000;
/** Folds allowed here (the engine allows up to MAX_FOLDS). */
export const FOLD_LIMIT = Math.min(10, MAX_FOLDS);

export interface EvaluationState extends EvaluationScenario {
	/** Steps of the cycle, cross-validation, grid search, and tally; −1 for the last step. */
	cycleStep: number;
	cvStep: number;
	gridStep: number;
	matrixStep: number;
}

export type SavedEvaluationState = LinkStates['evaluation'] & Partial<EvaluationState>;

export function defaultEvaluationState(): EvaluationState {
	return { ...baseEvaluationScenario(), cycleStep: -1, cvStep: -1, gridStep: -1, matrixStep: -1 };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown, min: number, max: number): v is number =>
	typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const isIn = (list: readonly unknown[]) => (v: unknown) => list.includes(v);

/** A candidate list: 1 to MAX_CANDIDATES whole numbers in [min, max]. */
export const isCandidates = (
	v: unknown,
	min: number,
	max: number,
	count = MAX_CANDIDATES
): v is number[] =>
	Array.isArray(v) && v.length >= 1 && v.length <= count && v.every((x) => isInt(x, min, max));

/** Split percentages: three whole numbers 0–100 summing to 100, with some training data. */
export const isSplit = (v: unknown): v is [number, number, number] =>
	Array.isArray(v) &&
	v.length === 3 &&
	v.every((x) => isInt(x, 0, 100)) &&
	v[0] + v[1] + v[2] === 100 &&
	v[0] >= 10;

/** A square matrix of counts, 2 to 6 classes. */
export const isCounts = (v: unknown): v is number[][] =>
	Array.isArray(v) &&
	v.length >= 2 &&
	v.length <= 6 &&
	v.every(
		(row) =>
			Array.isArray(row) && row.length === v.length && row.every((x) => isInt(x, 0, MAX_COUNT))
	);

/** Records text that parses without errors and is not too long. */
export const isValidRecords = (v: unknown): v is string =>
	typeof v === 'string' && v.length <= MAX_RECORDS_TEXT && !hasErrors(parseRecords(v).diagnostics);

const isStep = (v: unknown) => isInt(v, -1, 10_000);

/** Accepts saved state whose fields, when present, have the right type and range. */
export function isSavedEvaluationState(value: unknown): value is SavedEvaluationState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && presetById(x) !== undefined],
		['tab', isIn(EVALUATION_TABS)],
		['data', isIn(DATA_SOURCES)],
		['n', (x) => isInt(x, MIN_N, MAX_N)],
		['noise', (x) => typeof x === 'number' && x >= 0 && x <= MAX_NOISE],
		['seed', (x) => isInt(x, 0, MAX_SEED)],
		['model', isIn(MODEL_KINDS)],
		['split', isSplit],
		['folds', (x) => isInt(x, MIN_FOLDS, FOLD_LIMIT)],
		['shuffle', (x) => typeof x === 'boolean'],
		['depth', (x) => isInt(x, 0, MAX_DEPTH)],
		['leaf', (x) => isInt(x, 1, MAX_LEAF)],
		['neighbors', (x) => isInt(x, 1, MAX_NEIGHBORS)],
		['depths', (x) => isCandidates(x, 0, MAX_DEPTH)],
		['leaves', (x) => isCandidates(x, 1, MAX_LEAF, MAX_LEAF_CANDIDATES)],
		['ks', (x) => isCandidates(x, 1, MAX_NEIGHBORS)],
		['gridSource', isIn(['computed', 'slide'])],
		['records', isValidRecords],
		['matrixMode', isIn(['records', 'counts'])],
		['counts', isCounts],
		['cycleStep', isStep],
		['cvStep', isStep],
		['gridStep', isStep],
		['matrixStep', isStep]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

/** Saved state with the preset's values (if any) and defaults for missing fields. */
export function completeEvaluationState(saved: SavedEvaluationState): EvaluationState {
	const base = (saved.preset && presetById(saved.preset)?.value) || baseEvaluationScenario();
	const pick = <K extends keyof EvaluationScenario>(key: K): EvaluationScenario[K] =>
		(saved[key] as EvaluationScenario[K] | undefined) ?? base[key];
	return {
		tab: pick('tab'),
		data: pick('data'),
		n: pick('n'),
		noise: pick('noise'),
		seed: pick('seed'),
		model: pick('model'),
		split: [...pick('split')] as [number, number, number],
		folds: pick('folds'),
		shuffle: pick('shuffle'),
		depth: pick('depth'),
		leaf: pick('leaf'),
		neighbors: pick('neighbors'),
		depths: [...pick('depths')],
		leaves: [...pick('leaves')],
		ks: [...pick('ks')],
		gridSource: pick('gridSource'),
		records: pick('records'),
		matrixMode: pick('matrixMode'),
		counts: pick('counts').map((r) => [...r]),
		cycleStep: saved.cycleStep ?? -1,
		cvStep: saved.cvStep ?? -1,
		gridStep: saved.gridStep ?? -1,
		matrixStep: saved.matrixStep ?? -1
	};
}

/**
 * Candidate values typed as "2, 4, 8": whole numbers in [min, max], at most
 * `count` of them, duplicates dropped, in the order typed. An error message
 * when the text does not give such a list.
 */
export function parseCandidates(
	text: string,
	min: number,
	max: number,
	count = MAX_CANDIDATES
): { values: number[] | null; error: string | null } {
	const parts = text
		.split(/[\s,;]+/)
		.map((t) => t.trim())
		.filter(Boolean);
	if (!parts.length) return { values: null, error: 'Type at least one value.' };
	const values: number[] = [];
	for (const p of parts) {
		if (!/^\d+$/.test(p)) return { values: null, error: `“${p}” is not a whole number.` };
		const v = Number(p);
		if (v < min || v > max) return { values: null, error: `Values from ${min} to ${max}.` };
		if (!values.includes(v)) values.push(v);
	}
	if (values.length > count) return { values: null, error: `At most ${count} values.` };
	return { values, error: null };
}
