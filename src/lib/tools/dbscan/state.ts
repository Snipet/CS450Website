/**
 * The DBSCAN tool's URL state: the points text (or the preset whose text it
 * is), Eps, MinPts, the distance, the step and the inspected point. A link
 * with only `{ preset }` (LinkStates['dbscan']) opens that preset; fields
 * given next to it override the preset's.
 */
import { hasErrors } from '$lib/theory/diagnostics';
import {
	MAX_COORD,
	MAX_TEXT,
	MIN_PTS_MAX,
	isMetric,
	parsePointsText,
	type Metric
} from '$lib/theory/clustering';
import type { LinkStates } from '$lib/tools/links';
import { DBSCAN_PRESETS, presetById } from './presets';

export const MAX_DBSCAN_POINTS = 400;

export interface DbscanScenario {
	points: string;
	eps: number;
	minPts: number;
	metric: Metric;
}

export interface DbscanToolState extends DbscanScenario {
	step: number;
	/** The point whose Eps neighborhood is shown, or null. */
	point: number | null;
}

export type SavedDbscanState = LinkStates['dbscan'] & Partial<DbscanToolState>;

export const PARSE_OPTIONS = { maxPoints: MAX_DBSCAN_POINTS } as const;

export function defaultDbscanState(): DbscanToolState {
	return { ...DBSCAN_PRESETS[0].value, step: 0, point: null };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);

const isIntIn = (v: unknown, min: number, max: number): v is number =>
	typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

export const isEps = (v: unknown): v is number =>
	typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= MAX_COORD;

export function isValidDbscanText(v: unknown): v is string {
	return (
		typeof v === 'string' &&
		v.length <= MAX_TEXT &&
		!hasErrors(parsePointsText(v, PARSE_OPTIONS).diagnostics)
	);
}

export function isSavedDbscanState(value: unknown): value is SavedDbscanState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && presetById(x) !== undefined],
		['points', isValidDbscanText],
		['eps', isEps],
		['minPts', (x) => isIntIn(x, 1, MIN_PTS_MAX)],
		['metric', isMetric],
		['step', (x) => isIntIn(x, 0, 100_000)],
		['point', (x) => x === null || isIntIn(x, 0, MAX_DBSCAN_POINTS - 1)]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

export function completeDbscanState(saved: SavedDbscanState): DbscanToolState {
	const base = (saved.preset && presetById(saved.preset)?.value) || defaultDbscanState();
	return {
		points: saved.points ?? base.points,
		eps: saved.eps ?? base.eps,
		minPts: saved.minPts ?? base.minPts,
		metric: saved.metric ?? base.metric,
		step: saved.step ?? 0,
		point: saved.point ?? null
	};
}
