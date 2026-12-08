import { describe, expect, it } from 'vitest';
import { parsePointsText } from '$lib/theory/clustering';
import { presetById } from './presets';
import { PARSE_OPTIONS, type KMeansScenario } from './state';
import {
	bestRun,
	centroidDistances,
	clusterRows,
	compareRuns,
	iterationOf,
	runTool,
	setCentroidLines,
	stepOfIteration,
	topWeights,
	viewAt
} from './view';

const scenarioOf = (id: string, patch: Partial<KMeansScenario> = {}) => ({
	...presetById(id)!.value,
	...patch
});
const runOf = (s: KMeansScenario) => runTool(parsePointsText(s.points, PARSE_OPTIONS).data!, s);

describe('runTool and viewAt', () => {
	const run = runOf(scenarioOf('slide-18'));

	it('uses the centroid lines for manual initialization', () => {
		expect(run.k).toBe(3);
		expect(run.settings.centroids).toHaveLength(3);
		expect(run.result.steps[0].kind).toBe('init');
	});

	it('shows each step: init, assign (line 3), update (line 4) with the previous centroids, stop (line 5)', () => {
		expect(viewAt(run, 0)).toMatchObject({ kind: 'init', line: 1, assignment: null });
		const a = viewAt(run, 1);
		expect(a).toMatchObject({ kind: 'assign', line: 3, iteration: 1, changed: null });
		expect(a.assignment).toHaveLength(150);
		const u = viewAt(run, 2);
		expect(u).toMatchObject({ kind: 'update', line: 4, iteration: 1 });
		expect(u.previous).toEqual(a.centroids);
		const a2 = viewAt(run, 3);
		expect(a2.changed!.filter(Boolean)).toHaveLength(41);
		const end = viewAt(run, 999);
		expect(end).toMatchObject({ kind: 'stop', line: 5, done: true });
	});

	it('clusterRows: sizes, SSE and medoids; none before the first assignment', () => {
		expect(clusterRows(run, 0)).toEqual([]);
		const rows = clusterRows(run, run.result.steps.length - 1);
		expect(rows.map((r) => r.size)).toEqual([98, 25, 27]);
		expect(rows.reduce((a, r) => a + r.sse, 0)).toBeCloseTo(run.result.sse);
		expect(rows.every((r) => r.medoid >= 0 && run.result.assignment[r.medoid] === r.cluster)).toBe(
			true
		);
	});

	it('iterations and steps', () => {
		expect(stepOfIteration(run, 2)).toBe(4);
		expect(iterationOf(run.result.steps[4])).toBe(2);
		expect(iterationOf(run.result.steps[0])).toBe(0);
		expect(iterationOf(undefined)).toBe(0);
	});

	it('centroidDistances: the closest centroid of a point at a step', () => {
		const d = centroidDistances(run, run.result.steps.length - 1, 0)!;
		expect(d.closest).toBe(run.result.assignment[0]);
		expect(d.distances).toHaveLength(3);
		expect(centroidDistances(run, 0, 9999)).toBeNull();
	});

	it('maps scaled centroids back to the original units', () => {
		const z = runOf(scenarioOf('scaling-z'));
		const c = viewAt(z, z.result.steps.length - 1).centroids!;
		expect(c[0][0]).toBeGreaterThan(15);
		expect(c[0][1]).toBeGreaterThan(10_000);
	});

	it('k-means++ seed steps carry the weights and the chosen points', () => {
		const pp = runOf(scenarioOf('kmeans-pp'));
		const first = viewAt(pp, 0);
		expect(first).toMatchObject({ kind: 'seed', weights: null });
		expect(first.chosen).toHaveLength(1);
		const second = viewAt(pp, 1);
		expect(second.weights).toHaveLength(150);
		expect(second.pick).toBe(second.chosen[1]);
		const top = topWeights(second.weights!, 3);
		expect(top).toHaveLength(3);
		expect(top[0].weight).toBeGreaterThanOrEqual(top[1].weight);
		expect(topWeights([0, 0])).toEqual([]);
	});

	it('a run with bad settings has no steps', () => {
		const bad = runOf(scenarioOf('slide-18', { init: 'random', k: 9, points: '1 1\n2 2' }));
		expect(bad.result.steps).toEqual([]);
		expect(viewAt(bad, 0).kind).toBe('none');
	});
});

describe('runs and centroid lines', () => {
	it('compareRuns and bestRun', () => {
		const run = runOf(scenarioOf('random'));
		const rows = compareRuns(run, 1, 4);
		expect(rows.map((r) => r.seed)).toEqual([1, 2, 3, 4]);
		expect(rows[0].sse.toFixed(2)).toBe('73.84');
		expect(bestRun(rows)).toBe(1);
		expect(compareRuns(runOf(scenarioOf('slide-18')), 1)).toEqual([]);
		expect(bestRun([])).toBe(-1);
	});

	it('setCentroidLines replaces the centroid lines after the leading comments', () => {
		const text = '# data\nx-axis: x\ncentroid: 9 9\n1 1\n2 2';
		expect(
			setCentroidLines(text, [
				[0.5, -0],
				[1.25, 2]
			])
		).toBe('# data\nx-axis: x\ncentroid: 0.5 0\ncentroid: 1.25 2\n1 1\n2 2');
		expect(setCentroidLines('1 1', [[1, 1]])).toBe('centroid: 1 1\n1 1');
	});
});
