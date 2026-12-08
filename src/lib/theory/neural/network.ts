/**
 * Multilayer networks and the forward pass (Neural Networks, slides 7–9):
 * every neuron weighs the outputs of the previous layer, adds its bias (a
 * weight on the constant input 1), and applies the layer's activation.
 *
 * The slide 9 trace rounds each hidden neuron's output to two decimals and
 * uses the rounded value in the next layer's sum (0.90×4.5 + 0.17×(−5.2) −
 * 2.0 = 1.166, printed 1.17); `forward(net, x, { round: 2 })` does the same.
 * Full precision gives a total of 1.1776 for the output; both give 0.76.
 */
import type { Citation } from '$lib/lectures';
import type { Diagnostic } from '../diagnostics';
import { activate, type ActivationId } from './activation';

export interface Layer {
	/** weights[j][i]: from input (or previous neuron) i to neuron j of this layer. */
	weights: number[][];
	biases: number[];
	activation: ActivationId;
	/** Neuron names ("H1", "H2", "O"); generated when missing. */
	names?: string[];
}

export interface Network {
	inputs: number;
	/** Input names ("x1", "x2"). */
	inputNames?: string[];
	layers: Layer[];
}

export interface NeuronTrace {
	layer: number;
	index: number;
	name: string;
	/** The values this neuron weighs (rounded outputs of the layer before, when rounding). */
	inputs: number[];
	weights: number[];
	bias: number;
	/** weights[i] × inputs[i]. */
	products: number[];
	/** Σ products + bias. */
	total: number;
	/** The activation of the total, unrounded. */
	output: number;
	/** The value passed on to the next layer (rounded when rounding). */
	passed: number;
}

export interface ForwardTrace {
	input: number[];
	/** One list of neuron traces per layer. */
	layers: NeuronTrace[][];
	/** The output layer's unrounded outputs. */
	output: number[];
}

/** Rounds to `digits` decimals, halves away from zero. */
export function roundTo(v: number, digits: number): number {
	const f = 10 ** digits;
	const r = Math.round(Math.abs(v) * f + 1e-9) / f;
	return v < 0 ? -r : r;
}

/** Neuron names: "H1", "H2" in one hidden layer; "H1.1" … with several; the last layer "O" or "O1" …. */
export function neuronName(net: Network, layer: number, index: number): string {
	const given = net.layers[layer]?.names?.[index];
	if (given) return given;
	const last = layer === net.layers.length - 1;
	const count = net.layers[layer]?.weights.length ?? 0;
	if (last) return count === 1 ? 'O' : `O${index + 1}`;
	const hidden = net.layers.length - 1;
	return hidden === 1 ? `H${index + 1}` : `H${layer + 1}.${index + 1}`;
}

export function inputName(net: Network, index: number): string {
	return net.inputNames?.[index] ?? `x${index + 1}`;
}

/** Runs the network on x, neuron by neuron, layer by layer. */
export function forward(
	net: Network,
	x: readonly number[],
	options: { round?: number | null } = {}
): ForwardTrace {
	const digits = options.round ?? null;
	let values = net.inputs ? Array.from({ length: net.inputs }, (_, i) => x[i] ?? 0) : [];
	const layers: NeuronTrace[][] = [];
	net.layers.forEach((layer, l) => {
		const traces = layer.weights.map((ws, j) => {
			const products = ws.map((w, i) => w * (values[i] ?? 0));
			const total = products.reduce((s, p) => s + p, 0) + layer.biases[j];
			const output = activate(layer.activation, total);
			const passed = digits === null ? output : roundTo(output, digits);
			return {
				layer: l,
				index: j,
				name: neuronName(net, l, j),
				inputs: values,
				weights: ws,
				bias: layer.biases[j],
				products,
				total,
				output,
				passed
			};
		});
		layers.push(traces);
		values = traces.map((t) => t.passed);
	});
	return {
		input: Array.from({ length: net.inputs }, (_, i) => x[i] ?? 0),
		layers,
		output: layers.length ? layers[layers.length - 1].map((t) => t.output) : []
	};
}

/** The slide 9 network: 2 inputs, 2 sigmoid hidden neurons, 1 sigmoid output. */
export const XOR_NETWORK: Network = {
	inputs: 2,
	inputNames: ['x1', 'x2'],
	layers: [
		{
			weights: [
				[3.7, 3.7],
				[2.9, 2.9]
			],
			biases: [-1.5, -4.5],
			activation: 'sigmoid',
			names: ['H1', 'H2']
		},
		{ weights: [[4.5, -5.2]], biases: [-2.0], activation: 'sigmoid', names: ['O'] }
	]
};

