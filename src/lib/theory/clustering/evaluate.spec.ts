import { describe, expect, it } from 'vitest';
import {
	SLIDE_50_SSE,
	chooseK,
	elbowIndex,
	elbowRatios,
	silhouette,
	silhouetteValue
} from './evaluate';
import {
	SILHOUETTE_FARTHER,
	SILHOUETTE_I,
	SILHOUETTE_NEAREST,
	SILHOUETTE_OWN,
	SLIDE_18_POINTS,
	SLIDE_51
} from './lecture-data';
import type { Vector } from './vector';

describe('silhouette coefficient (slide 51)', () => {
	const points: Vector[] = [
		SILHOUETTE_I,
		...SILHOUETTE_OWN,
		...SILHOUETTE_NEAREST,
		...SILHOUETTE_FARTHER
	];
	const assignment = [
		0,
		...SILHOUETTE_OWN.map(() => 0),
		...SILHOUETTE_NEAREST.map(() => 1),
		...SILHOUETTE_FARTHER.map(() => 2)
	];
	const r = silhouette(points, assignment);

	it('reproduces a(i) = 1.05, b(i) = 2.55, s(i) = 0.59 for point i (golden)', () => {
		const i = r.points[0];
		expect(i.a!.toFixed(2)).toBe(SLIDE_51.a.toFixed(2));
		expect(i.b!.toFixed(2)).toBe(SLIDE_51.b.toFixed(2));
		expect(i.s.toFixed(2)).toBe(SLIDE_51.s.toFixed(2));
		expect(i.nearest).toBe(1);
		// The farther cluster is not used: its average is larger than b(i).
		expect(i.averages[2]!).toBeCloseTo(3.227, 2);
		expect(i.averages[2]!).toBeGreaterThan(i.b!);
	});

	it('the printed numbers: (2.55 − 1.05) / 2.55 = 0.588… → 0.59', () => {
		expect(silhouetteValue(SLIDE_51.a, SLIDE_51.b)).toBeCloseTo(0.5882, 4);
		expect(silhouetteValue(2, 1)).toBe(-0.5);
		expect(silhouetteValue(0, 0)).toBe(0);
	});

	it('averages per cluster and overall; s(i) is between −1 and 1', () => {
		expect(r.mean).not.toBeNull();
		expect(r.clusters).toHaveLength(3);
		for (const p of r.points) {
			expect(p.s).toBeGreaterThanOrEqual(-1);
			expect(p.s).toBeLessThanOrEqual(1);
		}
		expect(r.mean!).toBeCloseTo(r.points.reduce((a, p) => a + p.s, 0) / r.points.length);
	});

	it('a point alone in its cluster has s = 0; one cluster has no average', () => {
		const pts: Vector[] = [
			[0, 0],
			[1, 0],
			[10, 0]
		];
		const s = silhouette(pts, [0, 0, 1]);
		expect(s.points[2]).toMatchObject({ a: null, s: 0 });
		expect(s.points[0].s).toBeCloseTo((10 - 1) / 10);
		expect(silhouette(pts, [0, 0, 0]).mean).toBeNull();
		expect(silhouette(pts, [0, 0, 0]).points[0].b).toBeNull();
		// An empty cluster in between is skipped.
		expect(silhouette(pts, [0, 0, 2]).clusters).toEqual([expect.any(Number), null, 0]);
	});

	it('a misassigned point gets a negative s(i)', () => {
		const pts: Vector[] = [
			[0, 0],
			[0.2, 0],
			[5, 0],
			[5.2, 0],
			[0.1, 0.1]
		];
		expect(silhouette(pts, [0, 0, 1, 1, 1]).points[4].s).toBeLessThan(0);
	});
});

describe('elbow (slide 50)', () => {
	it('marks k = 4 on the slide’s SSE values', () => {
		expect(elbowIndex(SLIDE_50_SSE)! + 1).toBe(4);
		const ratios = elbowRatios(SLIDE_50_SSE);
		expect(ratios[0]).toBeNull();
		expect(ratios[7]).toBeNull();
		expect(ratios[3]).toBeCloseTo(1196 / 63);
	});
	it('handles flat tails and short curves', () => {
		expect(elbowIndex([10, 4, 0, 0])).toBe(2);
		expect(elbowIndex([5, 5, 5])).toBeNull();
		expect(elbowIndex([5, 1])).toBeNull();
		expect(elbowRatios([10, 4, 0, 0])[2]).toBe(Infinity);
	});
});

describe('chooseK', () => {
	it('SSE falls with k and the silhouette prefers k = 3 on the slide 18 data', () => {
		const r = chooseK(SLIDE_18_POINTS, { kMax: 6, runs: 5 });
		expect(r.map((x) => x.k)).toEqual([1, 2, 3, 4, 5, 6]);
		for (let i = 1; i < r.length; i++) expect(r[i].sse).toBeLessThan(r[i - 1].sse);
		expect(r[0].silhouette).toBeNull();
		const best = r.slice(1).reduce((a, b) => (b.silhouette! > a.silhouette! ? b : a));
		expect(best.k).toBe(3);
		expect(elbowIndex(r.map((x) => x.sse))! + 1).toBe(3);
		expect(r[2].sse).toBeCloseTo(36.586, 2);
	});
	it('stops at the number of points', () => {
		expect(
			chooseK(
				[
					[0, 0],
					[1, 1]
				],
				{ kMax: 8 }
			).map((x) => x.k)
		).toEqual([1, 2]);
	});
});
