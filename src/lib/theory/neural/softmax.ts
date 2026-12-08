/**
 * Multi-class output (Neural Networks, slides 11–13): one raw score (logit)
 * z per class, softmax(zᵢ) = e^zᵢ / Σⱼ e^zⱼ (Step 1: exponentiate; Step 2:
 * divide by the total), temperature T dividing the scores first (slide 12
 * notes), and the cross-entropy loss −ln(probability given to the correct
 * class) (slide 13, natural log).
 */
import type { Diagnostic } from '../diagnostics';

export const MAX_CLASSES = 10;
/** Largest |score| accepted. */
export const SCORE_LIMIT = 50;
export const MIN_TEMPERATURE = 0.1;
export const MAX_TEMPERATURE = 10;

/** The slide 11–12 example: raw scores for one image. */
export const SLIDE_SCORES: readonly { name: string; score: number }[] = [
	{ name: 'Cat', score: 2.0 },
	{ name: 'Dog', score: 1.0 },
	{ name: 'Truck', score: -1.0 }
];

export interface SoftmaxRow {
	score: number;
	/** z / T. */
	scaled: number;
	/** e^(z/T). */
	exp: number;
	probability: number;
}

export interface SoftmaxResult {
	rows: SoftmaxRow[];
	/** Σ e^(z/T). */
	total: number;
	temperature: number;
	/** Index of the largest score (the first on ties): the class softmax gives the most. */
	argmax: number;
}

/**
 * Softmax of the scores at temperature T (default 1). The probabilities are
 * computed with the largest score subtracted first, which leaves them
 * unchanged and avoids overflow; `exp` and `total` are the plain e^(z/T)
 * values the slide's table shows.
 */
export function softmax(scores: readonly number[], temperature = 1): SoftmaxResult {
	const T = temperature > 0 ? temperature : 1;
	const scaled = scores.map((z) => z / T);
	const top = scaled.length ? Math.max(...scaled) : 0;
	const shifted = scaled.map((s) => Math.exp(s - top));
	const sum = shifted.reduce((a, v) => a + v, 0);
	const exps = scaled.map((s) => Math.exp(s));
	let argmax = 0;
	scores.forEach((z, i) => {
		if (z > scores[argmax]) argmax = i;
	});
	return {
		rows: scores.map((score, i) => ({
			score,
			scaled: scaled[i],
			exp: exps[i],
			probability: shifted[i] / sum
		})),
		total: exps.reduce((a, v) => a + v, 0),
		temperature: T,
		argmax
	};
}

/** Cross-entropy loss −ln p for the probability p given to the correct class (∞ at p = 0). */
export function crossEntropy(p: number): number {
	if (!(p > 0)) return Infinity;
	return p >= 1 ? 0 : -Math.log(p);
}

/** Problems with typed scores and temperature. */
export function checkSoftmax(scores: readonly number[], temperature: number): Diagnostic[] {
	const out: Diagnostic[] = [];
	if (scores.length < 2)
		out.push({ severity: 'error', message: 'Softmax needs at least two classes.' });
	if (scores.length > MAX_CLASSES)
		out.push({ severity: 'error', message: `At most ${MAX_CLASSES} classes.` });
	if (scores.some((z) => !Number.isFinite(z) || Math.abs(z) > SCORE_LIMIT))
		out.push({
			severity: 'error',
			message: `Scores must be numbers between −${SCORE_LIMIT} and ${SCORE_LIMIT}.`
		});
	if (!(temperature >= MIN_TEMPERATURE && temperature <= MAX_TEMPERATURE))
		out.push({
			severity: 'error',
			message: `The temperature T must be between ${MIN_TEMPERATURE} and ${MAX_TEMPERATURE}.`
		});
	return out;
}