export const XOR_NETWORK_CITE: Citation = { deck: 'neural-nets', slide: 9 };

/** The same network with every layer's activation replaced. */
export function withActivation(net: Network, activation: ActivationId): Network {
	return { ...net, layers: net.layers.map((l) => ({ ...l, activation })) };
}

/** Layer sizes from the inputs to the output: [2, 2, 1] for the slide 9 network. */
export function layerSizes(net: Network): number[] {
	return [net.inputs, ...net.layers.map((l) => l.weights.length)];
}

/**
 * Weights (lines between layers) and biases of a fully connected network
 * with these layer sizes: 3-4-4-1 has 3×4 + 4×4 + 4×1 = 32 weights (slide 7
 * notes) and 4 + 4 + 1 = 9 biases.
 */
export function parameterCount(sizes: readonly number[]): {
	weights: number;
	biases: number;
	terms: [number, number][];
} {
	const terms: [number, number][] = [];
	for (let i = 1; i < sizes.length; i++) terms.push([sizes[i - 1], sizes[i]]);
	return {
		weights: terms.reduce((s, [a, b]) => s + a * b, 0),
		biases: sizes.slice(1).reduce((s, n) => s + n, 0),
		terms
	};
}

export const MAX_LAYER_SIZE = 12;
export const MAX_LAYERS = 8;

/**
 * Parses layer sizes typed as numbers separated by spaces, commas, dashes, or
 * "x": "3 4 4 1", "3-4-4-1". At least two layers (inputs and outputs), each 1
 * to 12 neurons, at most 8 layers.
 */
export function parseLayerSizes(text: string): {
	sizes: number[] | null;
	diagnostics: Diagnostic[];
} {
	const parts = text
		.trim()
		.split(/[\s,x×–-]+/i)
		.filter(Boolean);
	const diagnostics: Diagnostic[] = [];
	if (parts.length < 2)
		diagnostics.push({
			severity: 'error',
			message: 'Give at least two layer sizes: the inputs and the outputs, e.g. 3 4 4 1.'
		});
	else if (parts.length > MAX_LAYERS)
		diagnostics.push({ severity: 'error', message: `At most ${MAX_LAYERS} layers.` });
	const sizes = parts.map(Number);
	if (parts.some((p, i) => !/^\d+$/.test(p) || sizes[i] < 1 || sizes[i] > MAX_LAYER_SIZE))
		diagnostics.push({
			severity: 'error',
			message: `Layer sizes are whole numbers from 1 to ${MAX_LAYER_SIZE}.`
		});
	return { sizes: diagnostics.length ? null : sizes, diagnostics };
}

/**
 * The single layer a network computes when no layer has an activation
 * (slide 8: "Without an activation function, stacked layers collapse into one
 * weighted sum"): W = W_L ⋯ W_1 and b = W_L(⋯(W_2 b_1 + b_2)⋯) + b_L. Null
 * when some layer is not linear.
 */
export function collapseLinear(net: Network): { weights: number[][]; biases: number[] } | null {
	if (!net.layers.length || net.layers.some((l) => l.activation !== 'linear')) return null;
	// Start from the identity map on the inputs.
	let W: number[][] = Array.from({ length: net.inputs }, (_, i) =>
		Array.from({ length: net.inputs }, (_, k) => (i === k ? 1 : 0))
	);
	let b: number[] = Array.from({ length: net.inputs }, () => 0);
	for (const layer of net.layers) {
		W = layer.weights.map((row) =>
			Array.from({ length: net.inputs }, (_, k) => row.reduce((s, w, i) => s + w * W[i][k], 0))
		);
		b = layer.weights.map((row, j) => row.reduce((s, w, i) => s + w * b[i], 0) + layer.biases[j]);
	}
	return { weights: W, biases: b };
}

/** Problems with a network's numbers: wrong shapes, values that are not finite or beyond `limit`. */
export function checkNetwork(net: Network, limit = 1000): Diagnostic[] {
	const out: Diagnostic[] = [];
	let width = net.inputs;
	for (const [l, layer] of net.layers.entries()) {
		if (
			layer.biases.length !== layer.weights.length ||
			layer.weights.some((r) => r.length !== width)
		)
			out.push({ severity: 'error', message: `Layer ${l + 1} has the wrong number of weights.` });
		width = layer.weights.length;
	}
	const values = net.layers.flatMap((l) => [...l.weights.flat(), ...l.biases]);
	if (values.some((v) => !Number.isFinite(v) || Math.abs(v) > limit))
		out.push({
			severity: 'error',
			message: `Weights and biases must be numbers between −${limit} and ${limit}.`
		});
	return out;
}
