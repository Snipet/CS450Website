/**
 * The probability tool's URL state: the joint table text, the open tab and
 * each tab's choices (variables kept, query and evidence, events A and B,
 * the independence question, the chain-rule ordering and atomic event), and
 * the step. A link with only `{ preset }` (LinkStates['probability']) opens
 * that preset; `{ table, tab }` opens a table of one's own.
 */
import { hasErrors } from '$lib/theory/diagnostics';
import {
	MAX_NAME,
	MAX_ROWS,
	MAX_TABLE_TEXT,
	MAX_VARIABLES,
	parseJointText
} from '$lib/theory/probability';
import type { LinkStates } from '$lib/tools/links';
import { PROBABILITY_PRESETS, presetById } from './presets';

export type ProbabilityTab = 'marginal' | 'conditional' | 'events' | 'independence' | 'chain';
export const TABS: readonly ProbabilityTab[] = [
	'marginal',
	'conditional',
	'events',
	'independence',
	'chain'
];

/** What a tab shows; names refer to the table's variables (unknown ones are ignored). */
export interface ProbabilityScenario {
	table: string;
	tab: ProbabilityTab;
	/** Marginal: the variables kept. */
	keep: string[];
	/** Conditional: the query variables and the evidence values. */
	query: string[];
	evidence: Record<string, string>;
	/** Events: A and B as sets of atomic events (row numbers). */
	a: number[];
	b: number[];
	/** Independence: X, Y and the variables given. */
	x: string;
	y: string;
	given: string[];
	/** Chain rule: the variable ordering and the atomic event. */
	order: string[];
	row: number;
}

export interface ProbabilityState extends ProbabilityScenario {
	step: number;
}

export type SavedProbabilityState = LinkStates['probability'] & Partial<ProbabilityState>;

export function defaultProbabilityState(): ProbabilityState {
	return { ...PROBABILITY_PRESETS[0].value, step: 0 };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const isName = (v: unknown) => typeof v === 'string' && v.length > 0 && v.length <= MAX_NAME;
const isNames = (v: unknown) => Array.isArray(v) && v.length <= MAX_VARIABLES && v.every(isName);
const isRows = (v: unknown) =>
	Array.isArray(v) &&
	v.length <= MAX_ROWS &&
	v.every((r) => typeof r === 'number' && Number.isInteger(r) && r >= 0 && r < MAX_ROWS);

/** Whether a table text parses without errors. */
export function isValidTable(text: string): boolean {
	return text.length <= MAX_TABLE_TEXT && !hasErrors(parseJointText(text).diagnostics);
}

/** Accepts saved state whose fields, when present, have the right shape (the table must parse). */
export function isSavedProbabilityState(value: unknown): value is SavedProbabilityState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && presetById(x) !== undefined],
		['table', (x) => typeof x === 'string' && isValidTable(x)],
		['tab', (x) => (TABS as readonly unknown[]).includes(x)],
		['keep', isNames],
		['query', isNames],
		[
			'evidence',
			(x) =>
				isObject(x) &&
				Object.keys(x).length <= MAX_VARIABLES &&
				Object.entries(x).every(([k, v]) => isName(k) && isName(v))
		],
		['a', isRows],
		['b', isRows],
		['x', isName],
		['y', isName],
		['given', isNames],
		['order', isNames],
		['row', (x) => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < MAX_ROWS],
		['step', (x) => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= MAX_ROWS]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

/** Saved state on top of its preset (or the default), field by field. */
export function completeProbabilityState(saved: SavedProbabilityState): ProbabilityState {
	const base = (saved.preset && presetById(saved.preset)?.value) || defaultProbabilityState();
	return {
		table: saved.table ?? base.table,
		tab: saved.tab ?? base.tab,
		keep: saved.keep ?? base.keep,
		query: saved.query ?? base.query,
		evidence: saved.evidence ?? base.evidence,
		a: saved.a ?? base.a,
		b: saved.b ?? base.b,
		x: saved.x ?? base.x,
		y: saved.y ?? base.y,
		given: saved.given ?? base.given,
		order: saved.order ?? base.order,
		row: saved.row ?? base.row,
		step: saved.step ?? 0
	};
}
