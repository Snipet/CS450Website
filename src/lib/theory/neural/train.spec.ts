import { describe, expect, it } from 'vitest';
import { makeDataset, type DataPoint } from './datasets';
import {
	MAX_FRAMES,
	MAX_TRAIN_EPOCHS,
	TRAIN_BUDGET,
	backwardMlp,
	checkTraining,
	evaluateMlp,
	forwardMlp,
	frameEpochs,
	initParams,
	layerWidths,
	lossOf,
	paramCount,
	predict,
	predictClass,
	trainMlp,
	type MlpParams,
	type MlpShape
} from './train';

const xorShape: MlpShape = { inputs: 2, hidden: [2], classes: 2, activation: 'sigmoid' };
const xor = makeDataset('xor').points;

/** Loss for a whole parameter set, for finite differences. */
function lossAt(shape: MlpShape, params: MlpParams, p: DataPoint): number {
	return backwardMlp(shape, params, p.x, p.label).loss;
}

function checkGradients(shape: MlpShape, seed: number, p: DataPoint) {
	const params = initParams(shape, seed);
	const g = backwardMlp(shape, params, p.x, p.label);
	const h = 1e-6;
	params.forEach((layer, l) => {
		layer.weights.forEach((row, j) =>
			row.forEach((_, i) => {
				const plus = structuredClone(params);
				const minus = structuredClone(params);
				plus[l].weights[j][i] += h;
				minus[l].weights[j][i] -= h;
				const numeric = (lossAt(shape, plus, p) - lossAt(shape, minus, p)) / (2 * h);
				expect(g.weightGrads[l][j][i]).toBeCloseTo(numeric, 5);
			})
		);
		layer.biases.forEach((_, j) => {
			const plus = structuredClone(params);
			const minus = structuredClone(params);
			plus[l].biases[j] += h;
			minus[l].biases[j] -= h;
			const numeric = (lossAt(shape, plus, p) - lossAt(shape, minus, p)) / (2 * h);
			expect(g.biasGrads[l][j]).toBeCloseTo(numeric, 5);
		});
	});
}

describe('network shape and starting weights', () => {
	it('uses one sigmoid output for two classes and one per class otherwise', () => {
		expect(layerWidths(xorShape)).toEqual([2, 1]);
		expect(layerWidths({ ...xorShape, hidden: [4, 3], classes: 3 })).toEqual([4, 3, 3]);
		expect(layerWidths({ ...xorShape, hidden: [] })).toEqual([1]);
		expect(paramCount(xorShape)).toBe(9);
		expect(paramCount({ ...xorShape, hidden: [8, 8] })).toBe(24 + 72 + 9);
	});

	it('draws reproducible weights in the stated ranges, biases 0', () => {
		const a = initParams(xorShape, 5);
		expect(initParams(xorShape, 5)).toEqual(a);
		expect(initParams(xorShape, 6)).not.toEqual(a);
		const r0 = Math.sqrt(6 / 4);
		for (const w of a[0].weights.flat()) expect(Math.abs(w)).toBeLessThanOrEqual(r0);
		expect(a.flatMap((l) => l.biases)).toEqual([0, 0, 0]);
		const relu = initParams({ ...xorShape, activation: 'relu', hidden: [3] }, 1);
		for (const w of relu[0].weights.flat()) expect(Math.abs(w)).toBeLessThanOrEqual(Math.sqrt(3));
	});
});

