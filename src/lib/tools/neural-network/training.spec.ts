import { describe, expect, it } from 'vitest';
import { formatPointsText, initParams, makeDataset, trainMlp } from '$lib/theory/neural';
import {
	dataName,
	decisionGrid,
	describeFrame,
	layerNames,
	passView,
	plotBounds,
	shapeOf,
	shapeText,
	sizesOf,
	trainingData,
	updatesText,
	wrongPoints
} from './training';

const xor = makeDataset('xor').points;
const xorShape = shapeOf({ hidden: 1, width: 2, trainActivation: 'sigmoid' }, 2);

describe('training data and shape', () => {
	it('reads built-in and typed data', () => {
		expect(trainingData({ dataset: 'xor', dataSeed: 1, points: '' }).dataset!.points).toEqual(xor);
		const typed = trainingData({ dataset: 'custom', dataSeed: 1, points: formatPointsText(xor) });
		expect(typed.dataset!.points).toEqual(xor);
		const bad = trainingData({ dataset: 'custom', dataSeed: 1, points: '1 2' });
		expect(bad.dataset).toBeNull();
		expect(bad.diagnostics[0].severity).toBe('error');
		expect(dataName('custom')).toBe('Typed points');
		expect(dataName('spiral')).toBe('Spiral');
	});

	it('builds the network shape', () => {
		expect(xorShape).toEqual({ inputs: 2, hidden: [2], classes: 2, activation: 'sigmoid' });
		expect(sizesOf(xorShape)).toEqual([2, 2, 1]);
		expect(shapeText(xorShape)).toBe('2-2-1');
		const three = shapeOf({ hidden: 2, width: 4, trainActivation: 'relu' }, 3);
		expect(shapeText(three)).toBe('2-4-4-3');
		expect(layerNames(three)).toEqual(['Input', 'Hidden 1', 'Hidden 2', 'Output']);
		expect(shapeText(shapeOf({ hidden: 0, width: 4, trainActivation: 'relu' }, 2))).toBe('2-1');
	});

	it('pads the plot around the data', () => {
		expect(plotBounds(xor)).toEqual({ x1: [-0.5, 1.5], x2: [-0.5, 1.5] });
		const b = plotBounds([
			{ x: [-10, 0], label: 0 },
			{ x: [10, 0], label: 1 }
		]);
		expect(b.x1).toEqual([-13, 13]);
		expect(plotBounds([])).toEqual({ x1: [-1, 1], x2: [-1, 1] });
	});
});

describe('the run as shown', () => {
	const run = trainMlp(xorShape, xor, { alpha: 2, batchSize: 4, epochs: 2000, seed: 1 });
	const last = run.frames[run.frames.length - 1];

	it('colors the plane by the class the network picks', () => {
		const cells = decisionGrid(xorShape, last.params, plotBounds(xor), 10);
		expect(cells).toHaveLength(100);
		for (const c of cells) expect(c.p).toBeGreaterThanOrEqual(0.5);
		// Near (1, 0) the trained network says class 1; near (0, 0) class 0.
		const near = (x1: number, x2: number) =>
			cells.reduce((best, c) =>
				Math.hypot(c.x1 - x1, c.x2 - x2) < Math.hypot(best.x1 - x1, best.x2 - x2) ? c : best
			);
		expect(near(1, 0).label).toBe(1);
		expect(near(0, 0).label).toBe(0);
		expect(wrongPoints(xorShape, last.params, xor)).toEqual([false, false, false, false]);
		expect(wrongPoints(xorShape, run.frames[0].params, xor).some(Boolean)).toBe(true);
	});

	it('describes snapshots', () => {
		expect(describeFrame(run, 0, 4)).toMatch(
			/^Before training: random starting weights; training loss 0\.\d+, \d of 4 points right\.$/
		);
		expect(describeFrame(run, run.frames.length - 1, 4)).toBe(
			'Epoch 2,000 of 2,000 (2,000 weight updates so far): training loss 0.003, 4 of 4 points right.'
		);
		expect(describeFrame({ ...run, frames: [], diagnostics: [] }, 0, 4)).toBe('');
		const stopped = trainMlp(
			shapeOf({ hidden: 2, width: 8, trainActivation: 'linear' }, 2),
			makeDataset('circle').points,
			{
				alpha: 100,
				batchSize: 1,
				epochs: 50,
				seed: 1
			}
		);
		expect(describeFrame(stopped, stopped.frames.length - 1, 100)).toMatch(/blow up\.$/);
	});

	it('counts updates per epoch (slide 16)', () => {
		expect(updatesText(4, 4, 2000)).toBe(
			'1 update per epoch (one batch of all the examples), 2,000 in all'
		);
		expect(updatesText(100, 10, 300)).toBe('10 updates per epoch (batches of 10), 3,000 in all');
		expect(updatesText(100, 32, 3)).toBe(
			'4 updates per epoch (batches of 32; the last has 4), 12 in all'
		);
		expect(updatesText(4, 1, 1)).toBe('4 updates per epoch (batches of 1 example), 4 in all');
	});

	it('shows the forward and backward pass of one example', () => {
		const v = passView(xorShape, last.params, xor[2]);
		expect(v.forward.map((l) => l.name)).toEqual(['Input', 'Hidden 1', 'Output']);
		expect(v.forward[0].values).toEqual([1, 0]);
		expect(v.forward[0].totals).toBeNull();
		expect(v.backward.map((l) => l.values.length)).toEqual([2, 1]);
		expect(v.backward[1].values[0]).toBeCloseTo(v.probs[1] - 1, 12);
		expect(v.loss).toBeCloseTo(-Math.log(v.probs[1]), 12);
		expect(v.steepest).not.toBeNull();
		const p0 = passView(xorShape, initParams(xorShape, 1), xor[0]);
		expect(p0.probs[0] + p0.probs[1]).toBeCloseTo(1, 12);
	});
});
