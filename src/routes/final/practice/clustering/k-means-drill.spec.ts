import { describe, expect, it } from 'vitest';
import { parsePointsText, runKMeans, type Vector } from '$lib/theory/clustering';
import { isSavedKMeansState } from '$lib/tools/k-means/state';
import {
	CENTROID_TOLERANCE,
	FALLBACK,
	GRID,
	MAX_SIZE,
	MIN_SIZE,
	NEXT_MARGIN,
	SSE_TOLERANCE,
	blankKMeansAnswer,
	centroidText,
	centroidWork,
	clusterSseWork,
	drillFor,
	drillPointsText,
	errorWork,
	gradeKMeans,
	kMeansDrill,
	kMeansFeedback,
	num,
	plotBounds,
	ratio,
	rootText,
	sseWork,
	type KMeansAnswer,
	type KMeansDrill
} from './k-means-drill';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);
const drills = SEEDS.map(kMeansDrill);

const sq = (a: Vector, b: Vector) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
const mean = (pts: Vector[]) => [
	pts.reduce((s, p) => s + p[0], 0) / pts.length,
	pts.reduce((s, p) => s + p[1], 0) / pts.length
];
/** The closest of the centroids by brute force, with the distances sorted. */
function closest(p: Vector, cs: readonly Vector[]) {
	const d = cs.map((c) => Math.sqrt(sq(p, c)));
	const sorted = [...d].sort((a, b) => a - b);
	return {
		j: d.indexOf(sorted[0]),
		gap: sorted[1] - sorted[0],
		sqGap: sorted[1] ** 2 - sorted[0] ** 2
	};
}

function rightAnswer(d: KMeansDrill): KMeansAnswer {
	return {
		assignment: d.assignment,
		centroids: d.centroids.flat().map((v) => v.toFixed(2)),
		sse: d.sse.toFixed(2),
		moves: d.moved.length > 0
	};
}

describe('generated problems', () => {
	it('are the same for the same seed and differ between seeds', () => {
		expect(kMeansDrill(7)).toEqual(kMeansDrill(7));
		const keys = new Set(drills.map((d) => JSON.stringify([d.points, d.seeds])));
		expect(keys.size).toBe(SEEDS.length);
	});

	it('have exam size: 6–8 whole-number points on the grid, k = 2 or 3 data points as centroids', () => {
		for (const d of drills) {
			expect([2, 3]).toContain(d.k);
			expect(d.points.length).toBeGreaterThanOrEqual(6);
			expect(d.points.length).toBeLessThanOrEqual(8);
			expect(new Set(d.points.map((p) => p.join())).size).toBe(d.points.length);
			for (const p of d.points)
				for (const v of p) {
					expect(Number.isInteger(v)).toBe(true);
					expect(v).toBeGreaterThanOrEqual(0);
					expect(v).toBeLessThanOrEqual(GRID);
				}
			expect(d.seeds).toHaveLength(d.k);
			expect(d.initial).toEqual(d.seeds.map((i) => d.points[i]));
			expect(d.names).toEqual(d.points.map((_, i) => `p${i + 1}`));
		}
		expect(drills.filter((d) => d.k === 3).length).toBeGreaterThan(100);
	});

	it('assign every point to its unique closest initial centroid (slide 17, line 3)', () => {
		for (const d of drills) {
			d.points.forEach((p, i) => {
				const c = closest(p, d.initial);
				expect(d.assignment[i]).toBe(c.j);
				expect(c.sqGap).toBeGreaterThanOrEqual(1 - 1e-9);
				expect(d.squared[i]).toEqual(d.initial.map((x) => sq(p, x)));
			});
			for (const m of d.members) {
				expect(m.length).toBeGreaterThanOrEqual(MIN_SIZE);
				expect(m.length).toBeLessThanOrEqual(MAX_SIZE);
			}
		}
	});

	it('recompute each centroid as its cluster’s mean and the SSE with the new centroids (slides 14, 25)', () => {
		for (const d of drills) {
			d.members.forEach((m, j) => {
				const c = mean(m.map((i) => d.points[i]));
				expect(d.centroids[j][0]).toBeCloseTo(c[0], 12);
				expect(d.centroids[j][1]).toBeCloseTo(c[1], 12);
				expect(d.clusterSse[j]).toBeCloseTo(
					m.reduce((s, i) => s + sq(d.points[i], c), 0),
					9
				);
			});
			const total = d.points.reduce((s, p, i) => s + sq(p, d.centroids[d.assignment[i]]), 0);
			expect(d.sse).toBeCloseTo(total, 9);
			expect(d.errors.reduce((a, b) => a + b, 0)).toBeCloseTo(total, 9);
		}
	});

	it('say whether a point changes cluster with the new centroids, without near-ties', () => {
		let moving = 0;
		for (const d of drills) {
			d.points.forEach((p, i) => {
				const c = closest(p, d.centroids);
				expect(d.next[i]).toBe(c.j);
				expect(c.gap).toBeGreaterThanOrEqual(NEXT_MARGIN);
			});
			expect(d.moved).toEqual(
				d.points.map((_, i) => i).filter((i) => d.next[i] !== d.assignment[i])
			);
			// No move: the second iteration changes nothing, so k-means stops after it.
			if (!d.moved.length) expect(d.iterations).toBe(2);
			else {
				moving++;
				expect(d.iterations).toBeGreaterThan(2);
			}
		}
		expect(moving / drills.length).toBeGreaterThan(0.35);
		expect(moving / drills.length).toBeLessThan(0.65);
	});

	it('has a fallback problem that passes the same checks', () => {
		const d = drillFor(0, FALLBACK.points, FALLBACK.seeds)!;
		expect(d).not.toBeNull();
		expect(d.members.map((m) => m.length)).toEqual([2, 2, 4]);
		expect(d.moved).toEqual([4]);
	});
});

