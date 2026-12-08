import { describe, expect, it } from 'vitest';
import { parsePointsText } from '$lib/theory/clustering';
import { centroidName, clusterName, describeResult, describeStep } from './describe';
import { presetById } from './presets';
import { PARSE_OPTIONS, type KMeansScenario } from './state';
import { runTool } from './view';

const runOf = (id: string, patch: Partial<KMeansScenario> = {}) => {
	const s = { ...presetById(id)!.value, ...patch };
	return runTool(parsePointsText(s.points, PARSE_OPTIONS).data!, s);
};

describe('describeStep (golden, slide 18)', () => {
	const run = runOf('slide-18');
	const say = (i: number) => describeStep(run, i);

	it('init, assign, update, stop', () => {
		expect(say(0)).toBe(
			'Select K = 3 points as the initial centroids: c1 = (−0.08, 2.747), c2 = (−0.412, 1.795) and c3 = (0.277, 2.076).'
		);
		expect(say(1)).toBe(
			'Iteration 1: assign every point to its closest centroid (Euclidean distance): cluster sizes 17, 65 and 68; SSE = 227.94.'
		);
		expect(say(2)).toBe(
			'Recompute the centroid of each cluster as the mean of its points: they move by up to 0.9; SSE = 137.77.'
		);
		expect(say(3)).toBe(
			'Iteration 2: reassign every point to its closest centroid: 41 points change cluster; cluster sizes 54, 44 and 52; SSE = 108.31.'
		);
		expect(say(11)).toBe(
			'Iteration 6: reassign every point to its closest centroid: no point changes cluster; cluster sizes 98, 25 and 27; SSE = 36.59.'
		);
		expect(say(12)).toBe(
			'Recompute the centroid of each cluster as the mean of its points: no centroid moves; SSE = 36.59.'
		);
		expect(say(13)).toBe(
			'The centroids don’t change: stop after 6 iterations. Final SSE = 36.59 with clusters of 98, 25 and 27 points.'
		);
		expect(describeResult(run)).toBe(
			'6 iterations, final SSE = 36.59, cluster sizes 98, 25 and 27.'
		);
	});

	it('the 1% rule (slide 22)', () => {
		const r = runOf('slide-18', { stop: 'one-percent' });
		expect(describeStep(r, r.result.steps.length - 1)).toBe(
			'Only 1 of 150 points (0.7%) changed cluster in iteration 5, at most 1%: stop after 5 iterations. Final SSE = 36.59 with clusters of 98, 25 and 27 points.'
		);
	});

	it('random and k-means++ initialization', () => {
		const r = runOf('random');
		expect(describeStep(r, 0)).toMatch(
			/^Choose the 3 initial centroids at random \(seed 1\): point \d+, point \d+ and point \d+\.$/
		);
		const pp = runOf('kmeans-pp');
		expect(describeStep(pp, 0)).toMatch(
			/^k-means\+\+: choose the first centroid uniformly at random \(seed 1\): point \d+, probability 1\/150\.$/
		);
		expect(describeStep(pp, 1)).toMatch(
			/^Pick centroid 2 with probability ∝ D\(x\)²: point \d+, D\(x\)² = [\d.]+ of Σ D\(x\)² = [\d.,]+ \(p = [\d.]+\)\.$/
		);
		expect(describeStep(pp, 2)).toMatch(/These are the initial centroids; run k-means\.$/);
	});

	it('empty clusters (slide 28)', () => {
		const keep = runOf('empty');
		expect(describeStep(keep, 2)).toMatch(/C3 has no points: its centroid stays where it is\.$/);
		const far = runOf('empty-farthest');
		expect(describeStep(far, 2)).toMatch(
			/C3 has no points: its new centroid is L7, the point farthest from its closest centroid \(distance 5\.05\)\.$/
		);
		const high = runOf('empty', { empty: 'highest-sse' });
		expect(describeStep(high, 2)).toMatch(
			/C3 has no points: its new centroid is L7, the point of C1 \(the cluster with the highest SSE, 100\.51\) farthest from its centroid\.$/
		);
		expect(describeResult(keep)).toMatch(/\(1 empty cluster\)\.$/);
	});

	it('the iteration limit and bad settings', () => {
		const r = runOf('slide-18');
		const limited = {
			...r,
			result: {
				...r.result,
				steps: [...r.result.steps.slice(0, -1), { ...r.result.steps.at(-1)!, reason: 'limit' }]
			}
		} as typeof r;
		expect(describeStep(limited, limited.result.steps.length - 1)).toMatch(
			/^Stop after 6 iterations \(the limit for this run\)/
		);
		const bad = runOf('slide-18', { init: 'random', k: 9, points: '1 1' });
		expect(describeStep(bad, 0)).toBe('k = 9 is more than the 1 point; choose k ≤ 1.');
		expect(describeResult(bad)).toMatch(/k = 9/);
	});

	it('names', () => {
		expect(clusterName(0)).toBe('C1');
		expect(centroidName(2)).toBe('c3');
	});
});
