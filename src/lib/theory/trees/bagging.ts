/**
 * Bagging with decision stumps on 1-D data (Ensemble Methods, slides 17–24).
 *
 * Model generation (slide 18): for each of t iterations, sample n instances
 * with replacement from the training data (uniform probability, sample size
 * = training set size, slide 17), apply the learning algorithm (a stump) to
 * the sample, and store the model. Classification: each model predicts, and
 * the class predicted most often is returned; with labels 1 and -1 this is
 * the sign of the sum of the votes (slide 23).
 *
 * Defaults where the slides are silent: a vote whose sum is 0 is a tie; it
 * goes to 1 (the class listed first) and is reported as a diagnostic.
 */
import type { Diagnostic } from '../diagnostics';
import { seededRandom } from './random';
import {
	type Data1D,
	type Label,
	type Stump,
	type StumpRule,
	bestStumps,
	datasetOf,
	learnStump,
	outOfBag,
	sortSample,
	stumpPredict
} from './stumps';

/** The largest number of rounds (bagging and boosting). */
export const MAX_ROUNDS = 50;

export interface BaggingRound {
	/** 1-based round number. */
	round: number;
	/** D_i: instance indices in the order drawn. */
	draws: number[];
	/** D_i sorted by x, as the slides list it. */
	sample: number[];
	stump: Stump;
	/** C_i(x_j) for every instance j of the data. */
	predictions: Label[];
	/** Instances not in D_i, in data order. */
	outOfBag: number[];
	/** Distinct instances in D_i. */
	distinct: number;
}

export interface VoteSummary {
	/** Σ of the votes (weighted by α for AdaBoost) per instance. */
	sums: number[];
	/** The prediction: the sign of the sum (ties to 1). */
	signs: Label[];
	/** Instances whose sum is 0. */
	ties: number[];
	correct: boolean[];
	/** Fraction of the instances classified correctly. */
	accuracy: number;
}

export interface OutOfBagVote {
	/** Rounds (1-based) whose sample left the instance out. */
	rounds: number[];
	sum: number;
	/** The sign of the sum, or null when no round left the instance out. */
	sign: Label | null;
}

export interface BaggingResult {
	rounds: BaggingRound[];
	votes: VoteSummary;
	/** The most accurate single stumps on the whole data (slide 19). */
	best: { stumps: StumpRule[]; accuracy: number };
	/** Votes of the rounds that did not see each instance (not on the slides). */
	outOfBag: OutOfBagVote[];
	diagnostics: Diagnostic[];
}

/** n draws with replacement, each instance equally likely (slide 17). */
export function bootstrapDraws(n: number, random: () => number): number[] {
	return Array.from({ length: n }, () => Math.min(n - 1, Math.floor(random() * n)));
}

/** The sign of a sum of votes; 0 (a tie) goes to 1. */
export const signOf = (sum: number): Label => (sum < 0 ? -1 : 1);

/** Sums, signs, and accuracy of per-round predictions with optional weights (α). */
export function tallyVotes(
	data: Data1D,
	predictions: readonly (readonly Label[])[],
	weights?: readonly number[]
): VoteSummary {
	const sums = data.x.map((_, j) => {
		let s = 0;
		predictions.forEach((p, r) => {
			const w = weights ? weights[r] : 1;
			// An infinite α decides alone; 0 × ∞ never arises because each vote is ±1.
			s += w * p[j];
		});
		return Math.abs(s) < 1e-12 ? 0 : s;
	});
	const signs = sums.map(signOf);
	const ties = sums
		.map((s, j) => (s === 0 && predictions.length > 0 ? j : -1))
		.filter((j) => j >= 0);
	const correct = signs.map((s, j) => s === data.y[j]);
	const accuracy = data.x.length ? correct.filter(Boolean).length / data.x.length : 0;
	return { sums, signs, ties, correct, accuracy };
}

/** A diagnostic listing tied votes, or none. */
export function tieDiagnostic(data: Data1D, ties: readonly number[]): Diagnostic[] {
	if (!ties.length) return [];
	const xs = ties.map((j) => `x = ${data.x[j]}`).join(', ');
	return [
		{
			severity: 'info',
			message: `The vote is tied (sum 0) at ${xs}; a tie goes to 1.`
		}
	];
}

export interface BaggingOptions {
	/** Bootstrap samples as instance indices (e.g. the slide's); otherwise drawn at random. */
	samples?: readonly (readonly number[])[];
	/** Rounds when drawing at random (1 … MAX_ROUNDS; default 10). */
	rounds?: number;
	seed?: number;
}

/** Runs bagging with decision stumps (slide 18) on 1-D data. */
export function bagging(data: Data1D, options: BaggingOptions = {}): BaggingResult {
	const n = data.x.length;
	const table = datasetOf(data);
	const random = seededRandom(options.seed ?? 1);
	const count = options.samples
		? Math.min(options.samples.length, MAX_ROUNDS)
		: Math.max(1, Math.min(MAX_ROUNDS, Math.floor(options.rounds ?? 10)));
	const rounds: BaggingRound[] = [];
	for (let r = 0; r < count; r++) {
		const draws = options.samples ? [...options.samples[r]] : bootstrapDraws(n, random);
		const stump = learnStump(data, draws, 'entropy', table);
		const oob = outOfBag(n, draws);
		rounds.push({
			round: r + 1,
			draws,
			sample: sortSample(data, draws),
			stump,
			predictions: data.x.map((x) => stumpPredict(stump, x)),
			outOfBag: oob,
			distinct: n - oob.length
		});
	}
	const votes = tallyVotes(
		data,
		rounds.map((r) => r.predictions)
	);
	const oobVotes: OutOfBagVote[] = data.x.map((_, j) => {
		const left = rounds.filter((r) => r.outOfBag.includes(j));
		const sum = left.reduce((s, r) => s + r.predictions[j], 0);
		return { rounds: left.map((r) => r.round), sum, sign: left.length ? signOf(sum) : null };
	});
	return {
		rounds,
		votes,
		best: bestStumps(data),
		outOfBag: oobVotes,
		diagnostics: tieDiagnostic(data, votes.ties)
	};
}

/**
 * The ensemble's prediction along x after all rounds: maximal intervals of
 * equal sign between consecutive split points (slide 24: the stumps together
 * act like a depth-2 tree). `from` and `to` bound the first and last piece.
 */
export function votePieces(
	stumps: readonly StumpRule[],
	weights: readonly number[] | null,
	from: number,
	to: number
): { from: number; to: number; sign: Label }[] {
	const cuts = [...new Set(stumps.filter((s) => !s.constant).map((s) => s.threshold))]
		.filter((k) => k > from && k < to)
		.sort((a, b) => a - b);
	const edges = [from, ...cuts, to];
	const pieces: { from: number; to: number; sign: Label }[] = [];
	for (let i = 0; i < edges.length - 1; i++) {
		// Any x in (edges[i], edges[i + 1]] gets the same votes; use the right end.
		const x = edges[i + 1];
		let sum = 0;
		stumps.forEach((s, r) => (sum += (weights ? weights[r] : 1) * stumpPredict(s, x)));
		const sign = signOf(Math.abs(sum) < 1e-12 ? 0 : sum);
		const last = pieces[pieces.length - 1];
		if (last && last.sign === sign) {
			last.to = edges[i + 1];
		} else pieces.push({ from: edges[i], to: edges[i + 1], sign });
	}
	return pieces;
}