describe('worked answers', () => {
	const d = drillFor(0, FALLBACK.points, FALLBACK.seeds)!;

	it('writes numbers, fractions and distances', () => {
		expect(num(-1.5)).toBe('−1.5');
		expect(num(11 / 3)).toBe('3.67');
		expect(num(-0.001)).toBe('0');
		expect(ratio(22, 6)).toBe('11/3');
		expect(ratio(22, 6, true)).toBe('11/3 ≈ 3.67');
		expect(ratio(-10, 6)).toBe('−5/3');
		expect(ratio(9, 2, true)).toBe('4.5');
		expect(ratio(13, 4)).toBe('3.25');
		expect(ratio(0, 3)).toBe('0');
		expect(rootText(13)).toBe('√13 ≈ 3.61');
		expect(rootText(25)).toBe('5');
		expect(rootText(0)).toBe('0');
		expect(rootText(26)).toBe('√26 ≈ 5.10');
	});

	it('plots the points with one unit around them and at least six units per axis', () => {
		expect(plotBounds(d.points)).toEqual({ x0: -1, x1: 10, y0: 1, y1: 11 });
		expect(
			plotBounds([
				[2, 7],
				[2, 10],
				[6, 10]
			])
		).toEqual({ x0: 1, x1: 7, y0: 5, y1: 11 });
		for (const x of drills) {
			const b = plotBounds(x.points);
			expect(b.x1 - b.x0).toBeGreaterThanOrEqual(6);
			expect(b.y1 - b.y0).toBeGreaterThanOrEqual(6);
			for (const p of x.points) {
				expect(p[0]).toBeGreaterThan(b.x0);
				expect(p[0]).toBeLessThan(b.x1);
				expect(p[1]).toBeGreaterThan(b.y0);
				expect(p[1]).toBeLessThan(b.y1);
			}
		}
	});

	it('writes the means, each point’s squared error and the SSE', () => {
		expect(centroidWork(d, 0)).toBe('c1 = ((0 + 1) / 2, (7 + 7) / 2) = (0.5, 7)');
		expect(centroidWork(d, 2)).toBe('c3 = ((7 + 8 + 9 + 6) / 4, (3 + 2 + 9 + 6) / 4) = (7.5, 5)');
		expect(errorWork(d, 0)).toBe('(−0.5)² + 0² = 0.25');
		expect(errorWork(d, 4)).toBe('1.5² + 4² = 18.25');
		expect(clusterSseWork(d, 2)).toBe('SSE(C3) = 4.25 + 9.25 + 18.25 + 3.25 = 35');
		expect(sseWork(d)).toBe('SSE = 0.5 + 6.5 + 35 = 42');
	});

	it('writes fractions when a mean has more than two decimals', () => {
		const t = {
			points: [
				[2, 10],
				[4, 9],
				[5, 8]
			] as Vector[],
			members: [[0, 1, 2]],
			assignment: [0, 0, 0]
		};
		expect(centroidText(t, 0)).toBe('(11/3 ≈ 3.67, 9)');
		expect(errorWork(t, 0)).toBe('(−5/3)² + 1² = 34/9 ≈ 3.78');
		expect(clusterSseWork(t, 0)).toBe('SSE(C1) = 34/9 + 1/9 + 25/9 = 20/3 ≈ 6.67');
	});

	it('the exact fractions agree with the engine for every problem', () => {
		for (const x of drills.slice(0, 60)) {
			x.members.forEach((_, j) => {
				const text = clusterSseWork(x, j);
				const last = text.split(' = ').pop()!.split(' ≈ ')[0];
				const [p, q] = last.includes('/') ? last.split('/').map(Number) : [Number(last), 1];
				expect(p / q).toBeCloseTo(x.clusterSse[j], 9);
			});
		}
	});

	it('links to the k-means tool with the points and the initial centroids', () => {
		const text = drillPointsText(d);
		const parsed = parsePointsText(text, { centroids: true });
		expect(parsed.diagnostics).toEqual([]);
		expect(parsed.data!.points).toEqual(d.points);
		expect(parsed.data!.centroids).toEqual(d.initial);
		const state = { points: text, init: 'manual', metric: 'euclidean', scaling: 'none', step: 2 };
		expect(isSavedKMeansState(state)).toBe(true);
		// Step 2 of the tool's run is the first update step: the new centroids.
		const run = runKMeans(d.points, { k: d.k, init: 'manual', centroids: d.initial });
		const s = run.steps[2];
		expect(s.kind).toBe('update');
		expect(s.kind === 'update' && s.centroids).toEqual(d.centroids);
	});
});

