import { describe, expect, it } from 'vitest';
import { gaussian, range, seededRandom, shuffled } from './random';

describe('seededRandom', () => {
	it('repeats for the same seed and stays in [0, 1)', () => {
		const a = seededRandom(42);
		const b = seededRandom(42);
		for (let i = 0; i < 100; i++) {
			const v = a();
			expect(v).toBe(b());
			expect(v).toBeGreaterThanOrEqual(0);
			expect(v).toBeLessThan(1);
		}
		expect(seededRandom(Number.NaN)()).toBe(seededRandom(0)());
	});
});

describe('gaussian', () => {
	it('has mean near 0 and variance near 1', () => {
		const rand = seededRandom(7);
		const xs = Array.from({ length: 5000 }, () => gaussian(rand));
		const mean = xs.reduce((a, x) => a + x, 0) / xs.length;
		const variance = xs.reduce((a, x) => a + (x - mean) ** 2, 0) / xs.length;
		expect(Math.abs(mean)).toBeLessThan(0.05);
		expect(Math.abs(variance - 1)).toBeLessThan(0.08);
	});
});

describe('shuffled and range', () => {
	it('permutes a copy', () => {
		const items = range(10);
		const s = shuffled(items, seededRandom(1));
		expect(items).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
		expect([...s].sort((a, b) => a - b)).toEqual(items);
		expect(range(-2)).toEqual([]);
	});
});
