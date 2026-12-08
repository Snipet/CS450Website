import { describe, expect, it } from 'vitest';
import {
	LINKAGES,
	MAX_HIER_POINTS,
	agglomerate,
	clusterLabel,
	clusterProximity,
	crossDistances,
	cutAssignment,
	cutClusters,
	cutRange,
	euclideanMatrix,
	hierDiagnostics,
	isLinkage,
	leafOrder,
	linkageUsesCoordinates,
	shortNames,
	wardIncrease,
	type HierResult,
	type Linkage
} from './hierarchical';
import { SIX_DISTANCES, SIX_NAMES, SIX_POINTS } from './lecture-data';

const SHORT = shortNames(SIX_NAMES);
const input = { distances: SIX_DISTANCES, points: SIX_POINTS };
const run = (l: Linkage) => agglomerate(input, l);
const merges = (r: HierResult) =>
	r.merges.map(
		(m) =>
			`${clusterLabel(r.clusters[m.left].members, SHORT)}+${clusterLabel(r.clusters[m.right].members, SHORT)}`
	);
const heights = (r: HierResult, digits = 4) =>
	r.merges.map((m) => Number(m.height.toFixed(digits)));

describe('MIN on the slide 41 matrix (golden: slides 41–42)', () => {
	const r = run('min');
	it('merges {3,6}, {2,5}, then {3,6}+{2,5}, {4}, {1}', () => {
		expect(merges(r)).toEqual([
			'{3}+{6}',
			'{2}+{5}',
			'{3,6}+{2,5}',
			'{2,3,5,6}+{4}',
			'{2,3,4,5,6}+{1}'
		]);
		expect(heights(r, 2)).toEqual([0.11, 0.14, 0.15, 0.15, 0.22]);
	});
	it('records the tie with MIN({3,6},{4}) = 0.15 at the third merge (slide 42)', () => {
		const m = r.merges[2];
		expect(m.ties).toHaveLength(1);
		const [a, b] = m.ties[0];
		expect([a, b].map((id) => clusterLabel(r.clusters[id].members, SHORT))).toEqual([
			'{3,6}',
			'{4}'
		]);
	});
	it('draws the dendrogram leaves as 3 6 2 5 4 1', () => {
		expect(r.order.map((i) => SHORT[i])).toEqual(['3', '6', '2', '5', '4', '1']);
		expect(leafOrder(r.clusters, r.root)).toEqual(r.order);
	});
	it('starts from the printed matrix and updates it with MIN of the old entries', () => {
		expect(r.steps[0]).toMatchObject({ kind: 'init', active: [0, 1, 2, 3, 4, 5] });
		expect(r.steps[0].matrix).toEqual(SIX_DISTANCES);
		expect(r.steps.map((s) => s.kind)).toEqual([
			'init',
			...Array.from({ length: 5 }, () => ['merge', 'update']).flat(),
			'done'
		]);
		// After {3,6}: its row is min(d(3,x), d(6,x)).
		const u = r.steps[2];
		expect(u.kind).toBe('update');
		const row = u.updates!.map((e) => [
			clusterLabel(r.clusters[e.other].members, SHORT),
			e.value,
			e.parts
		]);
		expect(row).toEqual([
			['{1}', 0.22, [0.22, 0.23]],
			['{2}', 0.15, [0.15, 0.25]],
			['{4}', 0.15, [0.15, 0.22]],
			['{5}', 0.28, [0.28, 0.39]]
		]);
		// The slide 42 state: {1}, {2,5}, {3,6}, {4} in matrix order.
		const s = r.steps[4];
		expect(s.active.map((id) => clusterLabel(r.clusters[id].members, SHORT))).toEqual([
			'{1}',
			'{2,5}',
			'{3,6}',
			'{4}'
		]);
		expect(s.matrix[1][2]).toBe(0.15);
		expect(s.matrix[2][3]).toBe(0.15);
	});
});

