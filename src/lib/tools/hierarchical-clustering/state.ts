/**
 * The hierarchical clustering tool's URL state: the points text (or the
 * preset whose text it is), the cluster proximity, the number of clusters at
 * the cut, and the step. A link with only `{ preset }`
 * (LinkStates['hierarchical-clustering']) opens that preset; fields given
 * next to it override the preset's.
 */
import { hasErrors } from '$lib/theory/diagnostics';
import {
	MAX_HIER_POINTS,
	MAX_TEXT,
	isLinkage,
	parsePointsText,
	type Linkage
} from '$lib/theory/clustering';
import type { LinkStates } from '$lib/tools/links';
import { HIER_PRESETS, presetById } from './presets';

export interface HierScenario {
	/** Points text, optionally with a matrix: block. */
	points: string;
	linkage: Linkage;
	/** Number of clusters when the dendrogram is cut. */
	k: number;
}

export interface HierToolState extends HierScenario {
	step: number;
}

export type SavedHierState = LinkStates['hierarchical-clustering'] & Partial<HierToolState>;

export const PARSE_OPTIONS = { matrix: true, maxPoints: MAX_HIER_POINTS } as const;

export function defaultHierState(): HierToolState {
	return { ...HIER_PRESETS[0].value, step: 0 };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);

const isIntIn = (v: unknown, min: number, max: number): v is number =>
	typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

export function isValidHierText(v: unknown): v is string {
	return (
		typeof v === 'string' &&
		v.length <= MAX_TEXT &&
		!hasErrors(parsePointsText(v, PARSE_OPTIONS).diagnostics)
	);
}

export function isSavedHierState(value: unknown): value is SavedHierState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && presetById(x) !== undefined],
		['points', isValidHierText],
		['linkage', isLinkage],
		['k', (x) => isIntIn(x, 1, MAX_HIER_POINTS)],
		['step', (x) => isIntIn(x, 0, 10_000)]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

export function completeHierState(saved: SavedHierState): HierToolState {
	const base = (saved.preset && presetById(saved.preset)?.value) || defaultHierState();
	return {
		points: saved.points ?? base.points,
		linkage: saved.linkage ?? base.linkage,
		k: saved.k ?? base.k,
		step: saved.step ?? 0
	};
}
