/**
 * AdaBoost with decision stumps on 1-D data (Ensemble Methods, slides 25–38;
 * the textbook's Algorithm 5.7 on slide 38).
 *
 *   w = {w_j = 1/N}                                  initial weights (slide 26)
 *   for i = 1 to k:
 *     create D_i by sampling with replacement from D according to w
 *     train a base classifier C_i on D_i; apply it to every example of D
 *     ε_i = (1/N) [Σ_j w_j I(C_i(x_j) ≠ y_j)]          weighted error (slide 29)
 *     if ε_i > 0.5: reset w to 1/N and go back to the sampling step
 *     α_i = ½ ln((1 − ε_i)/ε_i)                         importance (slide 29)
 *     w_j ← (w_j / Z_i) × e^(−α_i) if C_i(x_j) = y_j, × e^(α_i) if not (slide 31)
 *   C*(x) = the sign of Σ_i α_i C_i(x)                  (slides 36–37)
 *
 * The deck's ε has the factor 1/N (slides 29, 34, 38): with it, α₁ = 1.738,
 * α₂ = 2.7784, α₃ = 4.1195 as on slide 37. `convention: 'standard'` drops
 * the factor (ε = Σ w_j I(…), the usual AdaBoost definition; not what the
 * slides compute). Weights are kept at full precision; the slides round them
 * for display (slides 33, 35).
 *
 * Defaults where the slides are silent:
 * - ε = 0 makes α infinite: the round is kept, boosting stops there, and
 *   that classifier's vote decides.
 * - After MAX_RESETS resets in one round, boosting stops.
 * - A weighted sum of 0 is a tie and goes to 1 (as for bagging).
 */
import type { Diagnostic } from '../diagnostics';
import { MAX_ROUNDS, type VoteSummary, tallyVotes, tieDiagnostic } from './bagging';
import { seededRandom } from './random';
import {
	type Data1D,
	type Label,
	type Stump,
	datasetOf,
	learnStump,
	sortSample,
	stumpPredict
} from './stumps';
import { classifierImportance } from './vote';

export type ErrorConvention = 'deck' | 'standard';
export const ERROR_CONVENTIONS: readonly ErrorConvention[] = ['deck', 'standard'];

/** Resets (ε > 0.5) allowed in one round before boosting stops. */
export const MAX_RESETS = 10;

export interface BoostRound {
	/** 1-based round number. */
	round: number;
	/** ω_j used in this round (they sum to 1). */
	weights: number[];
	/** D_i: instance indices in the order drawn. */
	draws: number[];
	/** D_i sorted by x. */
	sample: number[];
	stump: Stump;
	/** C_i(x_j) for every instance. */
	predictions: Label[];
	/** I(C_i(x_j) ≠ y_j). */
	wrong: boolean[];
	/** Σ_j ω_j I(C_i(x_j) ≠ y_j). */
	wrongWeight: number;
	/** ε_i. */
	error: number;
	/** α_i (+∞ when ε_i = 0). */
	alpha: number;
	/** e^(−α) for correct, e^(α) for wrong instances; null when α is infinite. */
	factors: number[] | null;
	/** ω_j × factor, before normalizing. */
	unnormalized: number[] | null;
	/** Z_i: the sum of the unnormalized weights. */
	z: number | null;
	/** ω_j for the next round (null when boosting stops here). */
	next: number[] | null;
	/** Classifiers rejected because ε > 0.5 before this one (weights reset to 1/N each time). */
	resets: { error: number; draws: number[] }[];
}

export interface BoostResult {
	rounds: BoostRound[];
	alphas: number[];
	votes: VoteSummary;
	/** Why boosting ended before the requested rounds, if it did. */
	stopped: 'zero-error' | 'resets' | null;
	diagnostics: Diagnostic[];
}

/**
 * n draws with replacement where instance j is drawn with probability
 * w_j / Σw (slide 26, Algorithm 5.7 line 4).
 */
