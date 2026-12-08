import { describe, expect, it } from 'vitest';
import { dbscan, epsNeighbors, kDistances, withinEps } from './dbscan';
import { DBSCAN_EPS, DBSCAN_MIN_PTS, DBSCAN_NAMES, DBSCAN_POINTS } from './lecture-data';

const name = (i: number) => DBSCAN_NAMES[i];

describe('DBSCAN on the slide 46 figure (golden)', () => {
	const r = dbscan(DBSCAN_POINTS, { eps: DBSCAN_EPS, minPts: DBSCAN_MIN_PTS });

	it('labels A–H core, Bd border, N1 and N2 noise', () => {
		const by = (k: string) => r.kinds.flatMap((x, i) => (x === k ? [name(i)] : []));
		expect(by('core')).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
		expect(by('border')).toEqual(['Bd']);
		expect(by('noise')).toEqual(['N1', 'N2']);
	});

	it('counts the point itself: A, B, E and H have exactly MinPts = 4', () => {
		const counts = Object.fromEntries(r.neighbors.map((nb, i) => [name(i), nb.length]));
		expect(counts).toEqual({ A: 4, B: 4, C: 7, D: 5, E: 4, F: 6, G: 5, H: 4, Bd: 2, N1: 1, N2: 1 });
		expect(r.neighbors[0].map(name)).toEqual(['A', 'B', 'C', 'D']);
		// Counting only the other points, A, B, E and H would no longer be core.
		const strict = dbscan(DBSCAN_POINTS, { eps: 1, minPts: 5 });
		expect(['A', 'B', 'E', 'H'].map((n) => strict.kinds[DBSCAN_NAMES.indexOf(n)])).toEqual([
			'border',
			'border',
			'border',
			'border'
		]);
	});

	it('forms one cluster; Bd is attached through H', () => {
		expect(r.clusters).toEqual([[0, 1, 2, 3, 4, 5, 6, 7, 8]]);
		expect(r.cluster.slice(9)).toEqual([null, null]);
		expect(name(r.via[8]!)).toBe('H');
		expect(r.links.length).toBeGreaterThan(7);
	});

	it('steps: counts, labels for non-core points, the cluster, the attachment, done', () => {
		expect(r.steps.map((s) => s.kind)).toEqual([
			...Array.from({ length: 11 }, () => 'count'),
			'label',
			'label',
			'label',
			'cluster',
			'attach',
			'done'
		]);
		expect(r.steps.at(-1)).toEqual({ kind: 'done', clusters: 1, noise: [9, 10] });
	});

	it('stays the same for Eps from 0.95 to 1.05', () => {
		for (const eps of [0.95, 1.05]) {
			const s = dbscan(DBSCAN_POINTS, { eps, minPts: 4 });
			expect(s.kinds).toEqual(r.kinds);
		}
	});
});

describe('clusters and border points', () => {
	it('separates groups that are not linked by core points', () => {
		const pts = [
			[0, 0],
			[0.5, 0],
			[1, 0],
			[10, 0],
			[10.5, 0],
			[11, 0],
			[5, 0]
		];
		const r = dbscan(pts, { eps: 0.6, minPts: 2 });
		expect(r.clusters).toEqual([
			[0, 1, 2],
			[3, 4, 5]
		]);
		expect(r.kinds[6]).toBe('noise');
	});
	it('a border point joins the cluster of its nearest core point', () => {
		const pts = [
			[0, 0],
			[0.1, 0],
			[0.2, 0],
			[0.3, 0],
			[2.2, 0],
			[2.35, 0],
			[2.45, 0],
			[2.55, 0],
			[1.3, 0]
		];
		const r = dbscan(pts, { eps: 1, minPts: 4 });
		expect(r.neighbors[8]).toEqual([3, 4, 8]);
		expect(r.kinds[8]).toBe('border');
		expect(r.via[8]).toBe(4);
		expect(r.cluster[8]).toBe(1);
		expect(r.clusters).toEqual([
			[0, 1, 2, 3],
			[4, 5, 6, 7, 8]
		]);
	});
	it('Manhattan distance', () => {
		const r = dbscan(
			[
				[0, 0],
				[0.6, 0.6]
			],
			{ eps: 1, minPts: 2, metric: 'manhattan' }
		);
		expect(r.kinds).toEqual(['noise', 'noise']);
	});
});

describe('helpers', () => {
	it('withinEps uses ≤', () => {
		expect(withinEps(1, 1)).toBe(true);
		expect(withinEps(1.0001, 1)).toBe(false);
	});
	it('epsNeighbors includes the point', () => {
		expect(epsNeighbors(DBSCAN_POINTS, 8, 1)).toEqual([7, 8]);
	});
	it('kDistances: sorted k-th nearest neighbor distances (slide 47)', () => {
		const d = kDistances(
			[
				[0, 0],
				[1, 0],
				[3, 0]
			],
			1
		);
		expect(d).toEqual([2, 1, 1]);
		expect(kDistances([[0, 0]], 1)).toEqual([]);
	});
});