describe('the other linkages on the six points (lecture map, derived)', () => {
	it('MAX: {3,6} 0.11, {2,5} 0.14, {3,6}+{4} 0.22, {2,5}+{1} 0.34, all 0.39', () => {
		const r = run('max');
		expect(merges(r)).toEqual(['{3}+{6}', '{2}+{5}', '{3,6}+{4}', '{2,5}+{1}', '{3,4,6}+{1,2,5}']);
		expect(heights(r, 2)).toEqual([0.11, 0.14, 0.22, 0.34, 0.39]);
		expect(r.merges.every((m) => m.ties.length === 0)).toBe(true);
	});
	it('group average: 0.11, 0.14, 0.185, 0.26, 0.28', () => {
		const r = run('average');
		expect(merges(r)).toEqual([
			'{3}+{6}',
			'{2}+{5}',
			'{3,6}+{4}',
			'{2,5}+{3,4,6}',
			'{2,3,4,5,6}+{1}'
		]);
		expect(heights(r, 3)).toEqual([0.11, 0.14, 0.185, 0.26, 0.28]);
		const u = r.steps[6].updates!.find(
			(e) => clusterLabel(r.clusters[e.other].members, SHORT) === '{2,5}'
		)!;
		expect(u.parts).toHaveLength(6);
	});
	it('centroid distance from the coordinates: 0.1020, 0.1432, 0.1844, 0.2387, 0.2459', () => {
		const r = run('centroid');
		expect(merges(r)).toEqual([
			'{3}+{6}',
			'{2}+{5}',
			'{3,6}+{4}',
			'{2,5}+{3,4,6}',
			'{2,3,4,5,6}+{1}'
		]);
		expect(heights(r)).toEqual([0.102, 0.1432, 0.1844, 0.2387, 0.2459]);
		expect(r.base[2][5]).toBeCloseTo(0.102, 4);
	});
	it('Ward: 0.00520, 0.01025, 0.02267, 0.05233, 0.06643 (total SSE 0.15688)', () => {
		const r = run('ward');
		expect(merges(r)).toEqual([
			'{3}+{6}',
			'{2}+{5}',
			'{3,6}+{4}',
			'{3,4,6}+{1}',
			'{2,5}+{1,3,4,6}'
		]);
		expect(heights(r, 5)).toEqual([0.0052, 0.01025, 0.02267, 0.05233, 0.06643]);
		expect(r.merges.reduce((a, m) => a + m.height, 0)).toBeCloseTo(0.15688, 5);
	});
});

describe('cutting the dendrogram (slide 33)', () => {
	const r = run('min');
	it('cutClusters and cutAssignment', () => {
		expect(cutClusters(r, 6)).toEqual([[0], [1], [2], [3], [4], [5]]);
		expect(cutClusters(r, 4)).toEqual([[0], [1, 4], [2, 5], [3]]);
		expect(cutClusters(r, 2)).toEqual([[0], [1, 2, 3, 4, 5]]);
		expect(cutClusters(r, 1)).toEqual([[0, 1, 2, 3, 4, 5]]);
		expect(cutClusters(r, 99)).toHaveLength(6);
		expect(cutAssignment(r, 2)).toEqual([0, 1, 1, 1, 1, 1]);
	});
	it('cutRange gives the heights a horizontal cut must fall between', () => {
		expect(cutRange(r, 2)).toEqual([0.15, 0.22]);
		expect(cutRange(r, 1)).toEqual([0.22, Infinity]);
		expect(cutRange(r, 6)).toEqual([0, 0.11]);
		// 3 clusters would need a cut between two merges at 0.15: impossible.
		expect(cutRange(r, 3)).toBeNull();
		expect(cutRange(r, 0)).toBeNull();
	});
});

