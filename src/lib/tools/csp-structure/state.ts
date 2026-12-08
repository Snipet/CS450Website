/**
 * The CSP structure tool's URL state: the mode (tree algorithm or cutset
 * conditioning), the CSP text, the root, the forward-phase value choice, the
 * cutset (variable names), and the step. A link carrying only
 * LinkStates['csp-structure'] is accepted.
 */
import { MAX_TEXT_LENGTH, MAX_VARIABLES, TREE_TEXT, parseCspText } from '$lib/theory/csp';
import { hasErrors } from '$lib/theory/diagnostics';
import type { LinkStates } from '$lib/tools/links';

export type StructureMode = 'tree' | 'cutset';
export type Pick = 'first' | 'last';

export interface StructureToolState {
	mode: StructureMode;
	text: string;
	/** Root of the tree (a variable name; the first variable when missing). */
	root: string;
	pick: Pick;
	/** Cutset variables by name. */
	cutset: string[];
	step: number;
}

export type StructureScenario = Omit<StructureToolState, 'step'>;
export type SavedStructureState = LinkStates['csp-structure'] & Partial<StructureToolState>;

export function defaultStructureState(): StructureToolState {
	return { mode: 'tree', text: TREE_TEXT, root: 'A', pick: 'first', cutset: [], step: 0 };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const isName = (x: unknown) => typeof x === 'string' && x.length > 0 && x.length <= 40;

export const isValidCspText = (text: string): boolean =>
	text.length <= MAX_TEXT_LENGTH && !hasErrors(parseCspText(text).diagnostics);

export function isSavedStructureState(value: unknown): value is SavedStructureState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && x.length <= 40],
		['mode', (x) => x === 'tree' || x === 'cutset'],
		['text', (x) => typeof x === 'string' && isValidCspText(x)],
		['root', (x) => x === '' || isName(x)],
		['pick', (x) => x === 'first' || x === 'last'],
		['cutset', (x) => Array.isArray(x) && x.length <= MAX_VARIABLES && x.every(isName)],
		['step', (x) => typeof x === 'number' && Number.isInteger(x) && x >= 0]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

export function completeStructureState(
	saved: SavedStructureState,
	presetValue: (id: string) => StructureScenario | null = () => null
): StructureToolState {
	const base = {
		...defaultStructureState(),
		...((saved.preset && presetValue(saved.preset)) || {})
	};
	return {
		mode: saved.mode ?? base.mode,
		text: saved.text ?? base.text,
		root: saved.root ?? (saved.text !== undefined ? '' : base.root),
		pick: saved.pick ?? base.pick,
		cutset: saved.cutset ? [...saved.cutset] : [...base.cutset],
		step: saved.step ?? 0
	};
}
