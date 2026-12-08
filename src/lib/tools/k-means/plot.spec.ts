import { describe, expect, it } from 'vitest';
import {
	SHAPES,
	clusterColor,
	clusterShape,
	clusterSoft,
	crossPath,
	dataBounds,
	markerPath,
	nearestPoint,
	niceStep,
	plotFrame,
	tickDigits,
	tickText,
	ticks,
	xPath
} from './plot';

describe('plot geometry', () => {
	it('nice steps and ticks', () => {
		expect(niceStep(10, 5)).toBe(2);
		expect(niceStep(0)).toBe(1);
		expect(ticks(-0.46, 3.02, 7)).toEqual([0, 0.5, 1, 1.5, 2, 2.5, 3]);
		expect(tickDigits(0.5)).toBe(1);
		expect(tickDigits(0.05)).toBe(2);
		expect(tickDigits(10)).toBe(0);
		expect(tickText(-0.5, [-1, -0.5, 0])).toBe('−0.5');
		expect(tickText(20000, [0, 20000])).toBe('20,000');
	});

	it('dataBounds pads the points; one point gets a box', () => {
		expect(
			dataBounds([
				[0, 0],
				[10, 5]
			])
		).toEqual({ x0: -0.6, x1: 10.6, y0: -0.3, y1: 5.3 });
		const one = dataBounds([[2, 2]]);
		expect(one.x1 - one.x0).toBeGreaterThan(0);
		expect(dataBounds([])).toEqual({ x0: 0, x1: 1, y0: 0, y1: 1 });
	});

	it('plotFrame keeps one scale on both axes when asked', () => {
		const f = plotFrame(
			{ x0: 0, x1: 26, y0: 0, y1: 6 },
			{ width: 560, equal: true, minRatio: 0.3 }
		);
		expect(f.ux).toBeCloseTo(f.uy);
		expect(f.sx(0)).toBe(f.margin.left);
		expect(f.sy(f.y0)).toBeCloseTo(f.height - f.margin.bottom);
		// A tall data set is limited to maxRatio and the x range widens.
		const tall = plotFrame(
			{ x0: 0, x1: 1, y0: 0, y1: 10 },
			{ width: 400, equal: true, maxRatio: 1 }
		);
		expect(tall.x1 - tall.x0).toBeCloseTo(10);
		expect(tall.ux).toBeCloseTo(tall.uy);
		const free = plotFrame({ x0: 0, x1: 1, y0: 0, y1: 100 }, { width: 400, height: 200 });
		expect(free.height).toBe(200 + free.margin.top + free.margin.bottom);
	});

	it('markers, crosses and colors', () => {
		for (let s = 0; s < SHAPES + 1; s++) expect(markerPath(s, 10, 10, 4)).toMatch(/^M.*Z$/);
		expect(crossPath(0, 0, 2)).toBe('M-2 0H2M0 -2V2');
		expect(xPath(0, 0, 1)).toBe('M-1 -1L1 1M-1 1L1 -1');
		expect(clusterColor(7)).toBe('var(--tok-1)');
		expect(clusterSoft(-1)).toBe('var(--tok-5-soft)');
		expect([0, 1, 5, 6, 7].map(clusterShape)).toEqual([0, 1, 5, 1, 2]);
	});

	it('nearestPoint within a radius', () => {
		const frame = { sx: (v: number) => v * 10, sy: (v: number) => v * 10 };
		const pts = [
			[0, 0],
			[5, 5]
		];
		expect(nearestPoint(pts, frame, 48, 49)).toBe(1);
		expect(nearestPoint(pts, frame, 25, 25)).toBeNull();
	});
});