export function weightedDraws(
	weights: readonly number[],
	n: number,
	random: () => number
): number[] {
	const cumulative: number[] = [];
	let total = 0;
	for (const w of weights) {
		total += Math.max(0, w);
		cumulative.push(total);
	}
	if (!(total > 0)) return [];
	return Array.from({ length: n }, () => {
		const r = random() * total;
		const j = cumulative.findIndex((c) => r < c);
		return j < 0 ? weights.length - 1 : j;
	});
}

export interface BoostOptions {
	/** Samples D_i as instance indices (e.g. the slide's); otherwise drawn by weight at random. */
	samples?: readonly (readonly number[])[];
	/** Rounds when drawing at random (1 … MAX_ROUNDS; default 3). */
	rounds?: number;
	seed?: number;
	convention?: ErrorConvention;
}

/** Runs AdaBoost with decision stumps on 1-D data. */
export function adaBoost(data: Data1D, options: BoostOptions = {}): BoostResult {
	const n = data.x.length;
	const table = datasetOf(data);
	const random = seededRandom(options.seed ?? 1);
	const convention = options.convention ?? 'deck';
	const count = options.samples
		? Math.min(options.samples.length, MAX_ROUNDS)
		: Math.max(1, Math.min(MAX_ROUNDS, Math.floor(options.rounds ?? 3)));
	const uniform = () => data.x.map(() => 1 / n);
	const diagnostics: Diagnostic[] = [];
	const rounds: BoostRound[] = [];
	let weights = uniform();
	let stopped: BoostResult['stopped'] = null;

	for (let r = 0; r < count && !stopped; r++) {
		let draws = options.samples ? [...options.samples[r]] : weightedDraws(weights, n, random);
		const resets: BoostRound['resets'] = [];
		for (;;) {
			const stump = learnStump(data, draws, 'entropy', table);
			const predictions = data.x.map((x) => stumpPredict(stump, x));
			const wrong = predictions.map((p, j) => p !== data.y[j]);
			const wrongWeight = weights.reduce((s, w, j) => s + (wrong[j] ? w : 0), 0);
			const error = convention === 'deck' ? wrongWeight / n : wrongWeight;
			if (error > 0.5) {
				if (resets.length >= MAX_RESETS) {
					stopped = 'resets';
					diagnostics.push({
						severity: 'warning',
						message: `Round ${r + 1}: ε stayed above 0.5 after ${MAX_RESETS} resets; boosting stops.`
					});
					break;
				}
				resets.push({ error, draws });
				weights = uniform();
				draws = weightedDraws(weights, n, random);
				continue;
			}
			const alpha = classifierImportance(error);
			const round: BoostRound = {
				round: r + 1,
				weights,
				draws,
				sample: sortSample(data, draws),
				stump,
				predictions,
				wrong,
				wrongWeight,
				error,
				alpha,
				factors: null,
				unnormalized: null,
				z: null,
				next: null,
				resets
			};
			if (!Number.isFinite(alpha)) {
				stopped = 'zero-error';
				diagnostics.push({
					severity: 'info',
					message: `Round ${r + 1} classifies every instance correctly (ε = 0), so α is infinite: boosting stops, and this classifier’s vote decides.`
				});
			} else {
				const factors = wrong.map((w) => Math.exp(w ? alpha : -alpha));
				const unnormalized = weights.map((w, j) => w * factors[j]);
				const z = unnormalized.reduce((s, w) => s + w, 0);
				round.factors = factors;
				round.unnormalized = unnormalized;
				round.z = z;
				round.next = unnormalized.map((w) => w / z);
				weights = round.next;
			}
			if (resets.length && options.samples)
				diagnostics.push({
					severity: 'info',
					message: `Round ${r + 1}: the given sample gave ε > 0.5, so the weights were reset and a new sample drawn.`
				});
			rounds.push(round);
			break;
		}
	}
	const alphas = rounds.map((r) => r.alpha);
	const votes = tallyVotes(
		data,
		rounds.map((r) => r.predictions),
		alphas
	);
	diagnostics.push(...tieDiagnostic(data, votes.ties));
	return { rounds, alphas, votes, stopped, diagnostics };
}
