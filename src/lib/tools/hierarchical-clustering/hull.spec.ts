import { describe, expect, it } from 'vitest';
import { convexHull, outlinePath } from './hull';

describe('hull', () => {
	it('convexHull drops inner and collinear points', () => {
		expect(
			convexHull([
				[0, 0],
				[2, 0],
				[1, 1],
				[2, 2],
				[0, 2],
				[1, 0]
			])
		).toEqual([
			[0, 0],
			[2, 0],
			[2, 2],
			[0, 2]
		]);
		expect(convexHull([[1, 1]])).toEqual([[1, 1]]);
	});
	it('outlinePath surrounds the points at the padding', () => {
		const d = outlinePath([[10, 10]], 5);
		expect(d.startsWith('M')).toBe(true);
		expect(d.endsWith('Z')).toBe(true);
		const xs = [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => Number(m[1]));
		expect(Math.max(...xs)).toBeCloseTo(15, 0);
		expect(Math.min(...xs)).toBeCloseTo(5, 0);
		expect(outlinePath([], 5)).toBe('');
	});
});
