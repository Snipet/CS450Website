/**
 * The min-conflicts tool's URL state: the start board (one digit per column,
 * the queen's row), how the conflicted column is chosen, the seed, the
 * columns chosen by hand, the step limit, and the current step.
 */
import {
	MAX_LOCAL_STEPS,
	SLIDE_49_BOARD,
	formatQueensBoard,
	parseQueensBoard
} from '$lib/theory/csp';
import type { LinkStates } from '$lib/tools/links';

export type ChooseMode = 'random' | 'manual';

export interface MinConflictsToolState {
	board: string;
	mode: ChooseMode;
	seed: number;
	/** Columns chosen by hand (0-based), in order. */
	columns: number[];
	maxSteps: number;
	step: number;
}

export type MinConflictsScenario = Omit<MinConflictsToolState, 'step'>;
export type SavedMinConflictsState = LinkStates['min-conflicts'] & Partial<MinConflictsToolState>;

export const MAX_SEED = 99_999;

export function defaultMinConflictsState(): MinConflictsToolState {
	return {
		board: formatQueensBoard(SLIDE_49_BOARD),
		mode: 'manual',
		seed: 1,
		columns: [1, 2],
		maxSteps: 100,
		step: 0
	};
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const isIntIn = (v: unknown, lo: number, hi: number) =>
	typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;

export const isValidBoard = (text: string): boolean => parseQueensBoard(text).rows !== null;

export function isSavedMinConflictsState(value: unknown): value is SavedMinConflictsState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && x.length <= 40],
		['board', (x) => typeof x === 'string' && x.length <= 40 && isValidBoard(x)],
		['mode', (x) => x === 'random' || x === 'manual'],
		['seed', (x) => isIntIn(x, 0, MAX_SEED)],
		[
			'columns',
			(x) => Array.isArray(x) && x.length <= MAX_LOCAL_STEPS && x.every((c) => isIntIn(c, 0, 11))
		],
		['maxSteps', (x) => isIntIn(x, 1, MAX_LOCAL_STEPS)],
		['step', (x) => isIntIn(x, 0, Number.MAX_SAFE_INTEGER)]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

export function completeMinConflictsState(
	saved: SavedMinConflictsState,
	presetValue: (id: string) => MinConflictsScenario | null = () => null
): MinConflictsToolState {
	const base = {
		...defaultMinConflictsState(),
		...((saved.preset && presetValue(saved.preset)) || {})
	};
	const board = saved.board ?? base.board;
	return {
		board,
		mode: saved.mode ?? (saved.board !== undefined && !saved.preset ? 'random' : base.mode),
		seed: saved.seed ?? base.seed,
		columns: [
			...(saved.columns ?? (saved.board !== undefined && !saved.preset ? [] : base.columns))
		],
		maxSteps: saved.maxSteps ?? base.maxSteps,
		step: saved.step ?? 0
	};
}
