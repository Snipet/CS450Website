import { describe, expect, it } from 'vitest';
import { parsePointsText } from '$lib/theory/clustering';
import { presetById } from './presets';
import { PARSE_OPTIONS } from './state';
import { kDistancePlot, kindCounts, ordinal, runDb, viewAt } from './view';

const run = runDb(
	parsePointsText(presetById('slide-46')!.value.points, PARSE_OPTIONS).data!,
	presetById('slide-46')!.value
);

describe('viewAt', () => {
	it('counts points one by one, then labels, clusters and attaches', () => {
		const first = viewAt(run, 0);
		expect(first).toMatchObject({ kind: 'count', focus: 0 });
		expect(first.known.slice(0, 2)).toEqual(['core', null]);
		expect(first.neighbors).toEqual([0, 1, 2, 3]);
		const afterCounts = viewAt(run, 10);
		expect(afterCounts.known.slice(8)).toEqual(['not-core', 'not-core', 'not-core']);
		const label = viewAt(run, 11);
		expect(label).toMatchObject({ kind: 'label', focus: 8, via: 7 });
		expect(label.known[8]).toBe('border');
		const cluster = viewAt(run, 14);
		expect(cluster).toMatchObject({ kind: 'cluster', newCluster: 0 });
		expect(cluster.cluster.slice(0, 8)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
		expect(cluster.cluster[8]).toBeNull();
		expect(cluster.links.length).toBe(run.result.links.length);
		const attach = viewAt(run, 15);
		expect(attach).toMatchObject({ kind: 'attach', focus: 8, via: 7 });
		expect(attach.cluster[8]).toBe(0);
		const done = viewAt(run, 99);
		expect(done.kind).toBe('done');
		expect(kindCounts(done.known)).toEqual({ core: 8, border: 1, noise: 2 });
	});
	it('a run with no steps', () => {
		const empty = { ...run, result: { ...run.result, steps: [] } };
		expect(viewAt(empty, 0).kind).toBe('none');
	});
});

describe('kDistancePlot', () => {
	it('uses the (MinPts − 1)-th nearest other point: ≤ Eps exactly for the core points', () => {
		const d = kDistancePlot(run, 4);
		expect(d).toHaveLength(11);
		expect(d.filter((x) => x <= 1)).toHaveLength(8);
		expect(kDistancePlot(run, 1)).toEqual([]);
	});
});

describe('ordinal', () => {
	it('writes English ordinals, including 11th–13th and 21st–23rd', () => {
		expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 33, 49].map(ordinal)).toEqual([
			'1st',
			'2nd',
			'3rd',
			'4th',
			'11th',
			'12th',
			'13th',
			'21st',
			'22nd',
			'23rd',
			'33rd',
			'49th'
		]);
	});
});
