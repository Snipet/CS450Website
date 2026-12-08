/**
 * Training a small network with backpropagation and (stochastic) gradient
 * descent (Neural Networks, slides 13–16): a forward pass computes the
 * prediction and the loss, a backward pass sends the blame back and gets
 * every weight's gradient (the chain rule), and each batch moves every weight
 * a step downhill, w ← w − α · gradient.
 *
 * Choices where the slides are silent:
 * - Two classes: one sigmoid output neuron gives P(class 1), as in the slide 9
 *   network. Three or more: one output neuron per class and a softmax
 *   (slides 11–12). Either way the loss is the cross-entropy
 *   −ln(probability given to the correct class) (slide 13), averaged over the
 *   examples of a batch; the training loss of an epoch is its average over
 *   the whole training set after the epoch.
 * - Weights start random (slide 6) from a seed: uniform in ±√(6/(fan-in +
 *   fan-out)) for sigmoid and linear layers, ±√(6/fan-in) for ReLU layers;
 *   biases start at 0.
 * - Every epoch visits the examples in a new random order (seeded) and cuts
 *   it into batches of the batch size; the last batch of an epoch may be
 *   smaller. One weight update per batch.
 * - Hidden layers share one activation; the slope of ReLU at 0 is taken as 0.
 */
import type { Diagnostic } from '../diagnostics';
import { activate, sigmoid, slope, type ActivationId } from './activation';
import type { DataPoint } from './datasets';
import { seededRandom, shuffled, uniform } from './random';

export interface MlpShape {
	inputs: number;
	/** Neurons in each hidden layer (none: a single layer of output neurons). */
	hidden: readonly number[];
	/** Number of classes (2 or more); 2 classes use one sigmoid output neuron. */
	classes: number;
	/** Activation of the hidden layers. */
	activation: ActivationId;
}

export interface MlpLayer {
	/** weights[j][i]: from neuron i of the layer before (or input i) to neuron j. */
	weights: number[][];
	biases: number[];
}

export type MlpParams = MlpLayer[];

/** Neurons per layer after the inputs: the hidden sizes, then 1 (two classes) or one per class. */
export function layerWidths(shape: MlpShape): number[] {
	return [...shape.hidden, shape.classes <= 2 ? 1 : shape.classes];
}

/** Number of weights plus biases. */
export function paramCount(shape: MlpShape): number {
	let prev = shape.inputs;
	let n = 0;
	for (const w of layerWidths(shape)) {
		n += w * prev + w;
		prev = w;
	}
	return n;
}

/** Random starting weights (see the module comment) from a seed. */
export function initParams(shape: MlpShape, seed: number): MlpParams {
	const rand = seededRandom(seed);
	const widths = layerWidths(shape);
	let prev = shape.inputs;
	return widths.map((width, l) => {
		const hidden = l < widths.length - 1;
		const relu = hidden && shape.activation === 'relu';
		const r = relu ? Math.sqrt(6 / prev) : Math.sqrt(6 / (prev + width));
		const layer = {
			weights: Array.from({ length: width }, () =>
				Array.from({ length: prev }, () => uniform(rand, -r, r))
			),
			biases: Array.from({ length: width }, () => 0)
		};
		prev = width;
		return layer;
	});
}

export interface MlpForward {
	/** Totals (weighted sum + bias) per layer. */
	totals: number[][];
	/** Outputs per layer; outputs[0] are the inputs. */
	outputs: number[][];
	/** Class probabilities. */
	probs: number[];
}

function softmaxOf(z: readonly number[]): number[] {
	const top = Math.max(...z);
	const e = z.map((v) => Math.exp(v - top));
	const s = e.reduce((a, v) => a + v, 0);
	return e.map((v) => v / s);
}

