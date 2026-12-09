import { describe, expect, it } from 'vitest';
import {
	fraction,
	gainFormula,
	gainName,
	SPLIT_INFO,
	gainRatioFormula,
	impurityFormula,
	splitInfoFormula,
	weightedFormula
} from './formulas';

describe('formulas as the slides write them', () => {
	it('entropy of Play Tennis (slide 46) and of N1 (slide 35)', () => {
		expect(impurityFormula('entropy', [9, 5])).toBe(
			'−(9/14) log₂(9/14) − (5/14) log₂(5/14) = 0.940'
		);
		expect(impurityFormula('entropy', [0, 6])).toBe('−(0/6) log₂(0/6) − (6/6) log₂(6/6) = 0');
	});

	it('Gini of the mammal root (slide 49) and misclassification of N2 (slide 35)', () => {
		expect(impurityFormula('gini', [2, 8])).toBe('1 − (2/10)² − (8/10)² = 0.32');
		expect(impurityFormula('misclassification', [1, 5])).toBe('1 − max[1/6, 5/6] = 0.167');
		expect(impurityFormula('gini', [0, 0])).toBe('0 (no records)');
		expect(impurityFormula('entropy', [1, 5], 4)).toBe(
			'−(1/6) log₂(1/6) − (5/6) log₂(5/6) = 0.6500'
		);
	});

	it('the weighted average and gain of Gives Birth (slide 50)', () => {
		expect(
			weightedFormula(
				[
					{ size: 5, impurity: 0.48 },
					{ size: 5, impurity: 0 }
				],
				0.24
			)
		).toBe('5/10 × 0.48 + 5/10 × 0 = 0.24');
		expect(gainFormula(0.32, 0.24, 0.08)).toBe('0.32 − 0.24 = 0.08');
	});

	it('split info and gain ratio (slide 43)', () => {
		expect(splitInfoFormula([4, 8, 8, 0], 1.5219280948873621)).toBe(
			'−(4/20) log₂(4/20) − (8/20) log₂(8/20) − (8/20) log₂(8/20) = 1.522'
		);
		expect(gainRatioFormula(0.6203, 1.5219, 0.4076, 4)).toBe('0.6203 / 1.5219 = 0.4076');
		expect(gainRatioFormula(0, 0, 0)).toBe('0 / 0: Split_{Info} is 0, so the ratio is 0');
		expect(SPLIT_INFO).toBe('Split_{Info}');
	});

	it('fractions and names', () => {
		expect(fraction(2.5, 7)).toBe('2.5/7');
		expect(gainName('entropy')).toBe('Information gain');
		expect(gainName('gini')).toBe('Gain');
	});
});
