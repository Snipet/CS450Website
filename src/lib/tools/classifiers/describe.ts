/**
 * One sentence per k-NN step for the step bar and its aria-live region.
 */
import { formatNumber } from '$lib/theory/learning';
import { coords, pointLabel, type KnnRun } from './view';

const ordinal = (n: number): string => {
	const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
	return `${n}${s}`;
};

/** "class 1: 4, class 2: 1" (a colon, so a class name ending in a digit stays readable). */
const voteList = (votes: { label: string; count: number }[]): string =>
	votes.map((v) => `${v.label}: ${v.count}`).join(', ');

/** The sentence for step i of a k-NN run. */
export function describeKnnStep(run: KnnRun, i: number): string {
	const step = run.steps[Math.max(0, Math.min(i, run.steps.length - 1))];
	if (!step) return '';
	const n = run.set.points.length;
	const q = coords(run.query.x, run.query.y);
	switch (step.kind) {
		case 'distances':
			return `Compute the distance from the query ${q} to each of the ${n} training example${n === 1 ? '' : 's'}.`;
		case 'neighbor': {
			const nb = step.neighbor!;
			return `${ordinal(step.taken)} nearest: ${pointLabel(run.set, nb.index)}, ${nb.label}, at distance ${formatNumber(nb.distance, 3)}. Votes so far: ${voteList(step.votes)}.`;
		}
		case 'vote':
			return describeKnnResult(run);
	}
}

/** The vote and the prediction. */
export function describeKnnResult(run: KnnRun): string {
	const r = run.result;
	if (r.k === 1 && r.neighbors.length)
		return `k = 1: f(x) is the label of the training example nearest to x, ${r.neighbors[0].label}.`;
	const counted = r.votes.filter((v) => v.count > 0);
	const tally = voteList(counted);
	if (!r.tied.length) return `k = ${r.k}: the vote is ${tally}, so f(x) = ${r.winner}.`;
	const tied = r.tied.join(' and ');
	if (r.winner === null)
		return `k = ${r.k}: the vote is ${tally}; ${tied} tie, and a tie is left unclassified.`;
	return `k = ${r.k}: the vote is ${tally}; ${tied} tie, and the tie goes to the class of the nearest of those neighbors: f(x) = ${r.winner}.`;
}
