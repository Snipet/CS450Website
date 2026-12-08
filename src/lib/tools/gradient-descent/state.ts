/**
 * The gradient-descent tool's URL state: the 1-D run (start w, learning rate
 * α, number of steps), the SGD counts (examples, batch size, epochs), and the
 * current step. A link carrying only LinkStates['gradient-descent'] is
 * accepted: `{ preset }` opens that preset, and the other fields override it.
 */
import {
	MAX_ALPHA_1D,
	MAX_START,
	MAX_STEPS,
	SLIDE_ALPHA,
	SLIDE_START,
	SLIDE_STEPS
} from '$lib/theory/neural';
import type { LinkStates } from '$lib/tools/links';
import { DESCENT_PRESETS } from './presets';

export const MAX_EXAMPLES = 10_000_000;
export const MAX_SGD_EPOCHS = 100_000;

export interface DescentScenario {
	start: number;
	alpha: number;
	steps: number;
	examples: number;
	batch: number;
	epochs: number;
}

export interface DescentToolState extends DescentScenario {
	step: number;
}

export type SavedDescentState = LinkStates['gradient-descent'] & Partial<DescentToolState>;

export function defaultDescentScenario(): DescentScenario {
	return {
		start: SLIDE_START,
		alpha: SLIDE_ALPHA,
		steps: SLIDE_STEPS,
		examples: 1000,
		batch: 32,
		epochs: 10
	};
}

export function defaultDescentState(): DescentToolState {
	return { ...defaultDescentScenario(), step: 0 };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const numIn = (v: unknown, lo: number, hi: number): v is number =>
	typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const intIn = (v: unknown, lo: number, hi: number): v is number =>
	numIn(v, lo, hi) && Number.isInteger(v);

/** Accepts saved state whose fields, when present, have the right type and range. */
export function isSavedDescentState(value: unknown): value is SavedDescentState {
	if (!isObject(value)) return false;
	if (value.preset !== undefined && !DESCENT_PRESETS.some((p) => p.id === value.preset))
		return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['start', (x) => numIn(x, -MAX_START, MAX_START)],
		['alpha', (x) => numIn(x, 0, MAX_ALPHA_1D)],
		['steps', (x) => intIn(x, 1, MAX_STEPS)],
		['examples', (x) => intIn(x, 1, MAX_EXAMPLES)],
		['batch', (x) => intIn(x, 1, MAX_EXAMPLES)],
		['epochs', (x) => intIn(x, 1, MAX_SGD_EPOCHS)],
		['step', (x) => intIn(x, 0, Number.MAX_SAFE_INTEGER)]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

/** Saved state with defaults (or the linked preset's values) for missing fields. */
export function completeDescentState(saved: SavedDescentState): DescentToolState {
	const preset = DESCENT_PRESETS.find((p) => p.id === saved.preset);
	const base = { ...defaultDescentScenario(), ...(preset?.value ?? {}) };
	return {
		start: saved.start ?? base.start,
		alpha: saved.alpha ?? base.alpha,
		steps: saved.steps ?? base.steps,
		examples: saved.examples ?? base.examples,
		batch: saved.batch ?? base.batch,
		epochs: saved.epochs ?? base.epochs,
		step: saved.step ?? 0
	};
}
