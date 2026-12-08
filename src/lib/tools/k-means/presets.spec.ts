import { describe, expect, it } from 'vitest';
import { hasErrors } from '$lib/theory/diagnostics';
import {
	TWENTY_GROUPINGS,
	chooseK,
	elbowIndex,
	parsePointsText,
	silhouette
} from '$lib/theory/clustering';
import { KMEANS_PRESETS, matchPreset, presetById, presetWithText } from './presets';
import { PARSE_OPTIONS } from './state';
import { runTool } from './view';

const runOf = (id: string) => {
	const p = presetById(id)!;
	const data = parsePointsText(p.value.points, PARSE_OPTIONS).data!;
	return runTool(data, p.value);
};
const sse2 = (id: string) => runOf(id).result.sse.toFixed(2);

describe('k-means presets', () => {
	it('have unique ids, valid text, citations and a matching preset', () => {
		expect(new Set(KMEANS_PRESETS.map((p) => p.id)).size).toBe(KMEANS_PRESETS.length);
		for (const p of KMEANS_PRESETS) {
			expect(hasErrors(parsePointsText(p.value.points, PARSE_OPTIONS).diagnostics)).toBe(false);
			expect(p.cite).toBeDefined();
			expect(matchPreset(p.value)?.id).toBe(p.id);
			expect(runOf(p.id).result.diagnostics).toEqual([]);
		}
		expect(presetWithText(KMEANS_PRESETS[0].value.points)?.id).toBe('slide-18');
		expect(presetWithText('1 1')).toBeUndefined();
		expect(matchPreset({ ...KMEANS_PRESETS[0].value, metric: 'manhattan' })).toBeUndefined();
	});

	it('slide 18: 6 iterations, 98 / 25 / 27, SSE 36.59', () => {
		const r = runOf('slide-18').result;
		expect([r.iterations, r.sizes, r.sse.toFixed(2)]).toEqual([6, [98, 25, 27], '36.59']);
	});

	it('initial centroids: random seed 1 (73.84) vs seed 2 (36.59), poor start 73.84, k-means++ 3 iterations', () => {
		expect(sse2('random')).toBe('73.84');
		const p = presetById('random')!;
		const data = parsePointsText(p.value.points, PARSE_OPTIONS).data!;
		expect(runTool(data, { ...p.value, seed: 2 }).result.sse.toFixed(2)).toBe('36.59');
		expect(sse2('poor-start')).toBe('73.84');
		const pp = runOf('kmeans-pp').result;
		expect([pp.iterations, pp.sse.toFixed(2)]).toEqual([3, '36.59']);
		const seeds = pp.steps.filter((s) => s.kind === 'seed');
		expect(seeds).toHaveLength(3);
	});

	it('slides 7–8: the slide’s groupings with SSE 200.62, 97.38, 25.58', () => {
		for (const [id, k, sse] of [
			['twenty-2', 2, '200.62'],
			['twenty-4', 4, '97.38'],
			['twenty-6', 6, '25.58']
		] as const) {
			const r = runOf(id).result;
			const groups = TWENTY_GROUPINGS[k];
			const letters = [...new Set(groups)];
			expect(r.assignment.map((a) => letters[a]).join('')).toBe(groups);
			expect(r.sse.toFixed(2)).toBe(sse);
		}
	});

	it('Machine Learning slides 35, 37: the slide’s groups of 7, 4 and 3', () => {
		const a = runOf('ml-intro').result.assignment;
		// Points 1–7 are the slide's group 1 (red), 8–11 group 2 (green), 12–14 group 3 (cyan).
		const groups = [a.slice(0, 7), a.slice(7, 11), a.slice(11)];
		for (const g of groups) expect(new Set(g).size).toBe(1);
		expect(new Set(groups.map((g) => g[0])).size).toBe(3);
	});

	it('empty clusters: keep (two clusters, 200.62) and farthest point (L7, 146.04)', () => {
		const keep = runOf('empty').result;
		expect(keep.sizes).toEqual([10, 10, 0]);
		expect(keep.sse.toFixed(2)).toBe('200.62');
		const far = runOf('empty-farthest');
		const fix = far.result.steps.find((s) => s.kind === 'update');
		expect(fix?.kind === 'update' && far.data.names[fix.empty[0].point!]).toBe('L7');
		expect(far.result.sse.toFixed(2)).toBe('146.04');
	});

	it('outlier: the right centroid moves to (22.55, 4.41); SSE 803.02', () => {
		const r = runOf('outlier').result;
		expect(r.centroids[1].map((v) => v.toFixed(2))).toEqual(['22.55', '4.41']);
		expect(r.sse.toFixed(2)).toBe('803.02');
	});

	it('scaling: raw units split by income, z-scores by age', () => {
		const byAge = (a: number[]) =>
			a.slice(0, 18).every((x) => x === a[0]) &&
			a.slice(18).every((x) => x === a[18]) &&
			a[0] !== a[18];
		expect(byAge(runOf('scaling-raw').result.assignment)).toBe(false);
		expect(byAge(runOf('scaling-z').result.assignment)).toBe(true);
		// The raw split is by income: every point of one cluster earns more than every point of the other.
		const raw = runOf('scaling-raw');
		const income = (c: number) =>
			raw.data.points.filter((_, i) => raw.result.assignment[i] === c).map((p) => p[1]);
		const [lo, hi] = [income(0), income(1)].sort((a, b) => Math.min(...a) - Math.min(...b));
		expect(Math.max(...lo)).toBeLessThan(Math.min(...hi));
	});

	it('silhouette: i has a = 1.05, b = 2.55, s = 0.59 in the final clusters', () => {
		const run = runOf('silhouette');
		const s = silhouette(run.scaled.points, run.result.assignment).points[0];
		expect([s.a!.toFixed(2), s.b!.toFixed(2), s.s.toFixed(2)]).toEqual(['1.05', '2.55', '0.59']);
		expect(presetById('silhouette')!.value.point).toBe(0);
	});

	it('four groups: four clusters of 15; the elbow and the best silhouette at k = 4', () => {
		const run = runOf('four-groups');
		expect(run.result.sizes).toEqual([15, 15, 15, 15]);
		const choices = chooseK(run.scaled.points, { kMax: 8, runs: 10 });
		expect(elbowIndex(choices.map((c) => c.sse))! + 1).toBe(4);
		const sil = choices.map((c) => c.silhouette ?? -Infinity);
		expect(sil.indexOf(Math.max(...sil)) + 1).toBe(4);
	});
});
