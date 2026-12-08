import { describe, expect, it } from 'vitest';
import { GRID, SAMPLES, SMALL_GRID, SUBSET_CURVE_TREES, compareJob, curvesJob } from './curves';
import { runAll } from './jobs';

describe('curves and comparison jobs', () => {
	it('error against the number of trees and against m', () => {
		const r = runAll(curvesJob({ source: 'box', n: 60, noise: 0.1, extra: 2, seed: 1, trees: 8 }));
		expect(r.d).toBe(4);
		expect(r.m).toBe(2);
		expect(r.trees).toHaveLength(8);
		expect(r.subset.map((p) => p.m)).toEqual([1, 2, 3, 4]);
		expect(r.single).toBeGreaterThanOrEqual(0);
		// 8 for the trees curve, then 8 per m for m = 1, 3, 4 (m = 2 reuses the first 8).
		expect(r.grown).toBe(32);
		expect(SUBSET_CURVE_TREES).toBeGreaterThan(8);
	});

	it('a forest beats one tree on the noisy box boundary, and varies less', () => {
		const r = runAll(compareJob({ source: 'box', n: 120, noise: 0.1, seed: 1, trees: 15, m: 1 }));
		expect(r.tree.labels).toHaveLength(GRID * GRID);
		expect(r.samples).toHaveLength(SAMPLES);
		expect(r.samples[0].tree.labels).toHaveLength(SMALL_GRID * SMALL_GRID);
		expect(r.forestError).toBeLessThan(r.treeError);
		expect(r.forestSpread).toBeLessThan(r.treeSpread);
	});

	it('reports progress up to 1', () => {
		const job = curvesJob({ source: 'linear', n: 30, noise: 0, extra: 0, seed: 2, trees: 3 });
		let last = 0;
		for (let r = job.next(); !r.done; r = job.next()) last = r.value;
		expect(last).toBe(1);
	});
});
