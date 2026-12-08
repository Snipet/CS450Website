import { describe, expect, it } from 'vitest';
import { euclidean, parsePointsText } from '$lib/theory/clustering';
import { isSavedHierState } from '$lib/tools/hierarchical-clustering/state';
import { runHier } from '$lib/tools/hierarchical-clustering/view';
import {
	DISTANCE_TOLERANCE,
	DRILL_LINKAGES,
	EXTENT,
	FALLBACK,
	MARGIN,
	MIN_DISTANCE,
	blankLinkageAnswer,
	clusterText,
	dist,
	drillFor,
	drillPointsText,
	drillRun,
	gradeLinkage,
	linkageDrill,
	linkageFeedback,
	madeText,
	pairText,
	printedMatrix,
	proximityWork,
	type DrillLinkage,
	type LinkageAnswer,
	type LinkageDrill
} from './linkage-drill';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);
const drills = SEEDS.map(linkageDrill);

/** Cluster proximity straight from slides 35–37. */
function proximity(l: DrillLinkage, a: number[], b: number[], m: number[][]): number {
	const ds = a.flatMap((i) => b.map((j) => m[i][j]));
	if (l === 'min') return Math.min(...ds);
	if (l === 'max') return Math.max(...ds);
	return ds.reduce((s, v) => s + v, 0) / ds.length;
}

/** Agglomerative clustering by brute force (slide 34) for `steps` merges; ties are not expected. */
function agglomerateByHand(l: DrillLinkage, m: number[][], steps: number): number[][] {
	let clusters = m.map((_, i) => [i]);
	for (let s = 0; s < steps; s++) {
		let best: [number, number] = [0, 1];
		let bestV = Infinity;
		for (let i = 0; i < clusters.length; i++)
			for (let j = i + 1; j < clusters.length; j++) {
				const v = proximity(l, clusters[i], clusters[j], m);
				if (v < bestV) {
					bestV = v;
					best = [i, j];
				}
			}
		const merged = [...clusters[best[0]], ...clusters[best[1]]].sort((a, b) => a - b);
		clusters = clusters.filter((_, i) => i !== best[0] && i !== best[1]).concat([merged]);
		clusters.sort((a, b) => a[0] - b[0]);
	}
	return clusters;
}

function rightAnswer(d: LinkageDrill): LinkageAnswer {
	return {
		pairs: { min: d.answers.min.next, max: d.answers.max.next, average: d.answers.average.next },
		heights: {
			min: String(d.answers.min.height),
			max: String(d.answers.max.height),
			average: d.answers.average.height.toFixed(3)
		}
	};
}

describe('generated problems', () => {
	it('are the same for the same seed and differ between seeds', () => {
		expect(linkageDrill(5)).toEqual(linkageDrill(5));
		const keys = new Set(drills.map((d) => JSON.stringify(d.matrix)));
		expect(keys.size).toBe(SEEDS.length);
	});

	it('have 4–6 points and a printed, symmetric distance matrix', () => {
		for (const d of drills) {
			const n = d.matrix.length;
			expect(n).toBeGreaterThanOrEqual(4);
			expect(n).toBeLessThanOrEqual(6);
			expect(d.names).toEqual(d.matrix.map((_, i) => `p${i + 1}`));
			expect(d.short).toEqual(d.matrix.map((_, i) => String(i + 1)));
			for (const p of d.points) for (const v of p) expect(v).toBeLessThanOrEqual(EXTENT);
			for (let i = 0; i < n; i++)
				for (let j = 0; j < n; j++) {
					expect(d.matrix[i][j]).toBe(d.matrix[j][i]);
					expect(d.matrix[i][j]).toBe(Number(euclidean(d.points[i], d.points[j]).toFixed(2)));
					if (i !== j) expect(d.matrix[i][j]).toBeGreaterThanOrEqual(MIN_DISTANCE);
				}
		}
		const sizes = new Set(drills.map((d) => `${d.matrix.length}/${d.made.length}`));
		expect([...sizes].sort()).toEqual(['4/1', '5/1', '5/2', '6/2']);
	});

	it('start from merges of two points each that every proximity makes first (slides 41–42)', () => {
		for (const d of drills) {
			for (const l of DRILL_LINKAGES)
				expect(agglomerateByHand(l, d.matrix, d.made.length)).toEqual(d.clusters);
			const joined = d.made.flatMap((m) => [m.a, m.b]);
			expect(new Set(joined).size).toBe(joined.length);
			for (const m of d.made) expect(m.height).toBe(d.matrix[m.a][m.b]);
			expect(d.clusters.length).toBe(d.matrix.length - d.made.length);
			expect(d.clusters.length).toBeGreaterThanOrEqual(3);
		}
	});

	it('ask a merge with one clear answer per proximity, MIN and MAX differing (slides 35–37)', () => {
		let avgDiffersFromMin = 0;
		for (const d of drills) {
			for (const l of DRILL_LINKAGES) {
				const a = d.answers[l];
				const values = d.pairs.map(([i, j]) =>
					proximity(l, d.clusters[i], d.clusters[j], d.matrix)
				);
				values.forEach((v, p) => expect(a.values[p]).toBeCloseTo(v, 12));
				const sorted = [...values].sort((x, y) => x - y);
				expect(a.height).toBeCloseTo(sorted[0], 12);
				expect(values[a.next]).toBeCloseTo(sorted[0], 12);
				expect(values[a.second]).toBeCloseTo(sorted[1], 12);
				expect(sorted[1] - sorted[0]).toBeGreaterThanOrEqual(MARGIN - 1e-9);
				// A merge distance within the tolerance names one pair.
				expect(MARGIN).toBeGreaterThan(2 * DISTANCE_TOLERANCE - 1e-12);
				// The agglomerative run makes the same merge at the drill's step.
				const run = drillRun(d, l);
				const merge = run.result.merges[d.made.length];
				const [i, j] = d.pairs[a.next];
				expect(
					[merge.left, merge.right].map((id) => run.result.clusters[id].members).sort()
				).toEqual([d.clusters[i], d.clusters[j]].sort());
				expect(run.result.steps[d.step].kind).toBe('merge');
				expect(run.result.steps[d.step].merge).toBe(d.made.length);
			}
			expect(d.answers.min.next).not.toBe(d.answers.max.next);
			if (d.answers.average.next !== d.answers.min.next) avgDiffersFromMin++;
		}
		expect(avgDiffersFromMin).toBeGreaterThan(50);
	});

	it('has a fallback problem that passes the same checks', () => {
		const d = drillFor(0, FALLBACK.points, printedMatrix(FALLBACK.points), FALLBACK.made)!;
		expect(d).not.toBeNull();
		expect(d.made.map((m) => madeText(d, m))).toEqual(['{4,6} at 0.04', '{3,5} at 0.12']);
		expect(
			DRILL_LINKAGES.map((l) => `${pairText(d, d.answers[l].next)} ${d.answers[l].height}`)
		).toEqual(['{3,5} and {4,6} 0.15', '{1} and {4,6} 0.19', '{1} and {3,5} 0.18']);
	});
});

