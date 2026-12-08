import { describe, expect, it } from 'vitest';
import { gradientDescent1D } from '$lib/theory/neural';
import { MAX_RANGE, linearScale, niceTicks, parabola, visible, wRange } from './plot';

describe('gradient-descent chart geometry', () => {
	it('keeps the slide range −3 to 3 when every dot fits', () => {
		expect(wRange(gradientDescent1D(-2.5, 0.15, 5))).toEqual([-3, 3]);
		expect(wRange(gradientDescent1D(-2.5, 1.1, 10))).toEqual([-16, 16]);
		expect(wRange(gradientDescent1D(-2.5, 2, 100))).toEqual([-MAX_RANGE, MAX_RANGE]);
	});

	it('tells which dots are in view', () => {
		const pts = gradientDescent1D(-2.5, 2, 5);
		const range = wRange(pts);
		expect(pts.map((p) => visible(p, range))).toEqual([true, true, true, false, false, false]);
	});

	it('draws the parabola and ticks', () => {
		const sx = linearScale(-3, 3, 0, 60);
		const sy = linearScale(0, 9, 90, 0);
		const d = parabola([-3, 3], sx, sy, 2);
		expect(d).toBe('M0 0L30 90L60 0');
		expect(niceTicks(-3, 3, 6)).toEqual([-3, -2, -1, 0, 1, 2, 3]);
		expect(niceTicks(0, 9, 5)).toEqual([0, 2, 4, 6, 8, 10]);
		expect(niceTicks(1, 1)).toEqual([0, 0.5, 1, 1.5, 2]);
		expect(niceTicks(Infinity, 1)).toEqual([0]);
		expect(niceTicks(2, -2, 2)).toEqual([-2, 0, 2]);
	});
});
