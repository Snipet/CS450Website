import { describe, expect, it } from 'vitest';
import { evalPolynomial, fitPolynomial, meanSquaredError } from './polynomial';

describe('fitPolynomial', () => {
	it('recovers a quadratic exactly', () => {
		const xs = [0, 1, 2, 3, 4, 5];
		const ys = xs.map((x) => 2 - 3 * x + 0.5 * x * x);
		const fit = fitPolynomial(xs, ys, 2);
		for (const x of [0, 2.5, 7])
			expect(evalPolynomial(fit, x)).toBeCloseTo(2 - 3 * x + 0.5 * x * x, 8);
	});
	it('fits a line by least squares', () => {
		const fit = fitPolynomial([0, 1, 2], [0, 2, 1], 1);
		// slope 0.5, intercept 0.5
		expect(evalPolynomial(fit, 0)).toBeCloseTo(0.5, 10);
		expect(evalPolynomial(fit, 2)).toBeCloseTo(1.5, 10);
	});
	it('is the mean at degree 0', () => {
		expect(evalPolynomial(fitPolynomial([0, 1, 2, 3], [1, 2, 3, 6], 0), 9)).toBeCloseTo(3, 12);
	});
	it('lowers the degree to n − 1 and interpolates', () => {
		const fit = fitPolynomial([0, 1, 3], [1, 0, 4], 9);
		expect(fit.degree).toBe(2);
		expect(evalPolynomial(fit, 3)).toBeCloseTo(4, 9);
	});
	it('stays stable at degree 12 on [0, 1]', () => {
		const xs = Array.from({ length: 30 }, (_, i) => i / 29);
		const ys = xs.map((x) => Math.sin(2 * Math.PI * x));
		const fit = fitPolynomial(xs, ys, 12);
		const err = meanSquaredError(
			ys,
			xs.map((x) => evalPolynomial(fit, x))
		);
		expect(err).toBeLessThan(1e-8);
	});
	it('throws on no points', () => {
		expect(() => fitPolynomial([], [], 1)).toThrow();
	});
});

describe('meanSquaredError', () => {
	it('is (1/n) Σ (y − ŷ)²', () => {
		expect(meanSquaredError([1, 2, 3], [1, 4, 0])).toBeCloseTo(13 / 3, 12);
		expect(meanSquaredError([], [])).toBe(0);
	});
});
