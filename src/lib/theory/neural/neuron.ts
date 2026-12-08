/**
 * A single neuron (Neural Networks, slide 3): each input times its weight,
 * the sum w·x, plus the bias b, through an activation:
 * Output = sgn(w·x + b) for the perceptron, sigmoid or ReLU otherwise.
 */
import type { Diagnostic } from '../diagnostics';
import { activate, slope, type ActivationId } from './activation';

/** Most inputs a neuron in the tools takes. */
export const MAX_INPUTS = 6;
/** Largest |value| accepted for an input, weight, or bias. */
export const NEURON_VALUE_LIMIT = 1000;

export interface Neuron {
	/** Weights w1 … wn. */
	w: readonly number[];
	/** Bias b ("how easily the neuron fires"). */
	b: number;
	activation: ActivationId;
}

export interface NeuronResult {
	/** wᵢ × xᵢ for each input. */
	products: number[];
	/** w·x = w1x1 + … + wnxn. */
	dot: number;
	/** The total w·x + b. */
	total: number;
	/** The activation of the total. */
	output: number;
	/** The activation's slope at the total. */
	slope: number;
}

/**
 * A sum of decimals with floating-point noise removed, rounded to nine
 * decimal places: 0.1×1 + 0.2×1 − 0.3 is 5.6 × 10⁻¹⁷ in floating point, but
 * the total is 0, and sgn(0) = −1 (slide 3). Values of a million or more are
 * returned unchanged; −0 becomes 0.
 */
export function cleanSum(v: number): number {
	if (!Number.isFinite(v) || Math.abs(v) >= 1e6) return v;
	return Math.round(v * 1e9) / 1e9 + 0;
}

/**
 * The neuron's output on inputs x (as many as weights; missing inputs count
 * as 0). Products and sums are cleaned with `cleanSum`, so a total that is 0
 * in decimals is exactly 0.
 */
export function neuronOutput(neuron: Neuron, x: readonly number[]): NeuronResult {
	const products = neuron.w.map((w, i) => cleanSum(w * (x[i] ?? 0)));
	const dot = cleanSum(products.reduce((s, p) => s + p, 0));
	const total = cleanSum(dot + neuron.b);
	return {
		products,
		dot,
		total,
		output: activate(neuron.activation, total),
		slope: slope(neuron.activation, total)
	};
}

/**
 * Problems with a typed neuron: different numbers of inputs and weights, no
 * inputs or too many, numbers that are not finite or beyond the limit.
 */
export function checkNeuron(neuron: Neuron, x: readonly number[]): Diagnostic[] {
	const out: Diagnostic[] = [];
	if (neuron.w.length === 0) out.push({ severity: 'error', message: 'The neuron has no inputs.' });
	if (neuron.w.length > MAX_INPUTS)
		out.push({ severity: 'error', message: `At most ${MAX_INPUTS} inputs.` });
	if (x.length !== neuron.w.length)
		out.push({
			severity: 'error',
			message: `${x.length} inputs but ${neuron.w.length} weights: each input needs one weight.`
		});
	const bad = (v: number) => !Number.isFinite(v) || Math.abs(v) > NEURON_VALUE_LIMIT;
	if ([...x, ...neuron.w, neuron.b].some(bad))
		out.push({
			severity: 'error',
			message: `Inputs, weights, and the bias must be numbers between −${NEURON_VALUE_LIMIT} and ${NEURON_VALUE_LIMIT}.`
		});
	return out;
}
