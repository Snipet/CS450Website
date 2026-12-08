import { describe, expect, it } from 'vitest';
import { MAX_CLASSES, SLIDE_SCORES, checkSoftmax, crossEntropy, softmax } from './softmax';

const scores = SLIDE_SCORES.map((s) => s.score);

describe('softmax (slides 11–12)', () => {
	it('reproduces the slide 12 table', () => {
		expect(SLIDE_SCORES.map((s) => s.name)).toEqual(['Cat', 'Dog', 'Truck']);
		const r = softmax(scores);
		expect(r.rows.map((x) => x.exp.toFixed(2))).toEqual(['7.39', '2.72', '0.37']);
		expect(r.total.toFixed(2)).toBe('10.48');
		expect(r.rows.map((x) => x.probability.toFixed(3))).toEqual(['0.705', '0.259', '0.035']);
		// The chart labels: two decimals.
		expect(r.rows.map((x) => x.probability.toFixed(2))).toEqual(['0.71', '0.26', '0.04']);
		expect(r.rows[0].probability).toBeCloseTo(0.7053845126982412, 15);
		expect(r.argmax).toBe(0);
		expect(r.temperature).toBe(1);
	});

	it('rounded to 3 decimals the probabilities add to 0.999 (slide notes)', () => {
		const r = softmax(scores);
		const rounded = r.rows.reduce((s, x) => s + Number(x.probability.toFixed(3)), 0);
		expect(rounded.toFixed(3)).toBe('0.999');
		expect(r.rows.reduce((s, x) => s + x.probability, 0)).toBeCloseTo(1, 12);
	});

	it('divides the scores by the temperature first', () => {
		const cold = softmax(scores, 0.5);
		expect(cold.rows.map((x) => x.scaled)).toEqual([4, 2, -2]);
		expect(cold.rows.map((x) => x.probability.toFixed(4))).toEqual(['0.8789', '0.1189', '0.0022']);
		const hot = softmax(scores, 2);
		expect(hot.rows.map((x) => x.probability.toFixed(4))).toEqual(['0.5465', '0.3315', '0.1220']);
		expect(softmax(scores, 0).temperature).toBe(1);
	});

	it('keeps the order of the scores and handles ties and large scores', () => {
		const r = softmax([1, 3, 3, -50]);
		expect(r.argmax).toBe(1);
		expect(r.rows[1].probability).toBeCloseTo(r.rows[2].probability, 15);
		const big = softmax([50, 49], 0.1);
		expect(big.rows[0].probability).toBeCloseTo(1 / (1 + Math.exp(-10)), 12);
		expect(Number.isFinite(big.total)).toBe(true);
	});

	it('cross-entropy loss −ln p (slide 13)', () => {
		expect(crossEntropy(0.99).toFixed(2)).toBe('0.01');
		expect(crossEntropy(0.7).toFixed(2)).toBe('0.36');
		expect(crossEntropy(0.01).toFixed(1)).toBe('4.6');
		expect(crossEntropy(0.705).toFixed(2)).toBe('0.35');
		expect(crossEntropy(softmax(scores).rows[0].probability)).toBeCloseTo(0.349, 3);
		expect(crossEntropy(0.5)).toBeCloseTo(0.693147, 6);
		expect(crossEntropy(0.02)).toBeCloseTo(3.912023, 6);
		expect(crossEntropy(1)).toBe(0);
		expect(crossEntropy(0)).toBe(Infinity);
		expect(crossEntropy(NaN)).toBe(Infinity);
	});

	it('reports bad input as diagnostics', () => {
		expect(checkSoftmax(scores, 1)).toEqual([]);
		expect(checkSoftmax([1], 1)[0].message).toMatch(/two classes/);
		expect(
			checkSoftmax(
				Array.from({ length: MAX_CLASSES + 1 }, () => 0),
				1
			)[0].message
		).toMatch(/At most/);
		expect(checkSoftmax([1, 99], 1)[0].message).toMatch(/Scores/);
		expect(checkSoftmax([1, NaN], 1)).toHaveLength(1);
		expect(checkSoftmax([1, 2], 0)[0].message).toMatch(/temperature/);
		expect(checkSoftmax([1, 2], 11)).toHaveLength(1);
	});
});
