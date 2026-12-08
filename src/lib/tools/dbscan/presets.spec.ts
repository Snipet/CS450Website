import { describe, expect, it } from 'vitest';
import { hasErrors } from '$lib/theory/diagnostics';
import { parsePointsText, runKMeans } from '$lib/theory/clustering';
import { DBSCAN_PRESETS, MOONS, matchPreset, presetById, presetWithText } from './presets';
import { PARSE_OPTIONS } from './state';
import { runDb } from './view';

const runOf = (id: string, patch: Partial<{ eps: number; minPts: number }> = {}) => {
	const p = { ...presetById(id)!.value, ...patch };
	return runDb(parsePointsText(p.points, PARSE_OPTIONS).data!, p);
};
const kinds = (id: string, patch = {}) => {
	const run = runOf(id, patch);
	return Object.fromEntries(run.data.names.map((n, i) => [n, run.result.kinds[i]]));
};

describe('DBSCAN presets', () => {
	it('parse, cite and match', () => {
		expect(new Set(DBSCAN_PRESETS.map((p) => p.id)).size).toBe(DBSCAN_PRESETS.length);
		for (const p of DBSCAN_PRESETS) {
			expect(hasErrors(parsePointsText(p.value.points, PARSE_OPTIONS).diagnostics)).toBe(false);
			expect(p.cite).toBeDefined();
			expect(matchPreset(p.value)?.id).toBe(p.id);
		}
		expect(presetWithText(DBSCAN_PRESETS[0].value.points)?.id).toBe('slide-46');
		expect(presetWithText('1 1')).toBeUndefined();
	});
	it('slide 46: 8 core, 1 border, 2 noise, one cluster', () => {
		const k = kinds('slide-46');
		expect(Object.values(k).filter((x) => x === 'core')).toHaveLength(8);
		expect([k.Bd, k.N1, k.N2]).toEqual(['border', 'noise', 'noise']);
		expect(runOf('slide-46').result.clusters).toHaveLength(1);
	});
	it('MinPts = 5: A, B, E, H border; Bd noise', () => {
		const k = kinds('slide-46-minpts-5');
		expect([k.A, k.B, k.E, k.H, k.C, k.D, k.F, k.G, k.Bd]).toEqual([
			'border',
			'border',
			'border',
			'border',
			'core',
			'core',
			'core',
			'core',
			'noise'
		]);
	});
	it('Eps = 0.8: only C and F are core; one cluster of 8', () => {
		const run = runOf('slide-46-eps-08');
		const k = kinds('slide-46-eps-08');
		expect(Object.keys(k).filter((n) => k[n] === 'core')).toEqual(['C', 'F']);
		const counts = Object.fromEntries(
			run.data.names.map((n, i) => [n, run.result.neighbors[i].length])
		);
		expect([counts.C, counts.F]).toEqual([5, 5]);
		expect(k.Bd).toBe('noise');
		expect(run.result.clusters.map((c) => c.length)).toEqual([8]);
	});
	it('moons: two clusters and 4 noise points; Eps 0.2 gives four; k-means splits both moons', () => {
		const r = runOf('moons').result;
		expect(r.clusters.map((c) => c.length)).toEqual([51, 51]);
		expect(r.kinds.filter((x) => x === 'noise')).toHaveLength(4);
		expect(runOf('moons', { eps: 0.2 }).result.clusters).toHaveLength(4);
		const km = runKMeans(MOONS, { k: 2, init: 'kmeans++', seed: 1 }).assignment;
		expect(new Set(km.slice(0, 50)).size).toBe(2);
		expect(new Set(km.slice(50, 100)).size).toBe(2);
	});
	it('densities: Eps 0.3 → sparse all noise; 0.5 splits it; 0.7 two clusters; 0.8 one', () => {
		const sizes = (eps: number) => runOf('densities', { eps }).result.clusters.map((c) => c.length);
		expect(sizes(0.3)).toEqual([25]);
		expect(runOf('densities').result.kinds.filter((x) => x === 'noise')).toHaveLength(20);
		const noise = (eps: number) =>
			runOf('densities', { eps }).result.kinds.filter((x) => x === 'noise').length;
		expect(sizes(0.5)).toEqual([25, 10, 5]);
		expect(noise(0.5)).toBe(5);
		expect(sizes(0.7)).toEqual([25, 19]);
		expect(noise(0.7)).toBe(1);
		expect(sizes(0.8)).toEqual([44]);
	});
});
