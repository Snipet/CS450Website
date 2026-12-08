import { describe, expect, it } from 'vitest';
import { discountedReturn } from '$lib/theory/rl';
import { returnFormula, superscript } from './discount-view';

describe('the return formula', () => {
	it('writes each term with its power of γ', () => {
		expect(returnFormula(discountedReturn([0, 0, 10], 0.9).terms, 0.9)).toBe(
			'0 + 0.9 × 0 + 0.9² × 10'
		);
		expect(returnFormula(discountedReturn([-1, 2], 0.5).terms, 0.5)).toBe('(−1) + 0.5 × 2');
		expect(returnFormula(discountedReturn([1, 1, 1], 0.5).terms, 0.5, 2)).toBe('1 + 0.5 × 1 + …');
	});

	it('writes superscripts', () => {
		expect(superscript(12)).toBe('¹²');
		expect(superscript(0)).toBe('⁰');
	});
});