describe('forward and backward passes', () => {
	it('gives class probabilities that add to 1', () => {
		const params = initParams(xorShape, 1);
		const f = forwardMlp(xorShape, params, [1, 0]);
		expect(f.outputs).toHaveLength(3);
		expect(f.outputs[0]).toEqual([1, 0]);
		expect(f.probs[0] + f.probs[1]).toBeCloseTo(1, 12);
		const three = { ...xorShape, hidden: [3], classes: 3, activation: 'relu' as const };
		const p = predict(three, initParams(three, 2), [0.3, -0.2]);
		expect(p).toHaveLength(3);
		expect(p.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
		expect(predictClass(three, initParams(three, 2), [0.3, -0.2])).toBe(p.indexOf(Math.max(...p)));
	});

	it('runs the slide 9 weights as a trained network', () => {
		const params: MlpParams = [
			{
				weights: [
					[3.7, 3.7],
					[2.9, 2.9]
				],
				biases: [-1.5, -4.5]
			},
			{ weights: [[4.5, -5.2]], biases: [-2] }
		];
		expect(predict(xorShape, params, [1, 0])[1]).toBeCloseTo(0.764519, 6);
		expect(xor.map((p) => predictClass(xorShape, params, p.x))).toEqual([0, 1, 1, 0]);
		const ev = evaluateMlp(xorShape, params, xor);
		expect(ev.accuracy).toBe(1);
		expect(ev.correct).toBe(4);
		expect(ev.loss).toBeCloseTo(
			(-Math.log(1 - 0.225095) - 2 * Math.log(0.764519) - Math.log(1 - 0.168172)) / 4,
			5
		);
		expect(evaluateMlp(xorShape, params, [])).toEqual({ loss: 0, accuracy: 0, correct: 0 });
	});

	it('computes −ln p without rounding p to 0', () => {
		expect(lossOf([0], 1)).toBeCloseTo(Math.LN2, 12);
		expect(lossOf([2], 1)).toBeCloseTo(-Math.log(1 / (1 + Math.exp(-2))), 12);
		expect(lossOf([2], 0)).toBeCloseTo(-Math.log(1 - 1 / (1 + Math.exp(-2))), 12);
		expect(lossOf([-800], 1)).toBeCloseTo(800, 6);
		expect(lossOf([2, 1, -1], 0)).toBeCloseTo(-Math.log(0.7053845126982412), 12);
		expect(lossOf([800, 0], 1)).toBeCloseTo(800, 6);
	});

	it('backpropagation matches finite differences', () => {
		checkGradients(xorShape, 3, { x: [1, 0], label: 1 });
		checkGradients({ ...xorShape, hidden: [3, 2] }, 4, { x: [0.2, -0.7], label: 0 });
		checkGradients({ inputs: 2, hidden: [4], classes: 3, activation: 'relu' }, 5, {
			x: [0.4, 0.9],
			label: 2
		});
		checkGradients({ inputs: 2, hidden: [], classes: 3, activation: 'sigmoid' }, 6, {
			x: [0.4, -0.9],
			label: 1
		});
	});

	it('sends the blame back: output δ = p − y', () => {
		const params = initParams(xorShape, 1);
		const g = backwardMlp(xorShape, params, [1, 1], 0);
		expect(g.deltas[1][0]).toBeCloseTo(g.probs[1], 12);
		expect(g.deltas[0]).toHaveLength(2);
		expect(g.loss).toBeCloseTo(-Math.log(g.probs[0]), 12);
	});
});

describe('training', () => {
	it('learns XOR with the 2-2-1 network (seed 1)', () => {
		const run = trainMlp(xorShape, xor, { alpha: 2, batchSize: 4, epochs: 2000, seed: 1 });
		expect(run.diagnostics).toEqual([]);
		expect(run.epochs).toBe(2000);
		expect(run.losses).toHaveLength(2001);
		expect(run.losses[0]).toBeGreaterThan(0.6);
		expect(run.losses[2000]).toBeLessThan(0.01);
		expect(run.accuracies[2000]).toBe(1);
		expect(run.updatesPerEpoch).toBe(1);
		expect(run.frames[0].epoch).toBe(0);
		expect(run.frames[run.frames.length - 1].epoch).toBe(2000);
		expect(run.frames.length).toBeLessThanOrEqual(MAX_FRAMES);
		expect(run.frames.length).toBeGreaterThan(MAX_FRAMES * 0.9);
		expect(trainMlp(xorShape, xor, { alpha: 2, batchSize: 4, epochs: 2000, seed: 1 })).toEqual(run);
	});

	it('can get stuck: seed 3 ends with half of XOR right', () => {
		const run = trainMlp(xorShape, xor, { alpha: 2, batchSize: 4, epochs: 2000, seed: 3 });
		expect(run.accuracies[2000]).toBe(0.5);
		expect(run.losses[2000]).toBeGreaterThan(0.3);
	});

	it('cannot learn XOR without an activation function', () => {
		const run = trainMlp({ ...xorShape, activation: 'linear' }, xor, {
			alpha: 0.5,
			batchSize: 4,
			epochs: 1000,
			seed: 1
		});
		expect(run.accuracies[run.epochs]).toBeLessThan(1);
		expect(run.losses[run.epochs]).toBeCloseTo(Math.LN2, 2);
	});

	it('matches one plain gradient step for a full batch', () => {
		const params = initParams(xorShape, 9);
		const alpha = 0.7;
		const sum = params.map((l) => ({
			weights: l.weights.map((r) => r.map(() => 0)),
			biases: l.biases.map(() => 0)
		}));
		for (const p of xor) {
			const g = backwardMlp(xorShape, params, p.x, p.label);
			g.weightGrads.forEach((lw, l) =>
				lw.forEach((row, j) => row.forEach((v, i) => (sum[l].weights[j][i] += v)))
			);
			g.biasGrads.forEach((lb, l) => lb.forEach((v, j) => (sum[l].biases[j] += v)));
		}
		const expected = params.map((l, li) => ({
			weights: l.weights.map((r, j) => r.map((w, i) => w - (alpha / 4) * sum[li].weights[j][i])),
			biases: l.biases.map((b, j) => b - (alpha / 4) * sum[li].biases[j])
		}));
		const run = trainMlp(xorShape, xor, { alpha, batchSize: 4, epochs: 1, seed: 9 });
		run.frames[1].params.forEach((l, li) => {
			l.weights.forEach((r, j) =>
				r.forEach((w, i) => expect(w).toBeCloseTo(expected[li].weights[j][i], 12))
			);
			l.biases.forEach((b, j) => expect(b).toBeCloseTo(expected[li].biases[j], 12));
		});
		expect(run.losses[1]).toBeCloseTo(evaluateMlp(xorShape, expected, xor).loss, 12);
	});

	it('makes one update per batch', () => {
		const d = makeDataset('circle', 1).points;
		const shape: MlpShape = { inputs: 2, hidden: [4], classes: 2, activation: 'relu' };
		expect(
			trainMlp(shape, d, { alpha: 0.5, batchSize: 10, epochs: 2, seed: 1 }).updatesPerEpoch
		).toBe(10);
		expect(
			trainMlp(shape, d, { alpha: 0.5, batchSize: 32, epochs: 1, seed: 1 }).updatesPerEpoch
		).toBe(4);
		const run = trainMlp(shape, d, { alpha: 0.5, batchSize: 10, epochs: 300, seed: 1 });
		expect(run.accuracies[300]).toBeGreaterThan(0.95);
	});

	it('trains three classes with a softmax output', () => {
		const d = makeDataset('three-blobs', 1);
		const shape: MlpShape = { inputs: 2, hidden: [4], classes: 3, activation: 'relu' };
		const run = trainMlp(shape, d.points, { alpha: 0.3, batchSize: 10, epochs: 100, seed: 1 });
		expect(run.losses[100]).toBeLessThan(run.losses[0]);
		expect(run.accuracies[100]).toBeGreaterThan(0.9);
	});

	it('stops when the weights blow up, keeping the last finite weights', () => {
		const d = makeDataset('circle', 1).points;
		const shape: MlpShape = { inputs: 2, hidden: [8, 8], classes: 2, activation: 'linear' };
		const run = trainMlp(shape, d, { alpha: 100, batchSize: 1, epochs: 200, seed: 1 });
		expect(run.stopped).toBe('diverged');
		expect(run.diagnostics[0].message).toMatch(/grew without bound/);
		const last = run.frames[run.frames.length - 1];
		expect(last.epoch).toBe(run.epochs);
		expect(last.params.every((l) => l.weights.flat().every(Number.isFinite))).toBe(true);
	});

	it('limits the work of one run', () => {
		const d = makeDataset('spiral', 1).points;
		const shape: MlpShape = { inputs: 2, hidden: [8, 8], classes: 2, activation: 'relu' };
		const run = trainMlp(shape, d, {
			alpha: 0.1,
			batchSize: 100,
			epochs: MAX_TRAIN_EPOCHS,
			seed: 1
		});
		expect(run.stopped).toBe('budget');
		expect(run.epochs).toBe(Math.floor(TRAIN_BUDGET / (d.length * paramCount(shape))));
		expect(run.diagnostics[0].severity).toBe('warning');
	});

	it('reports bad settings as diagnostics', () => {
		const opts = { alpha: 1, batchSize: 4, epochs: 10, seed: 1 };
		expect(checkTraining(xorShape, xor, opts)).toEqual([]);
		const bad = (shape: MlpShape, o = opts, pts = xor) => checkTraining(shape, pts, o)[0]?.message;
		expect(bad({ ...xorShape, hidden: [1, 1, 1, 1] })).toMatch(/hidden layers/);
		expect(bad({ ...xorShape, hidden: [9] })).toMatch(/1 to 8 neurons/);
		expect(bad({ ...xorShape, classes: 1 })).toMatch(/two classes/);
		expect(bad(xorShape, opts, [])).toMatch(/No training/);
		expect(bad(xorShape, opts, [{ x: [0, 0], label: 5 }])).toMatch(/class number/);
		expect(bad(xorShape, { ...opts, alpha: 0 })).toMatch(/learning rate/);
		expect(bad(xorShape, { ...opts, batchSize: 5 })).toMatch(/batch size/);
		expect(bad(xorShape, { ...opts, epochs: 0 })).toMatch(/Epochs/);
		const run = trainMlp(xorShape, xor, { ...opts, alpha: -1 });
		expect(run.losses).toEqual([]);
		expect(run.frames).toEqual([]);
	});

	it('keeps evenly spaced frames', () => {
		expect(frameEpochs(3)).toEqual([0, 1, 2, 3]);
		const f = frameEpochs(1000, 11);
		expect(f[0]).toBe(0);
		expect(f[f.length - 1]).toBe(1000);
		expect(f.length).toBeLessThanOrEqual(11);
		expect(frameEpochs(1000).length).toBeLessThanOrEqual(MAX_FRAMES);
	});
});
