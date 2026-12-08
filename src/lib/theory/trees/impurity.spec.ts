import { describe, expect, it } from 'vitest';
import {
	IMPURITY_MEASURES,
	MEASURE_NAMES,
	binaryImpurity,
	entropy,
	entropyTerms,
	gain,
	gainRatio,
	gini,
	impurity,
	maxImpurity,
	misclassification,
	splitInfo,
	weightedImpurity
} from './impurity';

const r3 = (x: number) => Math.round(x * 1000) / 1000;

describe('impurity measures (Decision Trees, slide 35)', () => {
	it('N1 (0, 6) is pure: all three measures are 0', () => {
		expect(gini([0, 6])).toBe(0);
		expect(entropy([0, 6])).toBe(0);
		expect(misclassification([0, 6])).toBe(0);
	});

	it('N2 (1, 5): Gini 0.278, Entropy 0.650, Misclassification 0.167', () => {
		expect(r3(gini([1, 5]))).toBe(0.278);
		expect(r3(entropy([1, 5]))).toBe(0.65);
		expect(r3(misclassification([1, 5]))).toBe(0.167);
	});

	it('N3 (3, 3): Gini 0.5, Entropy 1, Misclassification 0.5', () => {
		expect(gini([3, 3])).toBeCloseTo(0.5, 12);
		expect(entropy([3, 3])).toBeCloseTo(1, 12);
		expect(misclassification([3, 3])).toBeCloseTo(0.5, 12);
	});

	it('impurity() dispatches on the measure, and an empty node is 0', () => {
		expect(impurity('entropy', [9, 5])).toBeCloseTo(0.94029, 5);
		expect(impurity('gini', [2, 8])).toBeCloseTo(0.32, 12);
		expect(impurity('misclassification', [2, 8])).toBeCloseTo(0.2, 12);
		for (const m of IMPURITY_MEASURES) expect(impurity(m, [0, 0])).toBe(0);
		expect(MEASURE_NAMES.gini).toBe('Gini');
	});
});

describe('entropy examples (slides 29, 46, 49)', () => {
	it('52 cards: log₂ 52 = 5.70; the slide’s 5.65 uses p rounded to 0.019', () => {
		expect(entropy(Array(52).fill(1))).toBeCloseTo(Math.log2(52), 12);
		const rounded = -52 * 0.019 * Math.log2(0.019);
		expect(Math.round(rounded * 100) / 100).toBe(5.65);
	});

	it('4 suits: 2', () => {
		expect(entropy([13, 13, 13, 13])).toBeCloseTo(2, 12);
	});

	it('Play Tennis 9 Yes, 5 No: 0.940; mammals 2 Yes, 8 No: Gini .32', () => {
		expect(r3(entropy([9, 5]))).toBe(0.94);
		expect(gini([2, 8])).toBeCloseTo(0.32, 12);
	});
});

describe('binary impurity curves (slide 36)', () => {
	it('all three peak at p = 0.5 and are 0 at p = 0 and 1', () => {
		expect(binaryImpurity('entropy', 0.5)).toBeCloseTo(1, 12);
		expect(binaryImpurity('gini', 0.5)).toBeCloseTo(0.5, 12);
		expect(binaryImpurity('misclassification', 0.5)).toBeCloseTo(0.5, 12);
		for (const m of IMPURITY_MEASURES) {
			expect(binaryImpurity(m, 0)).toBe(0);
			expect(binaryImpurity(m, 1)).toBe(0);
		}
		expect(binaryImpurity('gini', 0.3)).toBeCloseTo(2 * 0.3 * 0.7, 12);
		expect(binaryImpurity('entropy', 1.5)).toBe(0);
	});

	it('maxImpurity is reached by equal classes', () => {
		expect(maxImpurity('entropy', 4)).toBe(2);
		expect(maxImpurity('gini', 2)).toBe(0.5);
		expect(maxImpurity('misclassification', 3)).toBeCloseTo(2 / 3, 12);
		expect(maxImpurity('gini', 1)).toBe(0);
	});
});

describe('gain (slides 31, 38, 43)', () => {
	it('spam, Contains Images: IG = 1 − (2/6 × 1 + 4/6 × 1) = 0 (slide 32)', () => {
		expect(
			weightedImpurity('entropy', [
				[1, 1],
				[2, 2]
			])
		).toBeCloseTo(1, 12);
		expect(
			gain(
				'entropy',
				[3, 3],
				[
					[1, 1],
					[2, 2]
				]
			)
		).toBe(0);
	});

	it('Play Tennis, Outlook: 0.247 (slide 47)', () => {
		const g = gain(
			'entropy',
			[9, 5],
			[
				[2, 3],
				[4, 0],
				[3, 2]
			]
		);
		expect(r3(g)).toBe(0.247);
	});

	it('mammals, Gives Birth: .32 − .24 = .08 with Gini (slide 50)', () => {
		expect(
			weightedImpurity('gini', [
				[2, 3],
				[0, 5]
			])
		).toBeCloseTo(0.24, 12);
		expect(
			gain(
				'gini',
				[2, 8],
				[
					[2, 3],
					[0, 5]
				]
			)
		).toBeCloseTo(0.08, 12);
	});

	it('split info and gain ratio: Car Type 0.4076 (slides 42–43)', () => {
		const info = splitInfo([4, 8, 8]);
		expect(info).toBeCloseTo(1.5219, 4);
		const g = gain(
			'entropy',
			[10, 10],
			[
				[1, 3],
				[8, 0],
				[1, 7]
			]
		);
		expect(gainRatio(g, info)).toBeCloseTo(0.4076, 4);
		expect(gainRatio(0.5, 0)).toBe(0);
		expect(weightedImpurity('gini', [])).toBe(0);
	});
});

describe('entropyTerms (slides 28, 46)', () => {
	it('writes out −(9/14) log₂(9/14) − (5/14) log₂(5/14) = 0.410 + 0.531 = 0.940', () => {
		const [yes, no] = entropyTerms([9, 5]);
		expect(yes.count).toBe(9);
		expect(yes.p).toBeCloseTo(9 / 14, 12);
		expect(yes.log).toBeCloseTo(-0.6374, 4);
		expect(r3(yes.term)).toBe(0.41);
		expect(no.log).toBeCloseTo(-1.4854, 4);
		expect(r3(no.term)).toBe(0.531);
		expect(yes.term + no.term).toBeCloseTo(entropy([9, 5]), 12);
	});

	it('a class with no records has no logarithm and adds 0 (0 log 0 = 0, slide 34)', () => {
		const terms = entropyTerms([0, 6]);
		expect(terms[0]).toEqual({ count: 0, p: 0, log: null, term: 0 });
		expect(terms[1].p).toBe(1);
		expect(terms[1].log).toBe(0);
		expect(terms[1].term).toBe(0);
		expect(entropyTerms([0, 0]).every((t) => t.p === 0 && t.log === null)).toBe(true);
	});

	it('sums to the entropy for any counts', () => {
		for (const counts of [
			[1, 5],
			[3, 3],
			[2, 3, 5],
			[1, 1, 1, 1]
		]) {
			const sum = entropyTerms(counts).reduce((s, t) => s + t.term, 0);
			expect(sum).toBeCloseTo(entropy(counts), 12);
		}
	});
});