describe('helpers', () => {
	it('shortNames keeps the numbers of p1 … p6', () => {
		expect(shortNames(SIX_NAMES)).toEqual(['1', '2', '3', '4', '5', '6']);
		expect(shortNames(['L1', 'R1'])).toEqual(['L1', 'R1']);
		expect(shortNames(['A', 'B'])).toEqual(['A', 'B']);
		expect(shortNames(['1', '2'])).toEqual(['1', '2']);
	});
	it('clusterLabel sorts and can shorten', () => {
		expect(clusterLabel([5, 2], SHORT)).toBe('{3,6}');
		expect(clusterLabel([0, 1, 2, 3, 4, 5], SHORT, 3)).toBe('{1,2,3,…}');
	});
	it('euclideanMatrix, wardIncrease, clusterProximity', () => {
		const m = euclideanMatrix([
			[0, 0],
			[3, 4]
		]);
		expect(m).toEqual([
			[0, 5],
			[5, 0]
		]);
		expect(wardIncrease(1, [0, 0], 1, [3, 4])).toBe(12.5);
		expect(clusterProximity('min', [2, 5], [1, 4], SIX_DISTANCES)).toBe(0.15);
		expect(clusterProximity('max', [2, 5], [1, 4], SIX_DISTANCES)).toBe(0.39);
		expect(clusterProximity('average', [2, 5], [3], SIX_DISTANCES)).toBeCloseTo(0.185);
		expect(clusterProximity('centroid', [0], [1], SIX_DISTANCES, SIX_POINTS)).toBeCloseTo(
			0.2343,
			4
		);
	});
	it('crossDistances lists every pair of points, one from each cluster (slides 35–37)', () => {
		// Slide 42: MIN({3,6},{2,5}) = min(0.15, 0.28, 0.25, 0.39) = 0.15 (points 0-based).
		const parts = crossDistances([2, 5], [1, 4], SIX_DISTANCES);
		expect(parts).toEqual([0.15, 0.28, 0.25, 0.39]);
		expect(Math.min(...parts)).toBe(clusterProximity('min', [2, 5], [1, 4], SIX_DISTANCES));
		expect(Math.max(...parts)).toBe(clusterProximity('max', [2, 5], [1, 4], SIX_DISTANCES));
		expect(parts.reduce((s, v) => s + v, 0) / parts.length).toBeCloseTo(
			clusterProximity('average', [2, 5], [1, 4], SIX_DISTANCES),
			12
		);
		expect(crossDistances([0], [3], SIX_DISTANCES)).toEqual([0.37]);
		expect(crossDistances([], [3], SIX_DISTANCES)).toEqual([]);
	});

	it('linkages and diagnostics', () => {
		expect(LINKAGES.every(isLinkage)).toBe(true);
		expect(isLinkage('single')).toBe(false);
		expect(LINKAGES.filter(linkageUsesCoordinates)).toEqual(['centroid', 'ward']);
		expect(hierDiagnostics({ distances: SIX_DISTANCES, points: null }, 'ward')[0].message).toMatch(
			/coordinates/
		);
		expect(hierDiagnostics({ distances: null, points: [] }, 'min')[0].message).toMatch(/no points/);
		const big = Array.from({ length: MAX_HIER_POINTS + 1 }, (_, i) => [i, 0]);
		expect(hierDiagnostics({ distances: null, points: big }, 'min')[0].message).toMatch(/At most/);
		const bad = agglomerate({ distances: SIX_DISTANCES, points: null }, 'centroid');
		expect(bad.steps).toEqual([]);
		expect(bad.diagnostics).toHaveLength(1);
	});
	it('uses Euclidean distances of the points when there is no matrix; one point gives no merges', () => {
		const r = agglomerate({ distances: null, points: SIX_POINTS }, 'min');
		// Recomputed distances merge {2} with {3,6} before {5} (a different trace from the slide's matrix).
		expect(merges(r).slice(0, 2)).toEqual(['{3}+{6}', '{3,6}+{2}']);
		const one = agglomerate({ distances: null, points: [[1, 1]] }, 'min');
		expect(one.merges).toEqual([]);
		expect(one.order).toEqual([0]);
		expect(one.steps.map((s) => s.kind)).toEqual(['init', 'done']);
	});
});
