/**
 * The Bayesian network tool's URL state: the network text, the open tab and
 * each tab's choices (the independence question, a full assignment, the
 * query and evidence, a variable ordering), and the step. A link with only
 * `{ preset }` (LinkStates['bayes-net']) opens that preset; `{ network, tab }`
 * opens a network of one's own.
 */
import { hasErrors } from '$lib/theory/diagnostics';
import {
	MAX_NETWORK_TEXT,
	MAX_NET_NODES,
	MAX_NODE_NAME,
	parseNetwork
} from '$lib/theory/probability';
import type { LinkStates } from '$lib/tools/links';
import { BAYES_NET_PRESETS, presetById } from './presets';

export type NetTab = 'independence' | 'counts' | 'joint' | 'inference' | 'ordering';
export const NET_TABS: readonly NetTab[] = [
	'independence',
	'counts',
	'joint',
	'inference',
	'ordering'
];

export interface BayesNetScenario {
	network: string;
	tab: NetTab;
	/** Independence: is X conditionally independent of Y given the `given` nodes? */
	xs: string[];
	ys: string[];
	given: string[];
	/** Joint: a value for every node. */
	assignment: Record<string, boolean>;
	/** Inference: P(query | evidence). */
	query: string;
	evidence: Record<string, boolean>;
	/** Ordering: the variable ordering for constructing a network. */
	ordering: string[];
}

export interface BayesNetState extends BayesNetScenario {
	step: number;
}

export type SavedBayesNetState = LinkStates['bayes-net'] & Partial<BayesNetState>;

/** Largest step stored (enumeration has at most 2 × 2¹⁰ terms plus a few steps); a link without a step opens at the last one. */
export const MAX_NET_STEP = 4_200;

export function defaultBayesNetState(): BayesNetState {
	return { ...BAYES_NET_PRESETS[0].value, step: 0 };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const isName = (v: unknown) => typeof v === 'string' && v.length > 0 && v.length <= MAX_NODE_NAME;
const isNames = (v: unknown) => Array.isArray(v) && v.length <= MAX_NET_NODES && v.every(isName);
const isValues = (v: unknown) =>
	isObject(v) &&
	Object.keys(v).length <= MAX_NET_NODES &&
	Object.entries(v).every(([k, x]) => isName(k) && typeof x === 'boolean');

/** Whether network text parses without errors. */
export function isValidNetwork(text: string): boolean {
	return text.length <= MAX_NETWORK_TEXT && !hasErrors(parseNetwork(text).diagnostics);
}

export function isSavedBayesNetState(value: unknown): value is SavedBayesNetState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && presetById(x) !== undefined],
		['network', (x) => typeof x === 'string' && isValidNetwork(x)],
		['tab', (x) => (NET_TABS as readonly unknown[]).includes(x)],
		['xs', isNames],
		['ys', isNames],
		['given', isNames],
		['assignment', isValues],
		['query', (x) => x === '' || isName(x)],
		['evidence', isValues],
		['ordering', isNames],
		['step', (x) => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= MAX_NET_STEP]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

export function completeBayesNetState(saved: SavedBayesNetState): BayesNetState {
	const base = (saved.preset && presetById(saved.preset)?.value) || defaultBayesNetState();
	return {
		network: saved.network ?? base.network,
		tab: saved.tab ?? base.tab,
		xs: saved.xs ?? base.xs,
		ys: saved.ys ?? base.ys,
		given: saved.given ?? base.given,
		assignment: saved.assignment ?? base.assignment,
		query: saved.query ?? base.query,
		evidence: saved.evidence ?? base.evidence,
		ordering: saved.ordering ?? base.ordering,
		step: saved.step ?? MAX_NET_STEP
	};
}
