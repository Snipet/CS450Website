import { describe, expect, it } from 'vitest';
import { SLIDE_50_SSE } from './evaluate';
import {
	DBSCAN_NAMES,
	DBSCAN_POINTS,
	SILHOUETTE_FARTHER,
	SILHOUETTE_NEAREST,
	SILHOUETTE_OWN,
	SIX_DISTANCES,
	SIX_NAMES,
	SIX_POINTS,
	SLIDE_18_CROSSES,
	SLIDE_18_INITIAL,
	SLIDE_18_PANELS,
	SLIDE_18_POINTS,
	SLIDE_18_SIZES,
	TWENTY_GROUPINGS,
	TWENTY_NAMES,
	TWENTY_POINTS
} from './lecture-data';

describe('lecture data', () => {
	it('slide 18: 150 points, six panels, sizes as drawn', () => {
		expect(SLIDE_18_POINTS).toHaveLength(150);
		expect(SLIDE_18_CROSSES).toHaveLength(6);
		expect(SLIDE_18_INITIAL).toEqual([
			[-0.08, 2.747],
			[-0.412, 1.795],
			[0.277, 2.076]
		]);
		expect(SLIDE_18_PANELS.every((p) => p.length === 150 && /^[rgb]+$/.test(p))).toBe(true);
		expect(SLIDE_18_SIZES).toEqual([
			[17, 64, 69],
			[54, 43, 53],
			[83, 29, 38],
			[96, 26, 28],
			[98, 25, 27],
			[98, 25, 27]
		]);
	});
	it('slides 7–8: twenty points and three groupings', () => {
		expect(TWENTY_POINTS).toHaveLength(20);
		expect(TWENTY_NAMES).toHaveLength(20);
		for (const g of Object.values(TWENTY_GROUPINGS)) expect(g).toHaveLength(20);
		expect(new Set(TWENTY_GROUPINGS[6]).size).toBe(6);
	});
	it('slide 41: a symmetric matrix with a zero diagonal', () => {
		expect(SIX_POINTS).toHaveLength(6);
		expect(SIX_NAMES).toHaveLength(6);
		SIX_DISTANCES.forEach((row, i) => {
			expect(row[i]).toBe(0);
			row.forEach((v, j) => expect(v).toBe(SIX_DISTANCES[j][i]));
		});
	});
	it('slides 46, 50, 51', () => {
		expect(DBSCAN_POINTS).toHaveLength(DBSCAN_NAMES.length);
		expect(SLIDE_50_SSE).toEqual([16535, 6850, 1843, 647, 584, 527, 475, 424]);
		expect([SILHOUETTE_OWN, SILHOUETTE_NEAREST, SILHOUETTE_FARTHER].map((g) => g.length)).toEqual([
			7, 7, 8
		]);
	});
});
