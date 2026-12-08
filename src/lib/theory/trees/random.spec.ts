import { describe, expect, it } from 'vitest';
import { sampleWithoutReplacement, seededRandom } from './random';

describe('seededRandom', () => {
	it('repeats for a seed and stays in [0, 1)', () => {
		const a = seededRandom(42);
		const b = seededRandom(42);
		const xs = Array.from({ length: 100 }, () => a());
		expect(Array.from({ length: 100 }, () => b())).toEqual(xs);
		expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
		expect(seededRandom(1)()).not.toBe(seededRandom(2)());
	});
});

describe('sampleWithoutReplacement', () => {
	it('draws k distinct items', () => {
		const r = seededRandom(3);
		const s = sampleWithoutReplacement([1, 2, 3, 4, 5], 3, r);
		expect(s).toHaveLength(3);
		expect(new Set(s).size).toBe(3);
		expect(sampleWithoutReplacement([1, 2], 5, r).sort()).toEqual([1, 2]);
		expect(sampleWithoutReplacement([1, 2], -1, r)).toEqual([]);
	});
});
