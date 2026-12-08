import { describe, expect, it } from 'vitest';
import { booleanExamples } from './boolean';
import { MAX_EPOCHS, trainPerceptron } from './perceptron';

const start = { w: [0, 0], b: 0, alpha: 0.5 };

describe('perceptron learning rule (slide 6)', () => {
	it('learns AND in 6 epochs: w = (2, 1), b = −2', () => {
		const run = trainPerceptron({ examples: booleanExamples('0001'), ...start });
		expect(run.stop).toBe('converged');
		expect(run.epochs.map((e) => e.mistakes)).toEqual([1, 3, 3, 2, 1, 0]);
		expect(run.w).toEqual([2, 1]);
		expect(run.b).toBe(-2);
		expect(run.steps).toHaveLength(24);
	});

	it('learns OR in 4 epochs: w = (1, 1), b = 0', () => {
		const run = trainPerceptron({ examples: booleanExamples('0111'), ...start });
		expect(run.stop).toBe('converged');
		expect(run.epochs.map((e) => e.mistakes)).toEqual([1, 2, 1, 0]);
		expect(run.w).toEqual([1, 1]);
		expect(run.b).toBe(0);
	});

	it('gives the same run for any α from zero weights, scaled (no floating-point noise)', () => {
		// With α = 0.1 the nudges are 0.2, which floating point does not add exactly.
		for (let i = 0; i < 16; i++) {
			const table = i.toString(2).padStart(4, '0');
			const ref = trainPerceptron({ examples: booleanExamples(table), ...start });
			for (const alpha of [0.1, 0.2, 0.3, 0.05, 0.7]) {
				const run = trainPerceptron({ examples: booleanExamples(table), ...start, alpha });
				expect(run.stop).toBe(ref.stop);
				expect(run.epochs.map((e) => e.mistakes)).toEqual(ref.epochs.map((e) => e.mistakes));
				run.w.forEach((v, k) => expect(v).toBeCloseTo((ref.w[k] * alpha) / 0.5, 12));
			}
		}
		// NAND with α = 0.1: six epochs, as with α = 0.5 (floating point alone would stop after four).
		const nand = trainPerceptron({ examples: booleanExamples('1110'), ...start, alpha: 0.1 });
		expect(nand.epochs.map((e) => e.mistakes)).toEqual([2, 3, 3, 2, 1, 0]);
		expect(nand.w).toEqual([-0.4, -0.2]);
	});

	it('never learns XOR: epoch 3 ends where epoch 2 ended', () => {
		const run = trainPerceptron({ examples: booleanExamples('0110'), ...start });
		expect(run.stop).toBe('cycle');
		expect(run.repeats).toBe(2);
		expect(run.epochs.map((e) => e.mistakes)).toEqual([2, 3, 4]);
		expect(run.epochs.map((e) => [e.w, e.b])).toEqual([
			[[-1, 0], 0],
			[[-1, 0], 1],
			[[-1, 0], 1]
		]);
		// Inside the repeating epoch: (−1,0)/0 → (−1,1)/1 → (0,1)/2 → (−1,0)/1.
		expect(run.steps.slice(8).map((s) => [s.wAfter, s.bAfter])).toEqual([
			[[-1, 0], 0],
			[[-1, 1], 1],
			[[0, 1], 2],
			[[-1, 0], 1]
		]);
	});

	it('records predict, compare, nudge for every example', () => {
		const run = trainPerceptron({ examples: booleanExamples('0001'), ...start });
		const s = run.steps[0];
		expect(s).toMatchObject({
			epoch: 1,
			example: 0,
			x: [0, 0],
			y: -1,
			w: [0, 0],
			b: 0,
			total: 0,
			prediction: -1,
			error: 0,
			wAfter: [0, 0],
			bAfter: 0
		});
		const wrong = run.steps[3]; // (1, 1), label +1, total 0 → −1
		expect(wrong).toMatchObject({ x: [1, 1], y: 1, prediction: -1, error: 2 });
		expect(wrong.wAfter).toEqual([1, 1]);
		expect(wrong.bAfter).toBe(1);
		expect(run.epochs[0]).toMatchObject({ epoch: 1, first: 0, last: 3, mistakes: 1 });
	});

	it('detects a repeat of the starting weights', () => {
		// Two copies of one point with opposite labels: the nudges cancel within the epoch.
		const run = trainPerceptron({
			examples: [
				{ x: [1], y: 1 },
				{ x: [1], y: -1 }
			],
			w: [0],
			b: 0,
			alpha: 1
		});
		expect(run.stop).toBe('cycle');
		expect(run.repeats).toBe(0);
		expect(run.epochs).toHaveLength(1);
	});

	it('stops at the epoch limit', () => {
		const run = trainPerceptron({
			examples: booleanExamples('0110'),
			...start,
			alpha: 0.3,
			maxEpochs: 5
		});
		expect(run.epochs.length).toBeLessThanOrEqual(5);
		const capped = trainPerceptron({ examples: booleanExamples('0001'), ...start, maxEpochs: 3 });
		expect(capped.stop).toBe('limit');
		expect(capped.epochs).toHaveLength(3);
		expect(
			trainPerceptron({ examples: booleanExamples('0110'), ...start, maxEpochs: 10_000 }).epochs
				.length
		).toBeLessThanOrEqual(MAX_EPOCHS);
	});

	it('with zero starting weights, α only scales the weights', () => {
		const a = trainPerceptron({ examples: booleanExamples('0001'), ...start, alpha: 0.1 });
		expect(a.epochs.map((e) => e.mistakes)).toEqual([1, 3, 3, 2, 1, 0]);
		expect(a.w[0]).toBeCloseTo(0.4, 12);
		expect(a.b).toBeCloseTo(-0.4, 12);
	});

	it('reports bad settings as diagnostics', () => {
		for (const alpha of [0, 0.0001, -1, 20, NaN]) {
			const run = trainPerceptron({ examples: booleanExamples('0001'), w: [0, 0], b: 0, alpha });
			expect(run.diagnostics[0].message).toMatch(/learning rate/);
			expect(run.steps).toEqual([]);
		}
		expect(trainPerceptron({ examples: [], ...start }).diagnostics[0].message).toMatch(
			/No training/
		);
		expect(trainPerceptron({ examples: [{ x: [1], y: 1 }], ...start }).diagnostics).toHaveLength(1);
		expect(
			trainPerceptron({ examples: booleanExamples('0001'), w: [NaN, 0], b: 0, alpha: 1 })
				.diagnostics
		).toHaveLength(1);
	});
});
