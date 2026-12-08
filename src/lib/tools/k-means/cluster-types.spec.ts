import { describe, expect, it } from 'vitest';
import { clusterTypeFigures } from './cluster-types';

const d = (a: { x: number; y: number }, b: { x: number; y: number }) =>
	Math.hypot(a.x - b.x, a.y - b.y);

describe('clusterTypeFigures', () => {
	const [well, center, contiguous] = clusterTypeFigures();

	it('well-separated: every point is closer to all points of its cluster than to any other point', () => {
		for (const p of well.points) {
			const own = well.points.filter((q) => q !== p && q.cluster === p.cluster);
			const other = well.points.filter((q) => q.cluster !== p.cluster);
			expect(Math.max(...own.map((q) => d(p, q)))).toBeLessThan(
				Math.min(...other.map((q) => d(p, q)))
			);
		}
	});

	it('center-based: every point is closer to its own center', () => {
		for (const p of center.points) {
			const [c0, c1] = center.centers.map((c) => d(p, c));
			expect(p.cluster === 0 ? c0 < c1 : c1 < c0).toBe(true);
		}
	});

	it('contiguous: every point has a neighbor in its cluster closer than any other cluster’s point', () => {
		for (const p of contiguous.points) {
			const own = contiguous.points.filter((q) => q !== p && q.cluster === p.cluster);
			const other = contiguous.points.filter((q) => q.cluster !== p.cluster);
			expect(Math.min(...own.map((q) => d(p, q)))).toBeLessThan(
				Math.min(...other.map((q) => d(p, q)))
			);
		}
	});

	it('is reproducible and cites slides 13–15', () => {
		expect(clusterTypeFigures()).toEqual(clusterTypeFigures());
		expect([well, center, contiguous].map((f) => f.slide)).toEqual([13, 14, 15]);
	});
});
