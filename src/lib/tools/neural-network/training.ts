/**
 * What the training section shows: the data (a built-in set or typed
 * points), the network shape, the run (recomputed when a setting changes,
 * not per step), the decision regions at a snapshot, the forward and
 * backward pass for one example, and one sentence per snapshot.
 */
import type { Diagnostic } from '$lib/theory/diagnostics';
import {
	DATASETS,
	backwardMlp,
	formatNumber,
	makeDataset,
	parsePointsText,
	predict,
	sgdCounts,
	type ActivationId,
	type DataPoint,
	type Dataset,
	type DatasetId,
	type MlpParams,
	type MlpShape,
	type TrainingRun
} from '$lib/theory/neural';

export type DataChoice = DatasetId | 'custom';
export type TrainActivation = 'sigmoid' | 'relu' | 'linear';

export interface TrainingSettings {
	dataset: DataChoice;
	/** Seed of the random data sets. */
	dataSeed: number;
	/** Typed points (the points text format), used when dataset is 'custom'. */
	points: string;
	/** Number of hidden layers (0–3) and neurons in each. */
	hidden: number;
	width: number;
	trainActivation: TrainActivation;
	alpha: number;
	batch: number;
	epochs: number;
	/** Seed of the starting weights and the batch order. */
	seed: number;
}

/** The training points, or diagnostics when the typed points have errors. */
export function trainingData(s: Pick<TrainingSettings, 'dataset' | 'dataSeed' | 'points'>): {
	dataset: Dataset | null;
	diagnostics: Diagnostic[];
} {
	if (s.dataset === 'custom') return parsePointsText(s.points);
	return { dataset: makeDataset(s.dataset, s.dataSeed), diagnostics: [] };
}

/** The network for these settings and this many classes. */
export function shapeOf(
	s: Pick<TrainingSettings, 'hidden' | 'width' | 'trainActivation'>,
	classes: number
): MlpShape {
	return {
		inputs: 2,
		hidden: Array.from({ length: s.hidden }, () => s.width),
		classes,
		activation: s.trainActivation as ActivationId
	};
}

/** Layer sizes from the inputs to the output neurons: [2, 2, 1] for 2-2-1. */
export function sizesOf(shape: MlpShape): number[] {
	return [shape.inputs, ...shape.hidden, shape.classes <= 2 ? 1 : shape.classes];
}

/** "2-2-1". */
export function shapeText(shape: MlpShape): string {
	return sizesOf(shape).join('-');
}

export interface Bounds {
	/** Range of x1 (vertical axis) and x2 (horizontal axis). */
	x1: [number, number];
	x2: [number, number];
}

/** The plotted square: the data's range padded by 15 % (at least −0.5 to 1.5 around Boolean data). */
export function plotBounds(points: readonly DataPoint[]): Bounds {
	if (!points.length) return { x1: [-1, 1], x2: [-1, 1] };
	const xs = points.map((p) => p.x[0]);
	const ys = points.map((p) => p.x[1]);
	const lo = Math.min(...xs, ...ys);
	const hi = Math.max(...xs, ...ys);
	const pad = Math.max(0.5, (hi - lo) * 0.15);
	const r: [number, number] = [lo - pad, hi + pad];
	return { x1: r, x2: r };
}

export interface GridCell {
	/** Centre of the cell. */
	x1: number;
	x2: number;
	/** The class the network picks and its probability. */
	label: number;
	p: number;
}

/** The network's answer on an n × n grid over the bounds. */
export function decisionGrid(
	shape: MlpShape,
	params: MlpParams,
	bounds: Bounds,
	n = 36
): GridCell[] {
	const cells: GridCell[] = [];
	const [a0, a1] = bounds.x1;
	const [b0, b1] = bounds.x2;
	for (let i = 0; i < n; i++)
		for (let j = 0; j < n; j++) {
			const x1 = a0 + ((i + 0.5) * (a1 - a0)) / n;
			const x2 = b0 + ((j + 0.5) * (b1 - b0)) / n;
			const probs = predict(shape, params, [x1, x2]);
			let label = 0;
			for (let k = 1; k < probs.length; k++) if (probs[k] > probs[label]) label = k;
			cells.push({ x1, x2, label, p: probs[label] });
		}
	return cells;
}

