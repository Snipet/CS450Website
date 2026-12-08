import { describe, expect, it } from 'vitest';
import {
	EMPTY_RULES,
	INIT_METHODS,
	MAX_K,
	STOP_RULES,
	assignPoints,
	closestCentroid,
	clusterMembers,
	clusterSizes,
	clusterSse,
	isEmptyClusterRule,
	isInitMethod,
	isStopRule,
	kMeans,
	kMeansPlusPlus,
	randomPoints,
	runKMeans,
	seedWeights,
	settingsDiagnostics,
	sse,
	type AssignStep,
	type SeedStep,
	type UpdateStep
} from './kmeans';
import {
	SLIDE_18_CROSSES,
	SLIDE_18_INITIAL,
	SLIDE_18_PANELS,
	SLIDE_18_POINTS,
	SLIDE_18_SIZES,
	TWENTY_GROUPINGS,
	TWENTY_POINTS
} from './lecture-data';
import { meanOf, type Vector } from './vector';

const assigns = (steps: readonly { kind: string }[]) =>
	steps.filter((s): s is AssignStep => s.kind === 'assign');

describe('slide 18: k-means from the panel 1 crosses (golden)', () => {
	const r = kMeans(SLIDE_18_POINTS, SLIDE_18_INITIAL);

	it('converges after 6 iterations with sizes 98 / 25 / 27', () => {
		expect(r.reason).toBe('unchanged');
		expect(r.iterations).toBe(6);
		expect(r.sizes).toEqual([98, 25, 27]);
	});

	it('ends at the centroids of the slide’s last panel (±0.03) and of the lecture map (±0.005)', () => {
		const expected: Vector[] = [
			[-0.032, 1.99],
			[-0.994, 0.024],
			[0.967, 0.085]
		];
		r.centroids.forEach((c, j) => {
			expect(c[0]).toBeCloseTo(expected[j][0], 2);
			expect(c[1]).toBeCloseTo(expected[j][1], 2);
			expect(Math.abs(c[0] - SLIDE_18_CROSSES[5][j][0])).toBeLessThan(0.03);
			expect(Math.abs(c[1] - SLIDE_18_CROSSES[5][j][1])).toBeLessThan(0.06);
		});
	});

	it('gives the per-iteration cluster sizes of the recomputed run', () => {
		expect(assigns(r.steps).map((s) => s.sizes)).toEqual([
			[17, 65, 68],
			[54, 44, 52],
			[85, 29, 36],
			[97, 26, 27],
			[98, 25, 27],
			[98, 25, 27]
		]);
	});

	it('is within two points of the sizes drawn on each panel', () => {
		assigns(r.steps).forEach((s, t) =>
			s.sizes.forEach((n, j) => expect(Math.abs(n - SLIDE_18_SIZES[t][j])).toBeLessThanOrEqual(2))
		);
	});

	it('matches the figure: the means of each panel’s clusters are the next panel’s crosses (±0.01)', () => {
		for (let t = 0; t < 5; t++) {
			const panel = SLIDE_18_PANELS[t];
			for (let j = 0; j < 3; j++) {
				const members = [...panel].flatMap((c, i) => ('rgb'[j] === c ? [i] : []));
				const m = meanOf(SLIDE_18_POINTS, members);
				expect(Math.abs(m[0] - SLIDE_18_CROSSES[t + 1][j][0])).toBeLessThan(0.01);
				expect(Math.abs(m[1] - SLIDE_18_CROSSES[t + 1][j][1])).toBeLessThan(0.01);
			}
		}
	});

	it('records assign, update and stop steps with a falling SSE', () => {
		expect(r.steps.map((s) => s.kind)).toEqual([
			...Array.from({ length: 6 }, () => ['assign', 'update']).flat(),
			'stop'
		]);
		const history = r.history.map((h) => h.sseUpdate);
		for (let i = 1; i < history.length; i++) expect(history[i]).toBeLessThanOrEqual(history[i - 1]);
		expect(r.sse).toBeCloseTo(36.586, 2);
		expect(r.history[0].changed).toBe(150);
		expect(r.history[5].changed).toBe(0);
		expect(r.history[5].maxMove).toBe(0);
	});
});

