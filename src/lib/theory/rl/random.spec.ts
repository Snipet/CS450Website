import { describe, expect, it } from 'vitest';
import { pick, seededRandom } from './random';

describe('random numbers', () => {
	it('repeat for a seed and stay in [0, 1)', () => {
		const a = seededRandom(7);
		const b = seededRandom(7);
		const xs = Array.from({ length: 100 }, () => a());
		expect(xs).toEqual(Array.from({ length: 100 }, () => b()));
		expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
		expect(seededRandom(8)()).not.toBe(xs[0]);
	});

	it('picks by probability', () => {
		expect(pick([0.5, 0.5], 0.2)).toBe(0);
		expect(pick([0.5, 0.5], 0.7)).toBe(1);
		expect(pick([0.3, 0.3, 0.3], 0.99)).toBe(2);
		expect(pick([0, 0], 0.5)).toBe(0);
	});
});
