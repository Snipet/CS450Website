/**
 * The arc-consistency tool's URL state: the convention (generalized arc
 * consistency on a constraint network, or AC-3), the CSP text, each
 * algorithm's options, and the current step. A link carrying only
 * LinkStates['arc-consistency'] is accepted; the other fields take their
 * defaults (or the preset's).
 */
import { MAX_TEXT_LENGTH, SCHEDULING_TEXT, parseCspText, type RevisitRule } from '$lib/theory/csp';
import { hasErrors } from '$lib/theory/diagnostics';
import type { LinkStates } from '$lib/tools/links';

export type AlgorithmId = 'gac' | 'ac3';

export interface ArcToolState {
	algorithm: AlgorithmId;
	text: string;
	/** GAC: which arcs go back on the to-do list. */
	revisit: RevisitRule;
	/** GAC: split a domain when several values remain. */
	split: boolean;
	/** GAC: after a split, put every arc back. */
	restart: boolean;
	/** AC-3: arcs to check in order ("" runs the queue). */
	arcs: string;
	/** AC-3: leave Xj out when re-adding (Xk, Xi). */
	excludeSource: boolean;
	stopOnEmpty: boolean;
	step: number;
}

export type ArcScenario = Omit<ArcToolState, 'step'>;
export type SavedArcState = LinkStates['arc-consistency'] & Partial<ArcToolState>;

export const MAX_ARCS_LENGTH = 2000;

export function defaultArcState(): ArcToolState {
	return {
		algorithm: 'gac',
		text: SCHEDULING_TEXT,
		revisit: 'other',
		split: false,
		restart: false,
		arcs: '',
		excludeSource: false,
		stopOnEmpty: false,
		step: 0
	};
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const isBool = (v: unknown) => typeof v === 'boolean';

export const isValidCspText = (text: string): boolean =>
	text.length <= MAX_TEXT_LENGTH && !hasErrors(parseCspText(text).diagnostics);

export function isSavedArcState(value: unknown): value is SavedArcState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && x.length <= 40],
		['algorithm', (x) => x === 'gac' || x === 'ac3'],
		['text', (x) => typeof x === 'string' && isValidCspText(x)],
		['revisit', (x) => x === 'other' || x === 'all'],
		['split', isBool],
		['restart', isBool],
		['arcs', (x) => typeof x === 'string' && x.length <= MAX_ARCS_LENGTH],
		['excludeSource', isBool],
		['stopOnEmpty', isBool],
		['step', (x) => typeof x === 'number' && Number.isInteger(x) && x >= 0]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

export function completeArcState(
	saved: SavedArcState,
	presetValue: (id: string) => ArcScenario | null = () => null
): ArcToolState {
	const base = { ...defaultArcState(), ...((saved.preset && presetValue(saved.preset)) || {}) };
	return {
		algorithm: saved.algorithm ?? base.algorithm,
		text: saved.text ?? base.text,
		revisit: saved.revisit ?? base.revisit,
		split: saved.split ?? base.split,
		restart: saved.restart ?? base.restart,
		arcs: saved.arcs ?? base.arcs,
		excludeSource: saved.excludeSource ?? base.excludeSource,
		stopOnEmpty: saved.stopOnEmpty ?? base.stopOnEmpty,
		step: saved.step ?? 0
	};
}
