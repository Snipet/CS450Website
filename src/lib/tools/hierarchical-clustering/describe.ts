/**
 * One sentence per step of agglomerative clustering, in the words of the
 * Clustering deck (slides 34, 41–42):
 *
 * | Step   | Sentence                                                                                                  |
 * | ------ | --------------------------------------------------------------------------------------------------------- |
 * | init   | Compute the proximity matrix (the distances given) and let each of the 6 points be a cluster.              |
 * | merge  | Merge the two closest clusters: MIN({3,6},{2,5}) = 0.15 is the smallest entry (tied with MIN({3,6},{4}) = 0.15; the pair that comes first in the matrix is merged). |
 * | update | Update the proximity matrix: MIN({2,3,5,6},{1}) = min(0.22, 0.24) = 0.22; MIN({2,3,5,6},{4}) = min(0.15, 0.20) = 0.15. |
 * | done   | Only a single cluster remains: stop after 5 merges.                                                         |
 */
import { LINKAGE_NAMES, type EntryUpdate, type Linkage } from '$lib/theory/clustering';
import { fixed } from '$lib/tools/k-means/format';
import { exactDigits, labelOf, type HierRun } from './view';

/** "MIN({3,6},{2,5})", "AVG(…)", "ΔSSE(…)", "d(c{3,6}, c{4})". */
export function proximityText(linkage: Linkage, a: string, b: string): string {
	switch (linkage) {
		case 'min':
			return `MIN(${a},${b})`;
		case 'max':
			return `MAX(${a},${b})`;
		case 'average':
			return `AVG(${a},${b})`;
		case 'centroid':
			return `d(c${a}, c${b})`;
		case 'ward':
			return `ΔSSE(${a},${b})`;
	}
}

/** How a new matrix entry is computed. */
export function updateText(run: HierRun, cluster: number, u: EntryUpdate, digits: number): string {
	const l = run.result.linkage;
	const lhs = proximityText(l, labelOf(run, cluster), labelOf(run, u.other));
	const v = fixed(u.value, digits);
	// The parts are earlier matrix entries: shown with the step's decimals, fewer when
	// they are exact with fewer (0.15 + 0.22, not 0.150 + 0.220).
	const pd = Math.min(digits, exactDigits(u.parts));
	if (l === 'min' || l === 'max')
		return `${lhs} = ${l}(${u.parts.map((x) => fixed(x, pd)).join(', ')}) = ${v}`;
	if (l === 'average') {
		const terms =
			u.parts.length <= 6
				? u.parts.map((x) => fixed(x, pd)).join(' + ')
				: `${u.parts
						.slice(0, 4)
						.map((x) => fixed(x, pd))
						.join(' + ')} + …`;
		return `${lhs} = (${terms}) / ${u.parts.length} = ${v}`;
	}
	return `${lhs} = ${v}`;
}

const SOURCE: Record<HierRun['source'], string> = {
	matrix: 'the distances given',
	points: 'Euclidean distances of the points',
	coordinates: 'from the coordinates'
};

export function describeStep(run: HierRun, index: number, digits: number): string {
	const r = run.result;
	const s = r.steps[index];
	if (!s) return r.diagnostics[0]?.message ?? 'No steps.';
	const l = r.linkage;
	switch (s.kind) {
		case 'init':
			return `Compute the proximity matrix (${
				l === 'ward'
					? 'Ward: the increase in SSE of merging each pair, from the coordinates'
					: l === 'centroid'
						? 'Euclidean distances from the coordinates'
						: SOURCE[run.source]
			}) and let each of the ${r.n} points be a cluster.`;
		case 'merge': {
			const m = r.merges[s.merge!];
			const lhs = proximityText(l, labelOf(run, m.left), labelOf(run, m.right));
			let ties = '';
			if (m.ties.length) {
				const shown = m.ties
					.slice(0, 3)
					.map(
						([a, b]) =>
							`${proximityText(l, labelOf(run, a), labelOf(run, b))} = ${fixed(m.height, digits)}`
					);
				ties = ` (tied with ${shown.join(', ')}${m.ties.length > 3 ? ', …' : ''}; the pair that comes first in the matrix is merged)`;
			}
			return `Merge the two closest clusters: ${lhs} = ${fixed(m.height, digits)} is the smallest entry${ties}.`;
		}
		case 'update': {
			const m = r.merges[s.merge!];
			const ups = s.updates ?? [];
			if (!ups.length)
				return `Update the proximity matrix: ${labelOf(run, m.cluster)} is the only cluster left.`;
			const shown = ups.slice(0, 4).map((u) => updateText(run, m.cluster, u, digits));
			return `Update the proximity matrix with the distances from ${labelOf(run, m.cluster)}: ${shown.join('; ')}${
				ups.length > 4 ? `; and ${ups.length - 4} more` : ''
			}.`;
		}
		case 'done':
			return `Only a single cluster remains: stop after ${r.merges.length} merge${r.merges.length === 1 ? '' : 's'}.`;
	}
}

/** "MIN (single link)" and the like, for headings. */
export const linkageName = (l: Linkage): string => LINKAGE_NAMES[l];
