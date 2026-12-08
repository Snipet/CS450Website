import { describe, expect, it } from 'vitest';
import {
	classColor,
	classShape,
	ellipseRadii,
	halfPlane,
	markerPath,
	plotFrame,
	regionResolution,
	regionRuns,
	starPath,
	sx,
	sy,
	tickLabel,
	toData
} from './plot';

const frame = plotFrame({ x0: 0, x1: 10, y0: 0, y1: 10 }, 600, 0);

describe('plotFrame and scales', () => {
	it('maps the bounds to the plot area and back', () => {
		expect(frame.bounds).toEqual({ x0: 0, x1: 10, y0: 0, y1: 10 });
		expect(sx(frame, 0)).toBe(frame.inner.left);
		expect(sx(frame, 10)).toBe(frame.inner.right);
		expect(sy(frame, 0)).toBe(frame.inner.bottom);
		expect(sy(frame, 10)).toBe(frame.inner.top);
		const d = toData(frame, sx(frame, 3), sy(frame, 7));
		expect(d.x).toBeCloseTo(3, 9);
		expect(d.y).toBeCloseTo(7, 9);
	});
	it('keeps the height within 0.55–0.95 of the width', () => {
		const wide = plotFrame({ x0: 0, x1: 100, y0: 0, y1: 1 }, 600);
		const tall = plotFrame({ x0: 0, x1: 1, y0: 0, y1: 100 }, 600);
		const w = (f: typeof wide) => f.inner.right - f.inner.left;
		const h = (f: typeof wide) => f.inner.bottom - f.inner.top;
		expect(h(wide) / w(wide)).toBeCloseTo(0.55, 2);
		expect(h(tall) / w(tall)).toBeCloseTo(0.95, 2);
	});
	it('scales a circle into an ellipse', () => {
		const r = ellipseRadii(frame, 1);
		expect(r.rx).toBeCloseTo((frame.inner.right - frame.inner.left) / 10, 9);
		expect(r.ry).toBeCloseTo((frame.inner.bottom - frame.inner.top) / 10, 9);
	});
});

describe('classes', () => {
	it('draws squares then circles, colors by word or palette', () => {
		expect(classShape(0)).toBe('square');
		expect(classShape(1)).toBe('circle');
		expect(classShape(7)).toBe('circle');
		expect(classColor('Red', 3)).toBe('var(--tok-4)');
		expect(classColor('black', 0)).toBe('var(--text)');
		expect(classColor('class 1', 0)).toBe('var(--tok-0)');
		expect(classColor('class 2', 1)).toBe('var(--tok-2)');
	});
	it('makes closed marker paths', () => {
		for (const s of ['square', 'circle', 'triangle', 'diamond', 'triangle-down', 'cross'] as const)
			expect(markerPath(s, 10, 10, 10)).toMatch(/^M.*Z$/);
		expect(starPath(0, 0, 10).split('L')).toHaveLength(10);
	});
});

describe('regionRuns', () => {
	it('merges equal cells along each row', () => {
		const grid = {
			cols: 3,
			rows: 2,
			bounds: frame.bounds,
			cells: Int8Array.from([0, 0, 1, -1, -1, -1])
		};
		const runs = regionRuns(frame, grid);
		expect(runs.map((r) => r.cls)).toEqual([0, 1, -1]);
		expect(runs[0].width).toBeCloseTo((2 * (frame.inner.right - frame.inner.left)) / 3, 9);
		expect(runs[2].y).toBeCloseTo(frame.inner.top + (frame.inner.bottom - frame.inner.top) / 2, 9);
	});
	it('sizes the grid by cell size', () => {
		const r = regionResolution(frame, 6);
		expect(r.cols).toBe(Math.round((frame.inner.right - frame.inner.left) / 6));
	});
});

describe('halfPlane', () => {
	it('is the part of the box where w · x + b > 0', () => {
		const poly = halfPlane(frame, { w: [1, 0], b: -5 });
		const xs = poly.map((p) => p.x);
		expect(Math.min(...xs)).toBeCloseTo(sx(frame, 5), 9);
		expect(Math.max(...xs)).toBeCloseTo(sx(frame, 10), 9);
		expect(halfPlane(frame, { w: [1, 0], b: -50 })).toEqual([]);
		expect(halfPlane(frame, { w: [0, 0], b: 1 })).toHaveLength(4);
	});
});

describe('tickLabel', () => {
	it('uses a minus sign and three decimals', () => {
		expect(tickLabel(-2.5)).toBe('−2.5');
		expect(tickLabel(0.30000000004)).toBe('0.3');
		expect(tickLabel(-0)).toBe('0');
	});
});
