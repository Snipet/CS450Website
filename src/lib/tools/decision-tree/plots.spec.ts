import { describe, expect, it } from 'vitest';
import { niceBounds, niceStep, polyline, sampleCurve, scale, ticks } from './plots';

describe('plot geometry', () => {
	it('nice steps and ticks', () => {
		expect(niceStep(1, 5)).toBeCloseTo(0.2, 12);
		expect(niceStep(4, 4)).toBe(1);
		expect(niceStep(0)).toBe(1);
		expect(niceStep(70, 5)).toBe(20);
		expect(ticks(-2, 2, 4)).toEqual([-2, -1, 0, 1, 2]);
		expect(ticks(0, 1, 5)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
	});

	it('bounds around points on whole steps', () => {
		expect(
			niceBounds([
				{ x: 0.07, y: 0.09 },
				{ x: 0.92, y: 0.92 }
			])
		).toEqual({ x0: 0, x1: 1, y0: 0, y1: 1 });
		expect(niceBounds([])).toEqual({ x0: 0, x1: 1, y0: 0, y1: 1 });
		const one = niceBounds([{ x: 3, y: 3 }]);
		expect(one.x0).toBeLessThan(3);
		expect(one.x1).toBeGreaterThan(3);
	});

	it('scales, polylines, and sampled curves', () => {
		const s = scale(0, 10, 0, 100);
		expect(s(5)).toBe(50);
		expect(scale(1, 1, 0, 100)(5)).toBe(0);
		expect(
			polyline(
				[
					{ x: 0, y: 0 },
					{ x: 1, y: 2 }
				],
				(v) => v * 10,
				(v) => 100 - v * 10
			)
		).toBe('0,100 10,80');
		const c = sampleCurve((p) => p * p, 4);
		expect(c).toHaveLength(5);
		expect(c[4]).toEqual({ x: 1, y: 1 });
	});
});