/** Which points the network gets wrong with these weights. */
export function wrongPoints(
	shape: MlpShape,
	params: MlpParams,
	points: readonly DataPoint[]
): boolean[] {
	return points.map((pt) => {
		const probs = predict(shape, params, pt.x);
		let label = 0;
		for (let k = 1; k < probs.length; k++) if (probs[k] > probs[label]) label = k;
		return label !== pt.label;
	});
}

const count = (n: number) => n.toLocaleString('en-US');

/** "4 updates per epoch (batches of 32; the last has 4), 1,200 in all". */
export function updatesText(examples: number, batch: number, epochs: number): string {
	const c = sgdCounts(examples, batch, epochs);
	const b = Math.min(batch, examples);
	const last = c.lastBatch !== b ? `; the last has ${c.lastBatch}` : '';
	const kind =
		b === examples
			? 'one batch of all the examples'
			: b === 1
				? 'batches of 1 example'
				: `batches of ${b}${last}`;
	return `${count(c.updatesPerEpoch)} update${c.updatesPerEpoch === 1 ? '' : 's'} per epoch (${kind}), ${count(c.totalUpdates)} in all`;
}

/** The sentence for a snapshot of the run. */
export function describeFrame(run: TrainingRun, frame: number, examples: number): string {
	const f = run.frames[frame];
	if (!f) return run.diagnostics[0]?.message ?? '';
	const right = Math.round(f.accuracy * examples);
	const tail = `training loss ${formatNumber(f.loss, 3)}, ${right} of ${count(examples)} points right.`;
	const end = frame === run.frames.length - 1;
	const stop =
		end && run.stopped === 'diverged'
			? ' Training stopped: the next epoch made the weights blow up.'
			: end && run.stopped === 'budget'
				? ' Training stopped at the work limit.'
				: '';
	if (f.epoch === 0) return `Before training: random starting weights; ${tail}${stop}`;
	const updates = f.epoch * run.updatesPerEpoch;
	return `Epoch ${count(f.epoch)} of ${count(run.epochs)} (${count(updates)} weight update${updates === 1 ? '' : 's'} so far): ${tail}${stop}`;
}

export interface PassLayer {
	/** Layer name: "Input", "Hidden 1", "Output". */
	name: string;
	/** Values per neuron: outputs in the forward pass, δ = ∂loss/∂total in the backward pass. */
	values: number[];
	/** Totals (weighted sum + bias) per neuron; none for the inputs. */
	totals: number[] | null;
}

export interface PassView {
	point: DataPoint;
	probs: number[];
	loss: number;
	forward: PassLayer[];
	/** δ per layer after the inputs. */
	backward: PassLayer[];
	/** The weight with the largest gradient: layer (1…), from, to, and the gradient. */
	steepest: { layer: number; from: number; to: number; gradient: number } | null;
}

/** Layer names from the inputs to the output. */
export function layerNames(shape: MlpShape): string[] {
	return ['Input', ...shape.hidden.map((_, i) => `Hidden ${i + 1}`), 'Output'];
}

/** The forward and backward pass for one example with the snapshot's weights. */
export function passView(shape: MlpShape, params: MlpParams, point: DataPoint): PassView {
	const g = backwardMlp(shape, params, point.x, point.label);
	const names = layerNames(shape);
	let steepest: PassView['steepest'] = null;
	g.weightGrads.forEach((layer, l) =>
		layer.forEach((row, to) =>
			row.forEach((gradient, from) => {
				if (!steepest || Math.abs(gradient) > Math.abs(steepest.gradient))
					steepest = { layer: l + 1, from, to, gradient };
			})
		)
	);
	return {
		point,
		probs: g.probs,
		loss: g.loss,
		forward: g.outputs.map((values, l) => ({
			name: names[l],
			values,
			totals: l === 0 ? null : g.totals[l - 1]
		})),
		backward: g.deltas.map((values, l) => ({ name: names[l + 1], values, totals: g.totals[l] })),
		steepest
	};
}

/** The data set's name for headings. */
export function dataName(choice: DataChoice): string {
	return choice === 'custom' ? 'Typed points' : DATASETS[choice].name;
}