/** Forward pass: each layer's totals and outputs, and the class probabilities. */
export function forwardMlp(shape: MlpShape, params: MlpParams, x: readonly number[]): MlpForward {
	const totals: number[][] = [];
	const outputs: number[][] = [Array.from({ length: shape.inputs }, (_, i) => x[i] ?? 0)];
	const last = params.length - 1;
	params.forEach((layer, l) => {
		const input = outputs[l];
		const z = layer.weights.map((ws, j) => {
			let s = layer.biases[j];
			for (let i = 0; i < ws.length; i++) s += ws[i] * input[i];
			return s;
		});
		totals.push(z);
		if (l < last) outputs.push(z.map((v) => activate(shape.activation, v)));
		else if (z.length === 1) outputs.push([sigmoid(z[0])]);
		else outputs.push(softmaxOf(z));
	});
	const out = outputs[outputs.length - 1];
	const probs = out.length === 1 ? [1 - out[0], out[0]] : out;
	return { totals, outputs, probs };
}

/** −ln(probability of the correct class), computed from the output totals without rounding to 0. */
export function lossOf(totals: ArrayLike<number>, label: number): number {
	if (totals.length === 1) {
		// −ln σ(z) = ln(1 + e^−z); −ln(1 − σ(z)) = ln(1 + e^z).
		const z = label === 1 ? totals[0] : -totals[0];
		return z > 0 ? Math.log1p(Math.exp(-z)) : -z + Math.log1p(Math.exp(z));
	}
	let top = -Infinity;
	for (let i = 0; i < totals.length; i++) top = Math.max(top, totals[i]);
	let sum = 0;
	for (let i = 0; i < totals.length; i++) sum += Math.exp(totals[i] - top);
	return top + Math.log(sum) - totals[label];
}

export interface MlpBackward extends MlpForward {
	loss: number;
	/** ∂loss/∂total of every neuron, per layer: the blame sent back. */
	deltas: number[][];
	/** ∂loss/∂weight, shaped like the weights. */
	weightGrads: number[][][];
	biasGrads: number[][];
}

/** Forward pass, loss, and backward pass for one example. */
export function backwardMlp(
	shape: MlpShape,
	params: MlpParams,
	x: readonly number[],
	label: number
): MlpBackward {
	const f = forwardMlp(shape, params, x);
	const last = params.length - 1;
	const deltas: number[][] = Array.from({ length: params.length }, () => []);
	// Output: sigmoid or softmax with cross-entropy gives δ = p − y.
	const out = f.outputs[last + 1];
	deltas[last] =
		out.length === 1
			? [out[0] - (label === 1 ? 1 : 0)]
			: out.map((p, j) => p - (j === label ? 1 : 0));
	for (let l = last - 1; l >= 0; l--) {
		const next = params[l + 1];
		deltas[l] = f.totals[l].map((z, i) => {
			let s = 0;
			for (let j = 0; j < next.weights.length; j++) s += next.weights[j][i] * deltas[l + 1][j];
			return s * slope(shape.activation, z);
		});
	}
	const weightGrads = params.map((layer, l) =>
		layer.weights.map((ws, j) => ws.map((_, i) => deltas[l][j] * f.outputs[l][i]))
	);
	return {
		...f,
		loss: lossOf(f.totals[last], label),
		deltas,
		weightGrads,
		biasGrads: deltas.map((d) => [...d])
	};
}

/** Class probabilities for a point. */
export function predict(shape: MlpShape, params: MlpParams, x: readonly number[]): number[] {
	return forwardMlp(shape, params, x).probs;
}

/** Index of the most probable class (the first on ties). */
export function predictClass(shape: MlpShape, params: MlpParams, x: readonly number[]): number {
	const p = predict(shape, params, x);
	let best = 0;
	for (let i = 1; i < p.length; i++) if (p[i] > p[best]) best = i;
	return best;
}

/** Average loss and fraction of points classified correctly. */
export function evaluateMlp(
	shape: MlpShape,
	params: MlpParams,
	points: readonly DataPoint[]
): { loss: number; accuracy: number; correct: number } {
	if (!points.length) return { loss: 0, accuracy: 0, correct: 0 };
	let loss = 0;
	let correct = 0;
	for (const p of points) {
		const f = forwardMlp(shape, params, p.x);
		loss += lossOf(f.totals[f.totals.length - 1], p.label);
		let best = 0;
		for (let i = 1; i < f.probs.length; i++) if (f.probs[i] > f.probs[best]) best = i;
		if (best === p.label) correct++;
	}
	return { loss: loss / points.length, accuracy: correct / points.length, correct };
}

