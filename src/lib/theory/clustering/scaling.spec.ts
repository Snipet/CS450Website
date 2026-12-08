import { describe, expect, it } from 'vitest';
import { SCALINGS, applyScales, featureScales, isScaling, scaleFeatures, unscale } from './scaling';
import type { Vector } from './vector';

const pts: Vector[] = [
	[20, 30_000],
	[30, 90_000],
	[40, 60_000]
];

describe('feature scaling (slide 24)', () => {
	it('z-score: (x − mean) / standard deviation (population)', () => {
		const s = scaleFeatures(pts, 'z-score');
		const sd = Math.sqrt(200 / 3);
		expect(s.scales[0].center).toBe(30);
		expect(s.scales[0].spread).toBeCloseTo(sd);
		expect(s.points[0][0]).toBeCloseTo(-10 / sd);
		const col = s.points.map((p) => p[1]);
		expect(col.reduce((a, b) => a + b, 0)).toBeCloseTo(0);
		expect(col.reduce((a, b) => a + b * b, 0) / 3).toBeCloseTo(1);
	});
	it('min–max scaling to [0, 1]', () => {
		const s = scaleFeatures(pts, 'min-max');
		expect(s.points).toEqual([
			[0, 0],
			[0.5, 1],
			[1, 0.5]
		]);
	});
	it('none copies the points; constant features scale to 0', () => {
		expect(scaleFeatures(pts, 'none').points).toEqual(pts);
		const flat = scaleFeatures(
			[
				[1, 5],
				[2, 5]
			],
			'z-score'
		);
		expect(flat.constant).toEqual([1]);
		expect(flat.points.map((p) => p[1])).toEqual([0, 0]);
		expect(unscale([0.3, 0], flat.scales)[1]).toBe(5);
	});
	it('unscale inverts applyScales', () => {
		const scales = featureScales(pts, 'z-score');
		const p: Vector = [33, 71_000];
		const back = unscale(applyScales(p, scales), scales);
		expect(back[0]).toBeCloseTo(33);
		expect(back[1]).toBeCloseTo(71_000);
		expect(featureScales(pts, 'none')).toEqual([
			{ center: 0, spread: 1 },
			{ center: 0, spread: 1 }
		]);
	});
	it('isScaling', () => {
		expect(SCALINGS.every(isScaling)).toBe(true);
		expect(isScaling('log')).toBe(false);
	});
});
