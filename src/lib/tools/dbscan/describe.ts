/**
 * One sentence per DBSCAN step, in the words of Clustering slide 46:
 *
 * | Step    | Sentence                                                                                     |
 * | ------- | -------------------------------------------------------------------------------------------- |
 * | count   | A: 4 points within Eps = 1 (A, B, C, D), itself included; at least MinPts = 4: core.           |
 * | count   | Bd: 2 points within Eps = 1 (H, Bd), fewer than MinPts = 4: not core.                          |
 * | label   | Bd is not core, but within Eps of core point H (distance 0.92): border.                       |
 * | label   | N1 is not core and no core point is within Eps: noise.                                        |
 * | cluster | Link core points within Eps: cluster 1 is the connected group A, B, C, D, E, F, G, H.          |
 * | attach  | Attach border point Bd to cluster 1 (through core point H).                                    |
 * | done    | 1 cluster; noise: N1 and N2 (discarded).                                                       |
 */
import { distance, pointName } from '$lib/theory/clustering';
import { num, plural, shortList } from '$lib/tools/k-means/format';
import type { DbRun } from './view';

export function describeStep(run: DbRun, index: number): string {
	const r = run.result;
	const s = r.steps[index];
	if (!s) return 'No points.';
	const name = (i: number) => pointName(run.data.names, i);
	const eps = num(r.eps, 4);
	switch (s.kind) {
		case 'count': {
			const within = `${plural(s.neighbors.length, 'point')} within Eps = ${eps} (${shortList(s.neighbors.map(name), 8)}), itself included`;
			return s.core
				? `${name(s.point)}: ${within}; at least MinPts = ${r.minPts}: core.`
				: `${name(s.point)}: ${within}; fewer than MinPts = ${r.minPts}: not core.`;
		}
		case 'label':
			if (s.label === 'border') {
				const d = distance(run.data.points[s.point], run.data.points[s.via!], run.metric);
				return `${name(s.point)} is not core, but within Eps of core point ${name(s.via!)} (distance ${num(d, 3)}): border.`;
			}
			return `${name(s.point)} is not core and no core point is within Eps: noise.`;
		case 'cluster':
			return `Link core points within Eps: cluster ${s.cluster + 1} is the connected group ${shortList(s.core.map(name), 10)} (${plural(s.core.length, 'core point')}).`;
		case 'attach':
			return `Attach border point ${name(s.point)} to cluster ${s.cluster + 1} (through core point ${name(s.via)}).`;
		case 'done': {
			const clusters = s.clusters === 0 ? 'No clusters' : plural(s.clusters, 'cluster');
			return `${clusters}; ${
				s.noise.length ? `noise: ${shortList(s.noise.map(name), 10)} (discarded)` : 'no noise'
			}.`;
		}
	}
}

/** The closing summary. */
export function describeResult(run: DbRun): string {
	const r = run.result;
	const count = (k: string) => r.kinds.filter((x) => x === k).length;
	return `${plural(count('core'), 'core point')}, ${plural(count('border'), 'border point')}, ${count('noise')} noise; ${plural(r.clusters.length, 'cluster')}${
		r.clusters.length ? ` of ${r.clusters.map((c) => c.length).join(', ')} points` : ''
	}.`;
}