export const MAX_TRAIN_EPOCHS = 5000;
export const MAX_HIDDEN_LAYERS = 3;
export const MAX_HIDDEN_WIDTH = 8;
export const MIN_LEARNING_RATE = 0.0001;
export const MAX_LEARNING_RATE = 100;
/** Work limit for one run: epochs × examples × parameters. */
export const TRAIN_BUDGET = 1e7;
/** Most snapshots of the weights kept for stepping through a run. */
export const MAX_FRAMES = 200;

export interface TrainOptions {
	/** Learning rate α. */
	alpha: number;
	/** Examples per weight update (1 to the number of examples). */
	batchSize: number;
	epochs: number;
	/** Seed for the starting weights and the batch order. */
	seed: number;
}

export interface TrainFrame {
	epoch: number;
	params: MlpParams;
	loss: number;
	accuracy: number;
}

export interface TrainingRun {
	shape: MlpShape;
	/** Training loss before training (index 0) and after each epoch. */
	losses: number[];
	accuracies: number[];
	/** Weight snapshots: epoch 0, then evenly spaced epochs, always the last. */
	frames: TrainFrame[];
	batchSize: number;
	updatesPerEpoch: number;
	/** Epochs actually run. */
	epochs: number;
	/** Why training ended before the requested epochs. */
	stopped: 'diverged' | 'budget' | null;
	diagnostics: Diagnostic[];
}

/** Problems with a network shape or training settings. */
export function checkTraining(
	shape: MlpShape,
	points: readonly DataPoint[],
	options: TrainOptions
): Diagnostic[] {
	const out: Diagnostic[] = [];
	const error = (message: string) => out.push({ severity: 'error', message });
	if (shape.hidden.length > MAX_HIDDEN_LAYERS) error(`At most ${MAX_HIDDEN_LAYERS} hidden layers.`);
	if (shape.hidden.some((n) => !Number.isInteger(n) || n < 1 || n > MAX_HIDDEN_WIDTH))
		error(`Hidden layers have 1 to ${MAX_HIDDEN_WIDTH} neurons.`);
	if (!Number.isInteger(shape.classes) || shape.classes < 2)
		error('The data needs two classes or more.');
	if (!points.length) error('No training examples.');
	if (points.some((p) => p.label < 0 || p.label >= shape.classes || p.x.length !== shape.inputs))
		error(
			'Every example needs one value per input and a class number below the number of classes.'
		);
	if (!(options.alpha >= MIN_LEARNING_RATE && options.alpha <= MAX_LEARNING_RATE))
		error(`The learning rate α must be between ${MIN_LEARNING_RATE} and ${MAX_LEARNING_RATE}.`);
	if (
		!Number.isInteger(options.batchSize) ||
		options.batchSize < 1 ||
		options.batchSize > Math.max(1, points.length)
	)
		error(`The batch size must be a whole number from 1 to ${points.length}.`);
	if (!Number.isInteger(options.epochs) || options.epochs < 1 || options.epochs > MAX_TRAIN_EPOCHS)
		error(`Epochs: a whole number from 1 to ${MAX_TRAIN_EPOCHS}.`);
	return out;
}

/** The epochs kept as frames: 0, evenly spaced ones, and the last. */
export function frameEpochs(epochs: number, max = MAX_FRAMES): number[] {
	if (epochs <= max) return Array.from({ length: epochs + 1 }, (_, i) => i);
	const every = Math.ceil(epochs / (max - 1));
	const out: number[] = [];
	for (let e = 0; e < epochs; e += every) out.push(e);
	out.push(epochs);
	return out;
}

/** Flat buffers for fast training: weights row by row (neuron j, input i at j·in + i). */
interface FlatNet {
	sizes: number[];
	w: Float64Array[];
	b: Float64Array[];
	gw: Float64Array[];
	gb: Float64Array[];
	z: Float64Array[];
	a: Float64Array[];
	d: Float64Array[];
}

