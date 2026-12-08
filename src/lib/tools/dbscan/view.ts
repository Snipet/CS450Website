/**
 * What the DBSCAN tool shows at each step: which points are known to be
 * core, border or noise, the clusters formed so far, the core-point links,
 * and the neighborhood of the step's point.
 */
import {
	dbscan,
	kDistances,
	type DbscanResult,
	type DbscanStep,
	type Metric,
	type PointKind,
	type PointsText
} from '$lib/theory/clustering';
import type { DbscanScenario } from './state';

export interface DbRun {
	data: PointsText;
	metric: Metric;
	result: DbscanResult;
}

export function runDb(data: PointsText, s: DbscanScenario): DbRun {
	return {
		data,
		metric: s.metric,
		result: dbscan(data.points, { eps: s.eps, minPts: s.minPts, metric: s.metric })
	};
}

/** A point's label as known at a step: not counted yet (null), counted and not core, or its final kind. */
export type KnownKind = PointKind | 'not-core' | null;

export interface DbView {
	kind: DbscanStep['kind'] | 'none';
	/** The point the step is about. */
	focus: number | null;
	known: KnownKind[];
	/** Cluster of each point, as far as known. */
	cluster: (number | null)[];
	/** Core-point links of the clusters formed so far. */
	links: [number, number][];
	/** The focus point's Eps neighborhood (itself included). */
	neighbors: number[];
	/** label/attach: the core point a border point is near. */
	via: number | null;
	/** cluster step: the cluster formed. */
	newCluster: number | null;
}

export function viewAt(run: DbRun, index: number): DbView {
	const r = run.result;
	const n = r.kinds.length;
	const view: DbView = {
		kind: 'none',
		focus: null,
		known: new Array(n).fill(null),
		cluster: new Array(n).fill(null),
		links: [],
		neighbors: [],
		via: null,
		newCluster: null
	};
	const last = Math.min(index, r.steps.length - 1);
	for (let i = 0; i <= last; i++) {
		const s = r.steps[i];
		switch (s.kind) {
			case 'count':
				view.known[s.point] = s.core ? 'core' : 'not-core';
				break;
			case 'label':
				view.known[s.point] = s.label;
				break;
			case 'cluster':
				for (const p of s.core) view.cluster[p] = s.cluster;
				view.links.push(...s.links);
				break;
			case 'attach':
				view.cluster[s.point] = s.cluster;
				break;
		}
	}
	const s = r.steps[last];
	if (!s) return view;
	view.kind = s.kind;
	if (s.kind === 'count' || s.kind === 'label' || s.kind === 'attach') {
		view.focus = s.point;
		view.neighbors = r.neighbors[s.point];
	}
	if (s.kind === 'label' || s.kind === 'attach') view.via = s.via;
	if (s.kind === 'cluster') view.newCluster = s.cluster;
	return view;
}

/** Counts of each kind among the points labeled so far. */
export function kindCounts(
	known: readonly KnownKind[]
): Record<'core' | 'border' | 'noise', number> {
	const out = { core: 0, border: 0, noise: 0 };
	for (const k of known) if (k === 'core' || k === 'border' || k === 'noise') out[k]++;
	return out;
}

/**
 * The sorted k-distance plot for MinPts (slide 47): each point's distance to
 * its (MinPts − 1)-th nearest other point, largest first. With the point
 * itself counted, a point is core exactly when this distance is ≤ Eps.
 */
export function kDistancePlot(run: DbRun, minPts: number): number[] {
	if (minPts < 2) return [];
	return kDistances(run.data.points, minPts - 1, run.metric);
}

/** "1st", "2nd", "3rd", "4th", "11th", "21st", "22nd", "33rd". */
export function ordinal(n: number): string {
	const teen = Math.abs(n) % 100;
	if (teen >= 11 && teen <= 13) return `${n}th`;
	const last = Math.abs(n) % 10;
	return `${n}${last === 1 ? 'st' : last === 2 ? 'nd' : last === 3 ? 'rd' : 'th'}`;
}
