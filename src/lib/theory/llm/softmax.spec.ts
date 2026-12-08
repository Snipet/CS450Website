import { describe, expect, it } from 'vitest';
import { argmax, crossEntropy, softmax, softmaxDetail, withTemperature } from './softmax';

const SLIDE_34_SCORES = [2, 1, 0, -1]; // mat, floor, sofa, roof
const round = (xs: number[], dp: number) => xs.map((x) => Number(x.toFixed(dp)));

describe('softmax', () => {
	it('reproduces the slide 65 table (3 dp) and the slide 34 chart values', () => {
		expect(round(softmax(SLIDE_34_SCORES, 0.5), 3)).toEqual([0.865, 0.117, 0.016, 0.002]);
		expect(round(softmax(SLIDE_34_SCORES, 1), 3)).toEqual([0.644, 0.237, 0.087, 0.032]);
		expect(round(softmax(SLIDE_34_SCORES, 2), 3)).toEqual([0.455, 0.276, 0.167, 0.102]);
		expect(round(softmax(SLIDE_34_SCORES, 0.5), 6)).toEqual([
			0.864955, 0.117059, 0.015842, 0.002144
		]);
		expect(round(softmax(SLIDE_34_SCORES, 2), 6)).toEqual([0.455054, 0.276004, 0.167405, 0.101536]);
	});

	it('gives the slide 34 notes values to 2 dp', () => {
		expect(round(softmax(SLIDE_34_SCORES), 2)).toEqual([0.64, 0.24, 0.09, 0.03]);
		expect(round(softmax(SLIDE_34_SCORES, 2), 2)).toEqual([0.46, 0.28, 0.17, 0.1]);
	});

	it('reproduces the Neural Networks cat/dog/truck example', () => {
		const d = softmaxDetail([2, 1, -1]);
		expect(round(d.exps, 2)).toEqual([7.39, 2.72, 0.37]);
		expect(d.total.toFixed(2)).toBe('10.48');
		expect(round(d.probs, 3)).toEqual([0.705, 0.259, 0.035]);
	});

	it('sharpens below T = 1 and flattens above', () => {
		expect(softmax(SLIDE_34_SCORES, 0.05)[0]).toBeGreaterThan(0.999999);
		const flat = softmax(SLIDE_34_SCORES, 1000);
		for (const p of flat) expect(p).toBeCloseTo(0.25, 2);
	});

	it('is stable for large scores and gives −∞ probability 0', () => {
		const p = softmax([1000, 999]);
		expect(p[0] + p[1]).toBeCloseTo(1, 12);
		expect(p[0]).toBeCloseTo(0.7311, 4);
		expect(softmax([0, -Infinity, 0])).toEqual([0.5, 0, 0.5]);
		expect(softmax([-Infinity, -Infinity])).toEqual([0, 0]);
		expect(softmaxDetail([1, -Infinity]).exps[1]).toBe(0);
	});

	it('rejects a temperature that is not positive', () => {
		expect(() => softmax([1, 2], 0)).toThrow(RangeError);
		expect(() => softmax([1, 2], -1)).toThrow(RangeError);
	});
});

describe('withTemperature', () => {
	it('leaves probabilities unchanged at T = 1 and keeps zeros', () => {
		const p = [0.4, 0.25, 0.15, 0.1, 0.1];
		expect(withTemperature(p, 1).map((x) => Number(x.toFixed(12)))).toEqual(p);
		expect(withTemperature([0.5, 0, 0.5], 2)).toEqual([0.5, 0, 0.5]);
	});

	it('takes the scores as ln p: p^(1/T) renormalized', () => {
		const q = withTemperature([0.8, 0.2], 0.5);
		expect(q[0]).toBeCloseTo(0.64 / 0.68, 12);
		expect(q[1]).toBeCloseTo(0.04 / 0.68, 12);
	});
});

describe('argmax', () => {
	it('returns the first of equal maxima and −1 for an empty list', () => {
		expect(argmax([0.1, 0.4, 0.4])).toBe(1);
		expect(argmax([])).toBe(-1);
		expect(argmax([-3])).toBe(0);
	});
});

describe('crossEntropy', () => {
	it('reproduces the slide 30 table (natural log)', () => {
		expect(crossEntropy(0.9).toFixed(2)).toBe('0.11');
		expect(crossEntropy(0.4).toFixed(2)).toBe('0.92');
		expect(crossEntropy(0.01).toFixed(2)).toBe('4.61');
	});

	it('is 0 for certainty, ∞ for p = 0, and checks the range', () => {
		expect(crossEntropy(1)).toBe(0);
		expect(crossEntropy(0)).toBe(Infinity);
		expect(crossEntropy(0.705).toFixed(2)).toBe('0.35');
		expect(() => crossEntropy(1.5)).toThrow(RangeError);
		expect(() => crossEntropy(Number.NaN)).toThrow(RangeError);
	});
});