function flatten(shape: MlpShape, params: MlpParams): FlatNet {
	const sizes = [shape.inputs, ...layerWidths(shape)];
	const L = params.length;
	const net: FlatNet = { sizes, w: [], b: [], gw: [], gb: [], z: [], a: [], d: [] };
	net.a.push(new Float64Array(sizes[0]));
	for (let l = 0; l < L; l++) {
		const inN = sizes[l];
		const outN = sizes[l + 1];
		const w = new Float64Array(inN * outN);
		params[l].weights.forEach((row, j) => row.forEach((v, i) => (w[j * inN + i] = v)));
		net.w.push(w);
		net.b.push(Float64Array.from(params[l].biases));
		net.gw.push(new Float64Array(inN * outN));
		net.gb.push(new Float64Array(outN));
		net.z.push(new Float64Array(outN));
		net.a.push(new Float64Array(outN));
		net.d.push(new Float64Array(outN));
	}
	return net;
}

function unflatten(net: FlatNet): MlpParams {
	return net.w.map((w, l) => {
		const inN = net.sizes[l];
		const outN = net.sizes[l + 1];
		return {
			weights: Array.from({ length: outN }, (_, j) =>
				Array.from(w.subarray(j * inN, (j + 1) * inN))
			),
			biases: Array.from(net.b[l])
		};
	});
}

/** Forward pass into the buffers; returns the loss for `label`. */
function flatForward(net: FlatNet, act: ActivationId, x: readonly number[], label: number): number {
	const L = net.w.length;
	const a0 = net.a[0];
	for (let i = 0; i < a0.length; i++) a0[i] = x[i];
	for (let l = 0; l < L; l++) {
		const inN = net.sizes[l];
		const outN = net.sizes[l + 1];
		const w = net.w[l];
		const prev = net.a[l];
		const z = net.z[l];
		const a = net.a[l + 1];
		for (let j = 0; j < outN; j++) {
			let s = net.b[l][j];
			const o = j * inN;
			for (let i = 0; i < inN; i++) s += w[o + i] * prev[i];
			z[j] = s;
		}
		if (l < L - 1) for (let j = 0; j < outN; j++) a[j] = activate(act, z[j]);
		else if (outN === 1) a[0] = sigmoid(z[0]);
		else {
			let top = -Infinity;
			for (let j = 0; j < outN; j++) top = Math.max(top, z[j]);
			let sum = 0;
			for (let j = 0; j < outN; j++) sum += a[j] = Math.exp(z[j] - top);
			for (let j = 0; j < outN; j++) a[j] /= sum;
		}
	}
	return lossOf(net.z[L - 1], label);
}

/** Adds this example's gradients to the accumulators (after flatForward). */
function flatBackward(net: FlatNet, act: ActivationId, label: number): void {
	const L = net.w.length;
	const out = net.a[L];
	const dl = net.d[L - 1];
	if (out.length === 1) dl[0] = out[0] - (label === 1 ? 1 : 0);
	else for (let j = 0; j < out.length; j++) dl[j] = out[j] - (j === label ? 1 : 0);
	for (let l = L - 1; l >= 0; l--) {
		const inN = net.sizes[l];
		const outN = net.sizes[l + 1];
		const d = net.d[l];
		const prev = net.a[l];
		const gw = net.gw[l];
		const gb = net.gb[l];
		for (let j = 0; j < outN; j++) {
			const dj = d[j];
			gb[j] += dj;
			const o = j * inN;
			for (let i = 0; i < inN; i++) gw[o + i] += dj * prev[i];
		}
		if (l > 0) {
			const w = net.w[l];
			const dPrev = net.d[l - 1];
			const zPrev = net.z[l - 1];
			for (let i = 0; i < inN; i++) {
				let s = 0;
				for (let j = 0; j < outN; j++) s += w[j * inN + i] * d[j];
				dPrev[i] = s * slope(act, zPrev[i]);
			}
		}
	}
}

function flatEvaluate(
	net: FlatNet,
	act: ActivationId,
	points: readonly DataPoint[]
): { loss: number; accuracy: number } {
	let loss = 0;
	let correct = 0;
	const L = net.w.length;
	for (const p of points) {
		loss += flatForward(net, act, p.x, p.label);
		const out = net.a[L];
		const predicted = out.length === 1 ? (out[0] > 0.5 ? 1 : 0) : out.indexOf(Math.max(...out));
		if (predicted === p.label) correct++;
	}
	return { loss: loss / points.length, accuracy: correct / points.length };
}

const flatFinite = (net: FlatNet) =>
	net.w.every((w) => w.every(Number.isFinite)) && net.b.every((b) => b.every(Number.isFinite));

