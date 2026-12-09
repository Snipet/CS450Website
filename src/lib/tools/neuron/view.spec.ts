import { describe, expect, it } from 'vitest';
import { booleanExamples, formatNumber, trainPerceptron } from '$lib/theory/neural';
import {
	lineSegment,
	lineText,
	perceptronStepCount,
	perceptronView,
	positiveRegion,
	subscriptNames
} from './view';

const area = (poly: [number, number][]) =>
	Math.abs(
		poly.reduce((s, p, i) => {
			const q = poly[(i + 1) % poly.length];
			return s + p[0] * q[1] - q[0] * p[1];
		}, 0) / 2
	);

describe('decision line geometry', () => {
	it('clips the +1 side to the plot square', () => {
		// x1 + x2 > 1.5 cuts a triangle with legs 1.5 off the corner (1.5, 1.5).
		const r = positiveRegion(1, 1, -1.5);
		expect(area(r)).toBeCloseTo(1.125, 9);
		expect(area(positiveRegion(0, 0, 1))).toBeCloseTo(4, 9);
		expect(positiveRegion(0, 0, -1)).toEqual([]);
		expect(area(positiveRegion(1, 0, -0.5))).toBeCloseTo(2, 9);
	});

	it('finds the visible piece of the line', () => {
		const seg = lineSegment(1, 1, -1.5)!;
		expect(seg).toHaveLength(2);
		for (const p of seg) expect(p[0] + p[1]).toBeCloseTo(1.5, 9);
		expect(lineSegment(0, 0, 1)).toBeNull();
		expect(lineSegment(1, 0, -5)).toBeNull(); // x1 = 5 is off the plot
		const vertical = lineSegment(0, 1, -0.5)!;
		for (const p of vertical) expect(p[1]).toBeCloseTo(0.5, 9);
		// Through a corner of the square: −0.5 − 0.5 + 1 = 0.
		expect(lineSegment(1, 1, 1)).toBeNull();
	});

	it('writes input names with subscript digits', () => {
		expect(subscriptNames('not (x1 and x2) with w12')).toBe('not (x₁ and x₂) with w₁₂');
		expect(subscriptNames('max1 and x')).toBe('max1 and x');
	});

	it('writes the line as an equation', () => {
		const f = (v: number) => formatNumber(v);
		expect(lineText(1, 1, -1.5, f)).toBe('x₁ + x₂ − 1.5 = 0');
		expect(lineText(-1, 2, 0.5, f)).toBe('−x₁ + 2·x₂ + 0.5 = 0');
		expect(lineText(0, -1, 0, f)).toBe('−x₂ = 0');
		expect(lineText(0, 0, 3, f)).toMatch(/no line/);
	});
});

describe('perceptron view', () => {
	const run = trainPerceptron({ examples: booleanExamples('0001'), w: [0, 0], b: 0, alpha: 0.5 });
	const start = { w: [0, 0] as [number, number], b: 0 };

	it('has the start plus one step per example', () => {
		expect(perceptronStepCount(run)).toBe(25);
	});

	it('shows the starting weights at step 0', () => {
		const v = perceptronView(run, start, 0);
		expect(v).toMatchObject({
			current: null,
			w: [0, 0],
			b: 0,
			epoch: 0,
			epochSteps: [],
			mistakes: []
		});
		expect(v.last).toBe(false);
	});

	it('shows the weights after the step and the epoch so far', () => {
		const v = perceptronView(run, start, 4); // epoch 1, (1, 1): the first nudge
		expect(v.current?.x).toEqual([1, 1]);
		expect(v.w).toEqual([1, 1]);
		expect(v.b).toBe(1);
		expect(v.epochSteps).toHaveLength(4);
		expect(v.mistakes).toEqual([{ epoch: 1, mistakes: 1, complete: true }]);
		const mid = perceptronView(run, start, 6);
		expect(mid.epoch).toBe(2);
		expect(mid.epochSteps).toHaveLength(2);
		expect(mid.mistakes[1]).toEqual({ epoch: 2, mistakes: 2, complete: false });
		const end = perceptronView(run, start, 99);
		expect(end.last).toBe(true);
		expect(end.w).toEqual([2, 1]);
		expect(end.mistakes.map((m) => m.mistakes)).toEqual([1, 3, 3, 2, 1, 0]);
	});
});
