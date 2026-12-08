import { describe, expect, it } from 'vitest';
import type { ComplexitySweep } from '$lib/theory/learning';
import { errorChart, seriesPath } from './chart';

const level = (
	value: number,
	trainError: number,
	validationError: number,
	testError = validationError
) => ({
	value,
	trainError,
	validationError,
	testError,
	size: value
});

const sweep: ComplexitySweep = {
	family: 'tree',
	levels: [level(0, 0.4, 0.42), level(1, 0.2, 0.25), level(2, 0.05, 0.3)],
	best: 1
};

describe('errorChart', () => {
	it('places levels left to right and errors bottom to top', () => {
		const c = errorChart(sweep, 600, false);
		expect(c.xs[0]).toBeLessThan(c.xs[1]);
		expect(c.series.map((s) => s.key)).toEqual(['train', 'validation']);
		const [train] = c.series;
		expect(train.points[0].y).toBeLessThan(train.points[2].y);
		expect(c.yTicks[0]).toMatchObject({ value: 0, y: c.inner.bottom });
		expect(c.clipped).toBe(false);
	});
	it('adds the test series on request', () => {
		expect(errorChart(sweep, 600, true).series.map((s) => s.key)).toEqual([
			'train',
			'validation',
			'test'
		]);
	});
	it('caps huge errors and flags them', () => {
		const wild: ComplexitySweep = {
			family: 'polynomial',
			levels: [level(0, 0.5, 0.5), level(1, 0.1, 0.12), level(12, 0, 900)],
			best: 1
		};
		const c = errorChart(wild, 600, false);
		expect(c.yMax).toBeLessThan(10);
		const p = c.series[1].points[2];
		expect(p.clipped).toBe(true);
		expect(p.y).toBe(c.inner.top);
		expect(c.clipped).toBe(true);
	});
	it('writes a path through the points', () => {
		const c = errorChart(sweep, 600, false);
		expect(seriesPath(c.series[0])).toMatch(/^M[\d.]+ [\d.]+L[\d.]+ [\d.]+L[\d.]+ [\d.]+$/);
	});
});