describe('slide 21: a good start versus a poor start', () => {
	it('splits the top group and merges the bottom ones from a poor start, with a larger SSE', () => {
		const good = kMeans(SLIDE_18_POINTS, SLIDE_18_INITIAL);
		const poor = kMeans(SLIDE_18_POINTS, [
			[0, 2.6],
			[0, 1.4],
			[0, 0]
		]);
		expect(poor.reason).toBe('unchanged');
		expect(poor.sizes).toEqual([49, 50, 51]);
		expect(poor.sse).toBeCloseTo(73.84, 2);
		expect(poor.sse).toBeGreaterThan(2 * good.sse - 1);
		// The bottom cluster holds all 50 bottom points (and one stray top point).
		expect(poor.centroids[2][0]).toBeCloseTo(0.008, 2);
		expect(poor.centroids[2][1]).toBeCloseTo(0.033, 2);
	});
});

describe('slides 7–8: the twenty points', () => {
	for (const k of [2, 4, 6] as const) {
		it(`reaches the slide’s ${k}-cluster grouping from the first point of each group`, () => {
			const groups = TWENTY_GROUPINGS[k];
			const letters = [...new Set(groups)];
			const init = letters.map((l) => TWENTY_POINTS[groups.indexOf(l)]);
			const r = kMeans(TWENTY_POINTS, init);
			expect(r.assignment.map((a) => letters[a]).join('')).toBe(groups);
		});
	}
});

describe('assignment and SSE', () => {
	const pts: Vector[] = [
		[0, 0],
		[2, 0],
		[1, 0],
		[10, 0]
	];
	it('closestCentroid breaks ties toward the lowest index', () => {
		expect(
			closestCentroid(
				[1, 0],
				[
					[0, 0],
					[2, 0]
				],
				'euclidean'
			)
		).toBe(0);
		expect(
			closestCentroid(
				[1, 1],
				[
					[3, 3],
					[0, 0]
				],
				'manhattan'
			)
		).toBe(1);
	});
	it('assignPoints, clusterSizes, clusterMembers, clusterSse, sse', () => {
		const c: Vector[] = [
			[0, 0],
			[10, 0]
		];
		const a = assignPoints(pts, c);
		expect(a).toEqual([0, 0, 0, 1]);
		expect(clusterSizes(a, 2)).toEqual([3, 1]);
		expect(clusterMembers(a, 3)).toEqual([[0, 1, 2], [3], []]);
		expect(clusterSse(pts, a, c)).toEqual([5, 0]);
		expect(sse(pts, a, c)).toBe(5);
		expect(sse([[1, 1]], [0], [[0, 0]], 'manhattan')).toBe(4);
	});
	it('Manhattan distance can assign differently from Euclidean', () => {
		const c: Vector[] = [
			[0, 0],
			[3, 3]
		];
		// (2.2, 0): Euclidean 2.2 vs 3.07 → c1; Manhattan 2.2 vs 3.8 → c1. (2, 1.9): E 2.76 vs 1.49, M 3.9 vs 2.1.
		expect(assignPoints([[1.8, 1.8]], c, 'euclidean')).toEqual([1]);
		expect(assignPoints([[2.9, 0]], c, 'euclidean')).toEqual([0]);
		expect(assignPoints([[2.6, 0]], c, 'manhattan')).toEqual([0]);
		expect(assignPoints([[2.6, 0.5]], c, 'manhattan')).toEqual([1]);
	});
});

describe('stop rules (slides 17 and 22)', () => {
	it('“until only 1% of the points change clusters” stops no later than “centroids don’t change”', () => {
		const a = kMeans(SLIDE_18_POINTS, SLIDE_18_INITIAL, { stop: 'unchanged' });
		const b = kMeans(SLIDE_18_POINTS, SLIDE_18_INITIAL, { stop: 'one-percent' });
		expect(b.reason).toBe('one-percent');
		// Iteration 5 moves 1 point (98/25/27 after 97/26/27): ≤ 1.5 = 1% of 150.
		expect(b.iterations).toBe(5);
		expect(a.iterations).toBe(6);
		expect(b.history[4].changed).toBeLessThanOrEqual(1);
		expect(b.steps.at(-1)).toMatchObject({ kind: 'stop', reason: 'one-percent' });
	});
	it('stops at the iteration limit', () => {
		const r = kMeans(SLIDE_18_POINTS, SLIDE_18_INITIAL, { maxIterations: 2 });
		expect(r.reason).toBe('limit');
		expect(r.iterations).toBe(2);
	});
	it('can skip the step trace', () => {
		const r = kMeans(SLIDE_18_POINTS, SLIDE_18_INITIAL, { record: false });
		expect(r.steps).toEqual([]);
		expect(r.history).toHaveLength(6);
	});
});

