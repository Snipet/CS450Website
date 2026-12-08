/**
 * The backtracking tool's URL state: the CSP text, the heuristics, the
 * assignments to make first, and the current step. A link carrying only
 * LinkStates['backtracking'] (`{ preset }` or `{ text, … }`) is accepted; the
 * other fields take their defaults (or the preset's).
 */
import {
	AUSTRALIA_TEXT,
	INFERENCES,
	MAX_TEXT_LENGTH,
	VALUE_ORDERINGS,
	VARIABLE_ORDERINGS,
	parseCspText,
	type Inference,
	type ValueOrdering,
	type VariableOrdering
} from '$lib/theory/csp';
import { hasErrors } from '$lib/theory/diagnostics';
import type { LinkStates } from '$lib/tools/links';

export interface BacktrackingToolState {
	text: string;
	variableOrdering: VariableOrdering;
	valueOrdering: ValueOrdering;
	inference: Inference;
	/** Assignments to make first, e.g. "WA = red, Q = green". */
	first: string;
	/** Keep searching after a solution. */
	all: boolean;
	/** Show the values rejected as inconsistent in the search tree. */
	rejected: boolean;
	step: number;
}

export type BacktrackingScenario = Omit<BacktrackingToolState, 'step'>;
export type SavedBacktrackingState = LinkStates['backtracking'] & Partial<BacktrackingToolState>;

export const MAX_FIRST_LENGTH = 400;

export function defaultBacktrackingState(): BacktrackingToolState {
	return {
		text: AUSTRALIA_TEXT,
		variableOrdering: 'static',
		valueOrdering: 'static',
		inference: 'none',
		first: '',
		all: false,
		rejected: true,
		step: 0
	};
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const oneOf =
	<T>(list: readonly T[]) =>
	(v: unknown): v is T =>
		(list as readonly unknown[]).includes(v);

/** Whether CSP text parses without errors. */
export const isValidCspText = (text: string): boolean =>
	text.length <= MAX_TEXT_LENGTH && !hasErrors(parseCspText(text).diagnostics);

/** Accepts saved state whose fields, when present, have the right type and range. */
export function isSavedBacktrackingState(value: unknown): value is SavedBacktrackingState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && x.length <= 40],
		['text', (x) => typeof x === 'string' && isValidCspText(x)],
		['variableOrdering', oneOf(VARIABLE_ORDERINGS)],
		['valueOrdering', oneOf(VALUE_ORDERINGS)],
		['inference', oneOf(INFERENCES)],
		['first', (x) => typeof x === 'string' && x.length <= MAX_FIRST_LENGTH],
		['all', (x) => typeof x === 'boolean'],
		['rejected', (x) => typeof x === 'boolean'],
		['step', (x) => typeof x === 'number' && Number.isInteger(x) && x >= 0]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

/** Saved state with defaults for missing fields; a `preset` id gives the starting point. */
export function completeBacktrackingState(
	saved: SavedBacktrackingState,
	presetValue: (id: string) => BacktrackingScenario | null = () => null
): BacktrackingToolState {
	const base = {
		...defaultBacktrackingState(),
		...((saved.preset && presetValue(saved.preset)) || {})
	};
	return {
		text: saved.text ?? base.text,
		variableOrdering: saved.variableOrdering ?? base.variableOrdering,
		valueOrdering: saved.valueOrdering ?? base.valueOrdering,
		inference: saved.inference ?? base.inference,
		first: saved.first ?? base.first,
		all: saved.all ?? base.all,
		rejected: saved.rejected ?? base.rejected,
		step: saved.step ?? 0
	};
}
