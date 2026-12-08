import { describe, expect, it } from 'vitest';
import { count, fixed, large, millions, trim, vector } from './format';
import { draws, seededRandom } from './random';

describe('format', () => {
	it('fixed: decimals, Unicode minus, infinities, no negative zero', () => {
		expect(fixed(0.66524, 3)).toBe('0.665');
		expect(fixed(-0.4, 2)).toBe('−0.40');
		expect(fixed(-0.0001, 2)).toBe('0.00');
		expect(fixed(Infinity, 2)).toBe('∞');
		expect(fixed(-Infinity, 2)).toBe('−∞');
		expect(fixed(Number.NaN, 2)).toBe('—');
	});

	it('trim drops trailing zeros', () => {
		expect(trim(2)).toBe('2');
		expect(trim(0.5)).toBe('0.5');
		expect(trim(-1.25)).toBe('−1.25');
		expect(trim(1.41421356, 2)).toBe('1.41');
		expect(trim(-Infinity)).toBe('−∞');
	});

	it('vector writes brackets as the slides do', () => {
		expect(vector([2, 1])).toBe('[2, 1]');
		expect(vector([0.90997, 0.33476], 2)).toBe('[0.91, 0.33]');
		expect(vector([-1, 0.5])).toBe('[−1, 0.5]');
	});

	it('large switches to powers of ten', () => {
		expect(large(20.0855)).toBe('20.09');
		expect(large(1.4e65)).toBe('1.4 × 10⁶⁵');
		expect(large(Infinity)).toBe('∞');
	});

	it('count and millions', () => {
		expect(count(50257)).toBe('50,257');
		expect(millions(38_597_376)).toBe('38.6 million');
		expect(millions(1.5e9)).toBe('1.5 billion');
	});
});

describe('random', () => {
	it('is reproducible and in [0, 1)', () => {
		expect(draws(42, 5)).toEqual(draws(42, 5));
		expect(draws(42, 5)).not.toEqual(draws(43, 5));
		for (const u of draws(1, 200)) {
			expect(u).toBeGreaterThanOrEqual(0);
			expect(u).toBeLessThan(1);
		}
		const next = seededRandom(9);
		expect(next()).toBe(draws(9, 1)[0]);
		expect(draws(1, -3)).toEqual([]);
	});
});
