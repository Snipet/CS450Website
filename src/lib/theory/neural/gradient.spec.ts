import { describe, expect, it } from 'vitest';
import {
	SLIDE_ALPHA,
	SLIDE_START,
	SLIDE_STEPS,
	checkDescent,
	descentBehavior,
	gradientDescent1D,
	gradientW2,
	lossW2,
	sgdCounts
} from './gradient';

describe('gradient descent on loss = w² (slide 14)', () => {
	it('reproduces the six dots of the slide chart', () => {
		const pts = gradientDescent1D(SLIDE_START, SLIDE_ALPHA, SLIDE_STEPS);
		expect(pts).toHaveLength(6);
		const ws = [-2.5, -1.75, -1.225, -0.8575, -0.60025, -0.420175];
		const losses = [6.25, 3.0625, 1.500625, 0.73530625, 0.3603000625, 0.176547030625];
		pts.forEach((p, i) => {
			expect(p.step).toBe(i);
			expect(p.w).toBeCloseTo(ws[i], 12);
			expect(p.loss).toBeCloseTo(losses[i], 12);
			expect(p.gradient).toBeCloseTo(2 * ws[i], 12);
		});
		expect(lossW2(-2.5)).toBe(6.25);
		expect(gradientW2(-2.5)).toBe(-5);
	});

	it('continues past the chart (derived)', () => {
		const pts = gradientDescent1D(SLIDE_START, SLIDE_ALPHA, 7);
		expect(pts[6].w).toBeCloseTo(-0.2941225, 10);
		expect(pts[7].loss).toBeCloseTo(0.0423889, 6);
	});

	it('classifies the learning rate: too small crawls, too big overshoots', () => {
		expect(descentBehavior(0)).toBe('stuck');
		expect(descentBehavior(0.01)).toBe('crawls');
		expect(descentBehavior(0.15)).toBe('converges');
		expect(descentBehavior(0.5)).toBe('one-step');
		expect(descentBehavior(0.9)).toBe('oscillates');
		expect(descentBehavior(1)).toBe('bounces');
		expect(descentBehavior(1.1)).toBe('diverges');
		expect(descentBehavior(-0.1)).toBe('diverges');
		expect(gradientDescent1D(-2.5, 0.5, 1)[1].w).toBe(0);
		expect(gradientDescent1D(-2.5, 1, 2).map((p) => p.w)).toEqual([-2.5, 2.5, -2.5]);
		expect(gradientDescent1D(-2.5, 1.1, 2)[2].w).toBeCloseTo(-3.6, 12);
		expect(gradientDescent1D(-2.5, 0.9, 1)[1].w).toBeCloseTo(2, 12);
	});

	it('caps the number of steps', () => {
		expect(gradientDescent1D(1, 0.1, 1000)).toHaveLength(101);
		expect(gradientDescent1D(1, 0.1, -3)).toHaveLength(1);
	});

	it('reports bad settings', () => {
		expect(checkDescent(-2.5, 0.15, 5)).toEqual([]);
		expect(checkDescent(20, 0.15, 5)[0].message).toMatch(/start/);
		expect(checkDescent(1, 3, 5)[0].message).toMatch(/learning rate/);
		expect(checkDescent(1, 0.1, 0)[0].message).toMatch(/Steps/);
		expect(checkDescent(NaN, NaN, 1.5)).toHaveLength(3);
	});
});

describe('stochastic gradient descent counts (slide 16)', () => {
	it('one update per batch, one pass per epoch', () => {
		expect(sgdCounts(1000, 32, 10)).toEqual({
			updatesPerEpoch: 32,
			lastBatch: 8,
			totalUpdates: 320,
			examplesSeen: 10_000
		});
		expect(sgdCounts(256, 256, 3)).toMatchObject({
			updatesPerEpoch: 1,
			lastBatch: 256,
			totalUpdates: 3
		});
		expect(sgdCounts(4, 1, 5)).toMatchObject({
			updatesPerEpoch: 4,
			lastBatch: 1,
			totalUpdates: 20
		});
		expect(sgdCounts(10, 50, 2)).toMatchObject({ updatesPerEpoch: 1, lastBatch: 10 });
		expect(sgdCounts(0, 5, 2)).toMatchObject({ updatesPerEpoch: 0, totalUpdates: 0 });
	});
});
