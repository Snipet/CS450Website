/**
 * One sentence per k-means step, in the words of the Clustering deck (slides
 * 17, 20, 22, 25, 27, 28):
 *
 * | Step            | Sentence                                                                                                  |
 * | --------------- | --------------------------------------------------------------------------------------------------------- |
 * | init (manual)   | Select K = 3 points as the initial centroids: c1 = (−0.08, 2.747), c2 = …, c3 = ….                         |
 * | init (random)   | Choose the 3 initial centroids at random (seed 1): point 95, point 2 and point 81.                         |
 * | seed (first)    | k-means++: choose the first centroid uniformly at random (seed 1): point 95, probability 1/150.            |
 * | seed (next)     | Pick centroid 2 with probability ∝ D(x)²: point 1, D(x)² = 10.885 of Σ D(x)² = 646.07 (p = 0.017).         |
 * | assign (1)      | Iteration 1: assign every point to its closest centroid (Euclidean distance): cluster sizes 17, 65 and 68; SSE = 227.94. |
 * | assign (t)      | Iteration 2: reassign every point to its closest centroid: 41 points change cluster; cluster sizes …; SSE = 108.31. |
 * | update          | Recompute the centroid of each cluster as the mean of its points: they move by up to 0.9; SSE = 137.77.     |
 * | stop            | The centroids don’t change: stop after 6 iterations. Final SSE = 36.59 with clusters of 98, 25 and 27 points. |
 */
import {
	METRIC_NAMES,
	ONE_PERCENT,
	pointName,
	type EmptyFix,
	type KMeansStep
} from '$lib/theory/clustering';
import { coord, listText, num, plural, shortList, totalDigits } from './format';
import type { ToolRun } from './view';

export const clusterName = (j: number): string => `C${j + 1}`;
export const centroidName = (j: number): string => `c${j + 1}`;

/** Coordinates in original units with decimals for the data's scale. */
export interface Units {
	digits: number;
}

const sseText = (x: number) => num(x, totalDigits(x));

function sizesText(sizes: readonly number[]): string {
	return sizes.length === 1 ? `${sizes[0]}` : listText(sizes.map(String));
}

function emptyText(run: ToolRun, f: EmptyFix): string {
	const c = clusterName(f.cluster);
	if (f.point === null)
		return f.rule === 'keep'
			? `${c} has no points: its centroid stays where it is.`
			: `${c} has no points and no point can replace its centroid: it stays where it is.`;
	const p = pointName(run.data.names, f.point);
	if (f.rule === 'farthest')
		return `${c} has no points: its new centroid is ${p}, the point farthest from its closest centroid (distance ${num(f.distance ?? 0)}).`;
	return `${c} has no points: its new centroid is ${p}, the point of ${clusterName(f.from ?? 0)} (the cluster with the highest SSE, ${sseText(f.fromSse ?? 0)}) farthest from its centroid.`;
}

export function describeStep(run: ToolRun, index: number, units: Units = { digits: 3 }): string {
	const s: KMeansStep | undefined = run.result.steps[index];
	if (!s) {
		const d = run.result.diagnostics[0];
		return d ? d.message : 'No steps.';
	}
	const name = (i: number) => pointName(run.data.names, i);
	const metric = METRIC_NAMES[run.settings.metric ?? 'euclidean'];
	const n = run.scaled.points.length;
	switch (s.kind) {
		case 'seed':
			if (s.pick === 0)
				return `k-means++: choose the first centroid uniformly at random (seed ${run.settings.seed}): ${name(s.point)}, probability 1/${n}.`;
			if (s.total === 0)
				return `Every point not yet chosen has D(x) = 0: pick centroid ${s.pick + 1} uniformly among them: ${name(s.point)}.`;
			return `Pick centroid ${s.pick + 1} with probability ∝ D(x)²: ${name(s.point)}, D(x)² = ${num(s.weights![s.point], 3)} of Σ D(x)² = ${num(s.total, 2)} (p = ${num(s.probability, 3)}).${
				s.pick === run.k - 1 ? ' These are the initial centroids; run k-means.' : ''
			}`;
		case 'init': {
			const cs = s.centroids.map((_, j) => centroidName(j));
			if (s.method === 'random')
				return `Choose the ${run.k} initial centroid${run.k === 1 ? '' : 's'} at random (seed ${run.settings.seed}): ${listText(s.points!.map(name))}.`;
			const view = run.data.centroids;
			return `Select K = ${run.k} point${run.k === 1 ? '' : 's'} as the initial centroids: ${shortList(
				cs.map((c, j) => `${c} = ${coord(view[j], units.digits)}`),
				6
			)}.`;
		}
		case 'assign': {
			const sizes = `cluster sizes ${sizesText(s.sizes)}`;
			if (s.iteration === 1)
				return `Iteration 1: assign every point to its closest centroid (${metric}): ${sizes}; SSE = ${sseText(s.sse)}.`;
			return `Iteration ${s.iteration}: reassign every point to its closest centroid: ${
				s.changed === 0
					? 'no point changes cluster'
					: `${plural(s.changed, 'point')} change${s.changed === 1 ? 's' : ''} cluster`
			}; ${sizes}; SSE = ${sseText(s.sse)}.`;
		}
		case 'update': {
			const move = Math.max(0, ...s.moved);
			const notes = s.empty.map((f) => ' ' + emptyText(run, f)).join('');
			return `Recompute the centroid of each cluster as the mean of its points: ${
				move === 0 ? 'no centroid moves' : `they move by up to ${num(move, 3)}`
			}; SSE = ${sseText(s.sse)}.${notes}`;
		}
		case 'stop': {
			const final = `Final SSE = ${sseText(s.sse)} with ${s.sizes.length === 1 ? 'one cluster of' : 'clusters of'} ${sizesText(s.sizes)} point${s.sizes.length === 1 && s.sizes[0] === 1 ? '' : 's'}.`;
			const its = plural(s.iteration, 'iteration');
			if (s.reason === 'unchanged')
				return `The centroids don’t change: stop after ${its}. ${final}`;
			if (s.reason === 'one-percent') {
				const share = n ? (100 * s.changed) / n : 0;
				return `Only ${s.changed} of ${n} points (${num(share, 1)}%) changed cluster in iteration ${s.iteration}, at most ${num(ONE_PERCENT * 100)}%: stop after ${its}. ${final}`;
			}
			return `Stop after ${its} (the limit for this run); the centroids still change. ${final}`;
		}
	}
}

/** The closing summary for the run. */
export function describeResult(run: ToolRun): string {
	const r = run.result;
	if (!r.steps.length) return r.diagnostics[0]?.message ?? '';
	const empty = r.sizes.filter((x) => x === 0).length;
	return `${plural(r.iterations, 'iteration')}, final SSE = ${sseText(r.sse)}, cluster sizes ${sizesText(r.sizes)}${
		empty ? ` (${plural(empty, 'empty cluster')})` : ''
	}.`;
}
