/**
 * The overfitting tool's URL state: the open tab, the complexity sweep's
 * settings and the level shown, the bias-variance settings and step, and the
 * mammal records and step. A link with only `{ preset }`
 * (LinkStates['overfitting']) opens that preset; fields given next to it
 * override the preset's.
 */
import { BOUNDARY_SHAPES, MODEL_FAMILIES } from '$lib/theory/learning';
import type { LinkStates } from '$lib/tools/links';
import {
	OVERFITTING_TABS,
	baseOverfittingScenario,
	presetById,
	type OverfittingScenario
} from './presets';

export const MIN_TRAIN = 10;
export const MAX_TRAIN = 300;
export const MIN_HELD = 50;
export const MAX_HELD = 500;
export const MAX_NOISE = 1;
/** Largest label-flip share offered for classification. */
export const MAX_FLIP = 0.4;
export const MAX_SEED = 9999;
export const MIN_BV_N = 6;
export const MAX_BV_N = 100;
export const MAX_BV_ADDED = 200;
export const MAX_BV_NOISE = 0.3;

export interface OverfittingState extends OverfittingScenario {
	/** Complexity level shown; −1 for the level validation picks. */
	level: number;
	/** Bias-variance step (0–2); −1 for the last. */
	bvStep: number;
	/** Mammal record shown (from 0); −1 for the last. */
	mStep: number;
}

export type SavedOverfittingState = LinkStates['overfitting'] & Partial<OverfittingState>;

export function defaultOverfittingState(): OverfittingState {
	return { ...baseOverfittingScenario(), level: -1, bvStep: -1, mStep: 0 };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown, min: number, max: number) =>
	typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const isNum = (v: unknown, min: number, max: number) =>
	typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const isIn = (list: readonly unknown[]) => (v: unknown) => list.includes(v);

/** Accepts saved state whose fields, when present, have the right type and range. */
export function isSavedOverfittingState(value: unknown): value is SavedOverfittingState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && presetById(x) !== undefined],
		['tab', isIn(OVERFITTING_TABS)],
		['family', isIn(MODEL_FAMILIES)],
		['shape', isIn(BOUNDARY_SHAPES)],
		['nTrain', (x) => isInt(x, MIN_TRAIN, MAX_TRAIN)],
		['nHeld', (x) => isInt(x, MIN_HELD, MAX_HELD)],
		['noise', (x) => isNum(x, 0, MAX_NOISE)],
		['seed', (x) => isInt(x, 0, MAX_SEED)],
		['showTest', (x) => typeof x === 'boolean'],
		['bvShape', isIn(BOUNDARY_SHAPES)],
		['bvN', (x) => isInt(x, MIN_BV_N, MAX_BV_N)],
		['bvAdded', (x) => isInt(x, 1, MAX_BV_ADDED)],
		['bvNoise', (x) => isNum(x, 0, MAX_BV_NOISE)],
		['bvSeed', (x) => isInt(x, 0, MAX_SEED)],
		['set', isIn(['training', 'test'])],
		['level', (x) => isInt(x, -1, 100)],
		['bvStep', (x) => isInt(x, -1, 2)],
		['mStep', (x) => isInt(x, -1, 100)]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

/** Saved state with the preset's values (if any) and defaults for missing fields. */
export function completeOverfittingState(saved: SavedOverfittingState): OverfittingState {
	const base = (saved.preset && presetById(saved.preset)?.value) || baseOverfittingScenario();
	const out = { ...base, level: -1, bvStep: -1, mStep: 0 } as OverfittingState;
	for (const key of Object.keys(out) as (keyof OverfittingState)[]) {
		const v = saved[key];
		if (v !== undefined) (out as unknown as Record<string, unknown>)[key] = v;
	}
	return out;
}