describe('grading', () => {
	const d = kMeansDrill(3);

	it('accepts the answer, fractions and rounding within the tolerances', () => {
		const g = gradeKMeans(d, rightAnswer(d));
		expect(g.assignment.status).toBe('right');
		expect(g.centroids.status).toBe('right');
		expect(g.sse.status).toBe('right');
		expect(g.moves).toBe('right');
		const t = { ...rightAnswer(d), sse: (d.sse + SSE_TOLERANCE * 0.9).toFixed(4) };
		expect(gradeKMeans(d, t).sse.status).toBe('right');
		const far = { ...rightAnswer(d), sse: (d.sse + SSE_TOLERANCE * 2).toFixed(4) };
		expect(gradeKMeans(d, far).sse.status).toBe('wrong');
		const x = d.centroids[0][0];
		const near = [...rightAnswer(d).centroids];
		near[0] = (x + CENTROID_TOLERANCE * 0.9).toFixed(4);
		expect(gradeKMeans(d, { ...rightAnswer(d), centroids: near }).centroids.status).toBe('right');
		near[0] = (x + CENTROID_TOLERANCE * 3).toFixed(4);
		expect(gradeKMeans(d, { ...rightAnswer(d), centroids: near }).centroids.wrong).toEqual([0]);
	});

	it('flags wrong parts without giving the answers away', () => {
		const a = rightAnswer(d);
		const wrong: KMeansAnswer = {
			assignment: a.assignment.map((c, i) => (i === 0 ? (c! + 1) % d.k : c)),
			centroids: a.centroids.map((v, i) => (i === 1 ? 'abc' : v)),
			sse: String(d.sse + 5),
			moves: !(d.moved.length > 0)
		};
		const g = gradeKMeans(d, wrong);
		expect(g.assignment).toEqual({ status: 'wrong', wrong: [0] });
		expect(g.centroids).toEqual({ status: 'wrong', wrong: [1], unreadable: [1] });
		expect(kMeansFeedback(d, g).map((l) => l.text)).toEqual([
			`1. Assignment: 1 of ${d.points.length} points wrong (outlined in red).`,
			`2. New centroids: 1 of ${2 * d.k} wrong (outlined in red). One field is not a number.`,
			'3. SSE: wrong.',
			'4. Next assignment: wrong.'
		]);
	});

	it('grades a blank answer as not answered', () => {
		const g = gradeKMeans(d, blankKMeansAnswer(d));
		expect(kMeansFeedback(d, g).every((l) => l.status === 'blank')).toBe(true);
	});
});
