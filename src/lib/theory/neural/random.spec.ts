import { describe, expect, it } from 'vitest';
import { gaussian, seededRandom, shuffled, uniform } from './random';

describe('seeded random numbers', () => {
	it('repeat for the same seed and differ between seeds', () => {
		const a = seededRandom(7);
		const b = seededRandom(7);
		const c = seededRandom(8);
		const xs = [a(), a(), a()];
		expect([b(), b(), b()]).toEqual(xs);
		expect(c()).not.toBe(xs[0]);
		for (const x of xs) expect(x >= 0 && x < 1).toBe(true);
		expect(seededRandom(NaN)()).toBe(seededRandom(0)());
	});

	it('draw uniform and normal numbers', () => {
		const r = seededRandom(1);
		for (let i = 0; i < 100; i++) {
			const u = uniform(r, -2, 3);
			expect(u >= -2 && u < 3).toBe(true);
		}
		let sum = 0;
		let sq = 0;
		const n = 4000;
		for (let i = 0; i < n; i++) {
			const g = gaussian(r);
			sum += g;
			sq += g * g;
		}
		expect(Math.abs(sum / n)).toBeLessThan(0.1);
		expect(Math.abs(sq / n - 1)).toBeLessThan(0.1);
	});

	it('shuffles a copy', () => {
		const items = [1, 2, 3, 4, 5, 6, 7, 8];
		const s = shuffled(items, seededRandom(3));
		expect(items).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
		expect([...s].sort()).toEqual(items);
		expect(shuffled(items, seededRandom(3))).toEqual(s);
		expect(shuffled([], seededRandom(3))).toEqual([]);
	});
});
