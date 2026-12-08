/**
 * Gradient descent on one weight (Neural Networks, slide 14): the toy loss
 * loss = w², gradient 2w, and the update w ← w − α · gradient. The slide's
 * chart starts at w = −2.5 with α = 0.15 (slide notes), so every step
 * multiplies w by 1 − 2α = 0.7: −2.5, −1.75, −1.225, −0.8575, −0.60025,
 * −0.420175 (its six dots).
 *
 * And the stochastic gradient descent vocabulary of slide 16: a batch is one
 * weight update, an epoch one full pass through the training set.
 */
import type { Diagnostic } from '../diagnostics';

/** The slide 14 example. */
export const SLIDE_START = -2.5;
export const SLIDE_ALPHA = 0.15;
/** The chart's six dots: the start and five steps. */
export const SLIDE_STEPS = 5;

export const MAX_STEPS = 100;
export const MAX_START = 10;
export const MAX_ALPHA_1D = 2;

export const lossW2 = (w: number): number => w * w;
export const gradientW2 = (w: number): number => 2 * w;

export interface DescentPoint {
	step: number;
	w: number;
	loss: number;
	/** The gradient 2w at this w. */
	gradient: number;
}

/**
 * How the steps behave for loss = w²: each step multiplies w by 1 − 2α.
 * - 'stuck': α = 0, w never moves;
 * - 'crawls': 0 < 1 − 2α < 1 and α is small (≤ 0.05): tiny steps;
 * - 'converges': 0 < 1 − 2α < 1, straight downhill;
 * - 'one-step': α = 0.5 lands on the minimum at once;
 * - 'oscillates': −1 < 1 − 2α < 0: overshoots, back and forth, but closer each time;
 * - 'bounces': α = 1, w flips between −w and w forever;
 * - 'diverges': α > 1, each overshoot is bigger than the last.
 */
export type DescentBehavior =
	'stuck' | 'crawls' | 'converges' | 'one-step' | 'oscillates' | 'bounces' | 'diverges';

/** Largest α counted as "too small, crawls". */
export const CRAWL_ALPHA = 0.05;

export function descentBehavior(alpha: number): DescentBehavior {
	const eps = 1e-12;
	if (Math.abs(alpha) < eps) return 'stuck';
	if (alpha < 0) return 'diverges'; // steps uphill
	if (Math.abs(alpha - 0.5) < eps) return 'one-step';
	if (Math.abs(alpha - 1) < eps) return 'bounces';
	if (alpha > 1) return 'diverges';
	if (alpha > 0.5) return 'oscillates';
	return alpha <= CRAWL_ALPHA ? 'crawls' : 'converges';
}

/** w after each of `steps` updates from `start` (step 0 is the start). */
export function gradientDescent1D(start: number, alpha: number, steps: number): DescentPoint[] {
	const n = Math.max(0, Math.min(MAX_STEPS, Math.floor(steps)));
	const out: DescentPoint[] = [];
	let w = start;
	for (let step = 0; step <= n; step++) {
		out.push({ step, w, loss: lossW2(w), gradient: gradientW2(w) });
		w = w - alpha * gradientW2(w);
	}
	return out;
}

/** Problems with typed settings for the 1-D example. */
export function checkDescent(start: number, alpha: number, steps: number): Diagnostic[] {
	const out: Diagnostic[] = [];
	if (!Number.isFinite(start) || Math.abs(start) > MAX_START)
		out.push({
			severity: 'error',
			message: `The start w must be between −${MAX_START} and ${MAX_START}.`
		});
	if (!Number.isFinite(alpha) || alpha < 0 || alpha > MAX_ALPHA_1D)
		out.push({
			severity: 'error',
			message: `The learning rate α must be between 0 and ${MAX_ALPHA_1D}.`
		});
	if (!Number.isInteger(steps) || steps < 1 || steps > MAX_STEPS)
		out.push({ severity: 'error', message: `Steps: a whole number from 1 to ${MAX_STEPS}.` });
	return out;
}

export interface SgdCounts {
	/** Weight updates in one epoch: ⌈examples / batch size⌉. */
	updatesPerEpoch: number;
	/** Size of the last batch of an epoch (smaller when the batch size does not divide the examples). */
	lastBatch: number;
	totalUpdates: number;
	/** Examples looked at over all epochs. */
	examplesSeen: number;
}

/** Updates per epoch and in total for mini-batch training (slide 16). */
export function sgdCounts(examples: number, batchSize: number, epochs: number): SgdCounts {
	const n = Math.max(0, Math.floor(examples));
	const b = Math.max(1, Math.min(Math.floor(batchSize), Math.max(1, n)));
	const e = Math.max(0, Math.floor(epochs));
	const updatesPerEpoch = n ? Math.ceil(n / b) : 0;
	return {
		updatesPerEpoch,
		lastBatch: n ? n - (updatesPerEpoch - 1) * b : 0,
		totalUpdates: updatesPerEpoch * e,
		examplesSeen: n * e
	};
}
