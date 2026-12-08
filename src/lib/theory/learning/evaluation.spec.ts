import { describe, expect, it } from 'vitest';
import {
	accuracy,
	binaryCounts,
	confusionMatrix,
	errorRate,
	indicator,
	matrixFromCounts,
	summarizeMatrix,
	tallySteps
} from './evaluation';
import { M1, M2, MAMMAL_TEST, evaluateMammals } from './mammals';

const mammalMatrix = (tree: typeof M1) => {
	const ev = evaluateMammals(tree, MAMMAL_TEST);
	return confusionMatrix(
		MAMMAL_TEST.map((r) => r.mammal),
		ev.predictions.map((p) => p.predicted),
		['Yes', 'No']
	);
};

describe('error rate (slide 62)', () => {
	it('is (1/n) Σ I(y ≠ ŷ)', () => {
		expect(indicator('a', 'a')).toBe(0);
		expect(indicator('a', 'b')).toBe(1);
		expect(indicator('a', null)).toBe(1);
		expect(errorRate(['a', 'b', 'a', 'a'], ['a', 'a', 'a', null])).toBe(0.5);
		expect(accuracy(['a', 'b'], ['a', 'b'])).toBe(1);
		expect(errorRate([], [])).toBe(0);
		expect(accuracy([], [])).toBe(0);
	});
});

describe('confusion matrix (slides 63–64) on the mammal test set', () => {
	it('M1: f11 = 1, f10 = 3, f01 = 0, f00 = 6; accuracy 0.7, error rate 0.3', () => {
		const m = mammalMatrix(M1);
		expect(binaryCounts(m)).toEqual({ f11: 1, f10: 3, f01: 0, f00: 6 });
		const s = summarizeMatrix(m);
		expect(s.accuracy).toBeCloseTo(0.7, 12);
		expect(s.errorRate).toBeCloseTo(0.3, 12);
	});
	it('M2: f11 = 3, f10 = 1, f01 = 0, f00 = 6; accuracy 0.9', () => {
		const m = mammalMatrix(M2);
		expect(binaryCounts(m)).toEqual({ f11: 3, f10: 1, f01: 0, f00: 6 });
		expect(summarizeMatrix(m).accuracy).toBeCloseTo(0.9, 12);
	});
});

describe('summarizeMatrix', () => {
	it('handles several classes', () => {
		const s = summarizeMatrix([
			[5, 1, 0],
			[2, 3, 1],
			[0, 0, 4]
		]);
		expect(s).toMatchObject({ total: 16, correct: 12, wrong: 4 });
		expect(s.rowTotals).toEqual([6, 6, 4]);
		expect(s.columnTotals).toEqual([7, 4, 5]);
		expect(s.accuracy).toBe(0.75);
	});
	it('is all zero for an empty matrix', () => {
		expect(
			summarizeMatrix([
				[0, 0],
				[0, 0]
			])
		).toMatchObject({ total: 0, accuracy: 0, errorRate: 0 });
	});
});

describe('matrixFromCounts and binaryCounts', () => {
	it('round-trip', () => {
		const c = { f11: 1, f10: 2, f01: 3, f00: 4 };
		expect(binaryCounts(matrixFromCounts(c))).toEqual(c);
		expect(binaryCounts([])).toEqual({ f11: 0, f10: 0, f01: 0, f00: 0 });
	});
});

describe('confusionMatrix and tallySteps', () => {
	it('skips unknown classes and missing predictions', () => {
		expect(confusionMatrix(['a', 'x', 'b'], ['a', 'a', null], ['a', 'b'])).toEqual([
			[1, 0],
			[0, 0]
		]);
	});
	it('tallies one record per step', () => {
		const steps = tallySteps(['a', 'b', 'b'], ['a', 'a', 'b'], ['a', 'b']);
		expect(steps).toEqual([
			[
				[1, 0],
				[0, 0]
			],
			[
				[1, 0],
				[1, 0]
			],
			[
				[1, 0],
				[1, 1]
			]
		]);
	});
});