describe('worked answers', () => {
	const d = drillFor(0, FALLBACK.points, printedMatrix(FALLBACK.points), FALLBACK.made)!;

	it('writes each proximity as slide 42 writes MIN({3,6},{2,5})', () => {
		expect(d.clusters.map((_, c) => clusterText(d, c))).toEqual(['{1}', '{2}', '{3,5}', '{4,6}']);
		const p = (a: number, b: number) => d.pairs.findIndex(([i, j]) => i === a && j === b);
		expect(proximityWork(d, 'min', p(2, 3))).toBe(
			'MIN({3,5},{4,6}) = min(0.27, 0.30, 0.15, 0.18) = 0.15'
		);
		expect(proximityWork(d, 'max', p(0, 3))).toBe('MAX({1},{4,6}) = max(0.19, 0.19) = 0.19');
		expect(proximityWork(d, 'average', p(0, 2))).toBe(
			'AVG({1},{3,5}) = (0.20 + 0.16) / 2 = 0.36 / 2 = 0.18'
		);
		expect(proximityWork(d, 'min', p(0, 1))).toBe('MIN({1},{2}) = 0.58');
		expect(dist(0.23500000000000001)).toBe('0.235');
		expect(dist(0.82 / 3)).toBe('0.2733');
		expect(dist(0.4)).toBe('0.40');
		expect(dist(0.15)).toBe('0.15');
	});

	it('links to the hierarchical clustering tool with the matrix as printed', () => {
		const text = drillPointsText(d);
		const parsed = parsePointsText(text, { matrix: true });
		expect(parsed.diagnostics).toEqual([]);
		expect(parsed.data!.matrix).toEqual(d.matrix);
		expect(parsed.data!.points).toEqual(d.points);
		for (const l of DRILL_LINKAGES) {
			const state = { points: text, linkage: l, k: d.clusters.length, step: d.step };
			expect(isSavedHierState(state)).toBe(true);
			const run = runHier(parsed.data!, l);
			expect(run.source).toBe('matrix');
			expect(run.result.merges[d.made.length].height).toBeCloseTo(d.answers[l].height, 12);
		}
	});
});

describe('grading', () => {
	const d = linkageDrill(11);

	it('accepts the pairs and distances within the tolerance', () => {
		const g = gradeLinkage(d, rightAnswer(d));
		for (const l of DRILL_LINKAGES) {
			expect(g.pairs[l]).toBe('right');
			expect(g.heights[l].status).toBe('right');
		}
		const a = rightAnswer(d);
		const h = d.answers.average.height;
		expect(
			gradeLinkage(d, { ...a, heights: { ...a.heights, average: (h + 0.004).toFixed(4) } }).heights
				.average.status
		).toBe('right');
		expect(
			gradeLinkage(d, { ...a, heights: { ...a.heights, average: (h + 0.01).toFixed(4) } }).heights
				.average.status
		).toBe('wrong');
	});

	it('flags wrong parts without giving the answers away', () => {
		const a = rightAnswer(d);
		const g = gradeLinkage(d, {
			pairs: { ...a.pairs, max: d.answers.min.next },
			heights: { ...a.heights, min: 'x' }
		});
		expect(linkageFeedback(g).map((l) => l.text)).toEqual([
			'MIN, next merge: right.',
			'MIN, merge distance: not a number (write 3.67, 0.15 or 11/3).',
			'MAX, next merge: wrong.',
			'MAX, merge distance: right.',
			'Group average, next merge: right.',
			'Group average, merge distance: right.'
		]);
	});

	it('grades a blank answer as not answered', () => {
		const g = gradeLinkage(d, blankLinkageAnswer());
		expect(linkageFeedback(g).every((l) => l.status === 'blank')).toBe(true);
	});
});
