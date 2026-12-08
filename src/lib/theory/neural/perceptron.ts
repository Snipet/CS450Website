/**
 * The perceptron learning rule (Neural Networks, slide 6): Predict
 * y′ = sgn(w·x + b), Compare y′ with the true label y, Nudge
 * w ← w + α(y − y′)x, looping over the training examples in passes called
 * epochs.
 *
 * Conventions where the slide is silent (the slide starts from random
 * weights and states no bias update, α, order, or stopping rule):
 * - The weights start at the values given (the tools default to 0).
 * - The bias is updated as a weight on the constant input 1 (slide 9:
 *   "1 = constant input that carries each neuron's bias"):
 *   b ← b + α(y − y′).
 * - Examples are visited in the order given in every epoch.
 * - Training stops after an epoch without mistakes (converged), when an
 *   epoch ends with the same weights and bias as an earlier epoch (the
 *   epochs from there on repeat forever), or at `maxEpochs`.
 * Labels are +1 and −1 and sgn(0) = −1, so (y − y′) is −2, 0, or +2.
 * Totals, weights, and the bias are cleaned of floating-point noise
 * (`cleanSum`), so a run with α = 0.1 is the run with α = 0.5 scaled.
 */
import type { Diagnostic } from '../diagnostics';
import { sgn } from './activation';
import type { LabeledPoint } from './boolean';
import { cleanSum } from './neuron';

export const DEFAULT_MAX_EPOCHS = 30;
export const MAX_EPOCHS = 200;
/** Smallest learning rate (weights are kept to nine decimals, see `cleanSum`). */
export const MIN_ALPHA = 0.001;
export const MAX_ALPHA = 10;

export interface PerceptronOptions {
	examples: readonly LabeledPoint[];
	/** Starting weights (one per input). */
	w: readonly number[];
	/** Starting bias. */
	b: number;
	/** Learning rate α, from MIN_ALPHA to MAX_ALPHA. */
	alpha: number;
	/** Epochs before giving up (default 30, at most 200). */
	maxEpochs?: number;
}

export interface PerceptronStep {
	/** 1-based epoch. */
	epoch: number;
	/** Index of the example in the training set. */
	example: number;
	x: readonly number[];
	y: 1 | -1;
	/** Weights and bias before this example. */
	w: number[];
	b: number;
	/** w·x + b. */
	total: number;
	/** y′ = sgn(total). */
	prediction: 1 | -1;
	/** y − y′ (−2, 0, or 2). */
	error: number;
	/** Weights and bias after the nudge (unchanged when y′ = y). */
	wAfter: number[];
	bAfter: number;
}

export interface PerceptronEpoch {
	epoch: number;
	mistakes: number;
	/** Steps of this epoch: [first, last]. */
	first: number;
	last: number;
	/** Weights and bias at the end of the epoch. */
	w: number[];
	b: number;
}

export type PerceptronStop = 'converged' | 'cycle' | 'limit';

export interface PerceptronRun {
	steps: PerceptronStep[];
	epochs: PerceptronEpoch[];
	stop: PerceptronStop;
	/**
	 * For a cycle: the earlier epoch whose end weights the last epoch ends with
	 * (0: the starting weights); the epochs after it repeat forever.
	 */
	repeats: number | null;
	/** Final weights and bias. */
	w: number[];
	b: number;
	alpha: number;
	diagnostics: Diagnostic[];
}

const same = (a: readonly number[], b: readonly number[]) =>
	a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-9);

/** Runs the learning rule; bad settings give diagnostics and no steps. */
export function trainPerceptron(options: PerceptronOptions): PerceptronRun {
	const { examples, alpha } = options;
	const diagnostics: Diagnostic[] = [];
	if (!(alpha >= MIN_ALPHA && alpha <= MAX_ALPHA))
		diagnostics.push({
			severity: 'error',
			message: `The learning rate α must be between ${MIN_ALPHA} and ${MAX_ALPHA}.`
		});
	if (!examples.length) diagnostics.push({ severity: 'error', message: 'No training examples.' });
	const n = options.w.length;
	if (examples.some((e) => e.x.length !== n))
		diagnostics.push({ severity: 'error', message: 'Every example needs one input per weight.' });
	if (![...options.w, options.b].every(Number.isFinite))
		diagnostics.push({ severity: 'error', message: 'The starting weights must be numbers.' });

	const run: PerceptronRun = {
		steps: [],
		epochs: [],
		stop: 'limit',
		repeats: null,
		w: [...options.w],
		b: options.b,
		alpha,
		diagnostics
	};
	if (diagnostics.length) return run;

	const maxEpochs = Math.max(
		1,
		Math.min(MAX_EPOCHS, Math.floor(options.maxEpochs ?? DEFAULT_MAX_EPOCHS))
	);
	let w = [...options.w];
	let b = options.b;
	for (let epoch = 1; epoch <= maxEpochs; epoch++) {
		const first = run.steps.length;
		let mistakes = 0;
		examples.forEach((ex, i) => {
			const total = cleanSum(ex.x.reduce((s, xi, k) => s + w[k] * xi, b));
			const prediction = sgn(total);
			const error = ex.y - prediction;
			const wAfter = error === 0 ? w : w.map((wk, k) => cleanSum(wk + alpha * error * ex.x[k]));
			const bAfter = error === 0 ? b : cleanSum(b + alpha * error);
			if (error !== 0) mistakes++;
			run.steps.push({
				epoch,
				example: i,
				x: ex.x,
				y: ex.y,
				w,
				b,
				total,
				prediction,
				error,
				wAfter,
				bAfter
			});
			w = wAfter;
			b = bAfter;
		});
		run.epochs.push({ epoch, mistakes, first, last: run.steps.length - 1, w, b });
		if (mistakes === 0) {
			run.stop = 'converged';
			break;
		}
		// Weights seen at the start (epoch 0) and at the end of each earlier epoch.
		const seen = [{ epoch: 0, w: options.w, b: options.b }, ...run.epochs.slice(0, -1)];
		const earlier = seen.find((e) => same([...e.w, e.b], [...w, b]));
		if (earlier) {
			run.stop = 'cycle';
			run.repeats = earlier.epoch;
			break;
		}
	}
	run.w = w;
	run.b = b;
	return run;
}