describe('empty clusters (slide 28)', () => {
	const pts: Vector[] = [
		[0, 0],
		[1, 0],
		[0, 1],
		[10, 10],
		[11, 10],
		[30, 0]
	];
	const init: Vector[] = [
		[0, 0],
		[10, 10],
		[100, 100]
	];
	it('keep: the centroid stays where it is and the cluster stays empty', () => {
		const r = kMeans(pts, init, { empty: 'keep' });
		const u = r.steps.find((s): s is UpdateStep => s.kind === 'update')!;
		expect(u.empty).toEqual([{ cluster: 2, rule: 'keep', point: null }]);
		expect(r.centroids[2]).toEqual([100, 100]);
		expect(r.sizes[2]).toBe(0);
	});
	it('farthest: the point farthest from its closest centroid becomes the centroid', () => {
		const r = kMeans(pts, init, { empty: 'farthest' });
		const u = r.steps.find((s): s is UpdateStep => s.kind === 'update')!;
		expect(u.empty[0]).toMatchObject({ cluster: 2, rule: 'farthest', point: 5 });
		expect(r.sizes).toEqual([3, 2, 1]);
	});
	it('highest-sse: a point of the highest-SSE cluster (the one farthest from its centroid)', () => {
		const r = kMeans(pts, init, { empty: 'highest-sse' });
		const u = r.steps.find((s): s is UpdateStep => s.kind === 'update')!;
		// Cluster 2 holds (10,10), (11,10), (30,0): the highest SSE; (30,0) is farthest from its mean.
		expect(u.empty[0]).toMatchObject({ cluster: 2, rule: 'highest-sse', point: 5, from: 1 });
		expect(r.sizes).toEqual([3, 2, 1]);
	});
	it('falls back to keeping the centroid when no point can be used', () => {
		const same: Vector[] = [
			[1, 1],
			[1, 1]
		];
		const r = kMeans(
			same,
			[
				[1, 1],
				[5, 5]
			],
			{ empty: 'highest-sse' }
		);
		expect(r.centroids[1]).toEqual([5, 5]);
		const f = kMeans(
			same,
			[
				[1, 1],
				[5, 5]
			],
			{ empty: 'farthest' }
		);
		expect(f.centroids[1]).toEqual([5, 5]);
	});
});