/**
 * Trains the network from seeded random weights with mini-batch gradient
 * descent. Runs at most TRAIN_BUDGET work (fewer epochs with a warning) and
 * stops when the weights stop being finite numbers (a learning rate far too
 * big), keeping the last finite weights.
 */
export function trainMlp(
	shape: MlpShape,
	points: readonly DataPoint[],
	options: TrainOptions
): TrainingRun {
	const diagnostics = checkTraining(shape, points, options);
	const n = points.length;
	const batchSize = Math.max(1, Math.min(n, Math.floor(options.batchSize) || 1));
	const run: TrainingRun = {
		shape,
		losses: [],
		accuracies: [],
		frames: [],
		batchSize,
		updatesPerEpoch: n ? Math.ceil(n / batchSize) : 0,
		epochs: 0,
		stopped: null,
		diagnostics
	};
	if (diagnostics.some((d) => d.severity === 'error')) return run;

	const budgetEpochs = Math.max(1, Math.floor(TRAIN_BUDGET / (n * paramCount(shape))));
	let epochs = options.epochs;
	if (epochs > budgetEpochs) {
		epochs = budgetEpochs;
		run.stopped = 'budget';
		diagnostics.push({
			severity: 'warning',
			message: `Training stops after ${budgetEpochs.toLocaleString('en-US')} epochs, the work limit for this many examples and weights.`
		});
	}
	const act = shape.activation;
	const keep = new Set(frameEpochs(epochs));
	const rand = seededRandom(options.seed * 7919 + 1);
	const net = flatten(shape, initParams(shape, options.seed));
	const L = net.w.length;
	const record = (epoch: number, ev: { loss: number; accuracy: number }) => {
		run.losses.push(ev.loss);
		run.accuracies.push(ev.accuracy);
		if (keep.has(epoch))
			run.frames.push({ epoch, params: unflatten(net), loss: ev.loss, accuracy: ev.accuracy });
	};
	record(0, flatEvaluate(net, act, points));
	const indices = points.map((_, i) => i);
	const saved = { w: net.w.map((w) => w.slice()), b: net.b.map((b) => b.slice()) };
	for (let epoch = 1; epoch <= epochs; epoch++) {
		for (let l = 0; l < L; l++) {
			saved.w[l].set(net.w[l]);
			saved.b[l].set(net.b[l]);
		}
		const order = shuffled(indices, rand);
		for (let start = 0; start < n; start += batchSize) {
			const end = Math.min(n, start + batchSize);
			for (let l = 0; l < L; l++) {
				net.gw[l].fill(0);
				net.gb[l].fill(0);
			}
			for (let k = start; k < end; k++) {
				const p = points[order[k]];
				flatForward(net, act, p.x, p.label);
				flatBackward(net, act, p.label);
			}
			const step = options.alpha / (end - start);
			for (let l = 0; l < L; l++) {
				const w = net.w[l];
				const gw = net.gw[l];
				for (let i = 0; i < w.length; i++) w[i] -= step * gw[i];
				const b = net.b[l];
				const gb = net.gb[l];
				for (let j = 0; j < b.length; j++) b[j] -= step * gb[j];
			}
		}
		const ev = flatFinite(net) ? flatEvaluate(net, act, points) : null;
		if (!ev || !Number.isFinite(ev.loss)) {
			for (let l = 0; l < L; l++) {
				net.w[l].set(saved.w[l]);
				net.b[l].set(saved.b[l]);
			}
			run.stopped = 'diverged';
			diagnostics.push({
				severity: 'warning',
				message: `The weights grew without bound in epoch ${epoch}; training stopped. Try a smaller learning rate.`
			});
			break;
		}
		run.epochs = epoch;
		record(epoch, ev);
	}
	// A run that stopped early ends with a snapshot of its last finite weights.
	const lastFrame = run.frames[run.frames.length - 1];
	const lastEpoch = run.losses.length - 1;
	if (lastFrame && lastFrame.epoch !== lastEpoch)
		run.frames.push({
			epoch: lastEpoch,
			params: unflatten(net),
			loss: run.losses[lastEpoch],
			accuracy: run.accuracies[lastEpoch]
		});
	return run;
}
