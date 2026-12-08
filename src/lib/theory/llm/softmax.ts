/**
 * Softmax with temperature and the cross-entropy loss (Large Language Models
 * slides 30, 34, 65; the same softmax as the Neural Networks deck):
 *
 *   p_i = e^{z_i/T} / Σ_j e^{z_j/T}        Loss = −ln(p)
 *
 * The slides call the z_i "scores" (never "logits"). The log is natural.
 */

/** Smallest and largest temperature the tools accept (T → 0 is greedy decoding). */
export const MIN_TEMPERATURE = 0.05;
export const MAX_TEMPERATURE = 10;

export interface SoftmaxDetail {
	/** The scores divided by T. */
	scaled: number[];
	/** e^(score / T) as written on the slides (may be Infinity for huge scores; 0 for −∞). */
	exps: number[];
	/** Σ exps (may be Infinity). */
	total: number;
	/** The probabilities, computed stably (they always sum to 1). */
	probs: number[];
}

/**
 * Softmax of `scores` at temperature `T` (default 1), with the intermediate
 * values the slides show. A score of −∞ (a masked or impossible token) gets
 * probability 0. When every score is −∞ the probabilities are all 0.
 * Probabilities are computed with the largest score subtracted first, so
 * they stay exact for large scores.
 */
export function softmaxDetail(scores: readonly number[], T = 1): SoftmaxDetail {
	if (!(T > 0)) throw new RangeError(`temperature must be positive, got ${T}`);
	const scaled = scores.map((z) => z / T);
	const exps = scaled.map((z) => Math.exp(z));
	const total = exps.reduce((a, b) => a + b, 0);
	const finite = scaled.filter((z) => z !== -Infinity);
	if (finite.length === 0) return { scaled, exps, total, probs: scores.map(() => 0) };
	const max = Math.max(...finite);
	const shifted = scaled.map((z) => (z === -Infinity ? 0 : Math.exp(z - max)));
	const sum = shifted.reduce((a, b) => a + b, 0);
	return { scaled, exps, total, probs: shifted.map((e) => e / sum) };
}

/** Softmax of `scores` at temperature `T` (default 1). */
export function softmax(scores: readonly number[], T = 1): number[] {
	return softmaxDetail(scores, T).probs;
}

/**
 * Probabilities at temperature T. The scores are taken as ln p (any constant
 * shift gives the same softmax), so T = 1 returns `probs` unchanged and
 * other temperatures give p^(1/T) renormalized. Zero stays zero.
 */
export function withTemperature(probs: readonly number[], T: number): number[] {
	return softmax(
		probs.map((p) => (p > 0 ? Math.log(p) : -Infinity)),
		T
	);
}

/** Index of the largest value; ties go to the first. −1 for an empty list. */
export function argmax(values: readonly number[]): number {
	let best = -1;
	for (let i = 0; i < values.length; i++) if (best < 0 || values[i] > values[best]) best = i;
	return best;
}

/**
 * Cross-entropy loss for one prediction: −ln(p), where p is the probability
 * the model gave the true next token (slide 30). p = 0 gives ∞.
 */
export function crossEntropy(p: number): number {
	if (!(p >= 0 && p <= 1)) throw new RangeError(`probability out of range: ${p}`);
	return p === 0 ? Infinity : p === 1 ? 0 : -Math.log(p);
}