describe('initialization', () => {
	it('randomPoints picks k distinct points, reproducibly', () => {
		const a = randomPoints(150, 3, 7);
		expect(new Set(a).size).toBe(3);
		expect(randomPoints(150, 3, 7)).toEqual(a);
		expect(randomPoints(150, 3, 8)).not.toEqual(a);
		expect(randomPoints(2, 5, 1)).toHaveLength(2);
	});

	it('seedWeights gives D(x)² to the nearest chosen centroid', () => {
		expect(
			seedWeights(
				[
					[0, 0],
					[3, 4],
					[1, 1]
				],
				[[0, 0]]
			)
		).toEqual([0, 25, 2]);
		expect(seedWeights([[3, 4]], [[0, 0]], 'manhattan')).toEqual([49]);
	});

	it('k-means++ (slide 27): first pick uniform, then ∝ D(x)²; chosen points have D = 0', () => {
		const steps = kMeansPlusPlus(SLIDE_18_POINTS, 3, 1);
		expect(steps).toHaveLength(3);
		expect(steps[0].weights).toBeNull();
		expect(steps[0].probability).toBeCloseTo(1 / 150);
		for (const s of steps.slice(1)) {
			const w = s.weights!;
			expect(s.total).toBeCloseTo(w.reduce((a, b) => a + b, 0));
			expect(s.probability).toBeCloseTo(w[s.point] / s.total);
			for (const c of s.chosen.slice(0, -1)) expect(w[c]).toBe(0);
		}
		expect(new Set(steps.at(-1)!.chosen).size).toBe(3);
		expect(kMeansPlusPlus(SLIDE_18_POINTS, 3, 1)).toEqual(steps);
	});

	it('k-means++ picks uniformly among unchosen points when every D(x) is 0', () => {
		const steps = kMeansPlusPlus(
			[
				[1, 1],
				[1, 1]
			],
			2,
			3
		);
		expect(steps[1].total).toBe(0);
		expect(new Set(steps[1].chosen).size).toBe(2);
	});

	it('k-means++ spreads the centroids over the three groups more often than random points', () => {
		const group = (i: number) =>
			SLIDE_18_POINTS[i][1] > 0.6 ? 'top' : SLIDE_18_POINTS[i][0] < 0 ? 'L' : 'R';
		let plusPlus = 0;
		let random = 0;
		for (let seed = 1; seed <= 40; seed++) {
			if (new Set(kMeansPlusPlus(SLIDE_18_POINTS, 3, seed).at(-1)!.chosen.map(group)).size === 3)
				plusPlus++;
			if (new Set(randomPoints(150, 3, seed).map(group)).size === 3) random++;
		}
		expect(plusPlus).toBeGreaterThan(2 * random);
	});
});

describe('runKMeans and settings', () => {
	it('manual: an init step, then k-means', () => {
		const r = runKMeans(SLIDE_18_POINTS, {
			k: 3,
			init: 'manual',
			centroids: SLIDE_18_INITIAL
		});
		expect(r.steps[0]).toMatchObject({ kind: 'init', method: 'manual' });
		expect(r.iterations).toBe(6);
	});
	it('random: the chosen points are the initial centroids', () => {
		const r = runKMeans(SLIDE_18_POINTS, { k: 3, init: 'random', seed: 5 });
		const init = r.steps[0];
		expect(init.kind).toBe('init');
		if (init.kind === 'init') {
			expect(init.points).toEqual(randomPoints(150, 3, 5));
			expect(r.initial).toEqual(init.points!.map((i) => SLIDE_18_POINTS[i]));
		}
	});
	it('k-means++: seed steps first', () => {
		const r = runKMeans(SLIDE_18_POINTS, { k: 3, init: 'kmeans++', seed: 2 });
		const seeds = r.steps.filter((s): s is SeedStep => s.kind === 'seed');
		expect(seeds.map((s) => s.pick)).toEqual([0, 1, 2]);
		expect(r.steps[3].kind).toBe('assign');
		expect(r.initial).toEqual(seeds[2].centroids);
	});
	it('reports bad settings as diagnostics', () => {
		expect(settingsDiagnostics([], { k: 1, init: 'random' })[0].message).toMatch(/no points/);
		expect(settingsDiagnostics([[0, 0]], { k: 2, init: 'random' })[0].message).toMatch(/k ≤ 1/);
		expect(settingsDiagnostics([[0, 0]], { k: 0, init: 'random' })[0].message).toMatch(/1 to 10/);
		expect(
			settingsDiagnostics([[0, 0]], { k: 1, init: 'manual', centroids: [] })[0].message
		).toMatch(/centroid:/);
		expect(
			settingsDiagnostics([[0, 0]], {
				k: 1,
				init: 'manual',
				centroids: Array.from({ length: MAX_K + 1 }, () => [0, 0])
			})[0].message
		).toMatch(/At most/);
		const r = runKMeans([[0, 0]], { k: 3, init: 'random' });
		expect(r.steps).toEqual([]);
		expect(r.diagnostics).toHaveLength(1);
	});
	it('type guards', () => {
		expect(STOP_RULES.every(isStopRule)).toBe(true);
		expect(EMPTY_RULES.every(isEmptyClusterRule)).toBe(true);
		expect(INIT_METHODS.every(isInitMethod)).toBe(true);
		expect(isStopRule('x')).toBe(false);
		expect(isEmptyClusterRule(1)).toBe(false);
		expect(isInitMethod(null)).toBe(false);
	});
});
