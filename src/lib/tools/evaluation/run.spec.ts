import { describe, expect, it } from 'vitest';
import { SEISMIC, parseRecords } from '$lib/theory/learning';
import { M1_RECORDS, M2_RECORDS } from './presets';
import {
	dataPool,
	holdoutBySeed,
	hyperMark,
	hyperName,
	matrixAt,
	runCv,
	runCycle,
	runGrid,
	runMatrix,
	score,
	slideGrid,
	subset,
	train,
	trainTestSplit
} from './run';

const params = { depth: 4, leaf: 1, neighbors: 5 };
const percent = { train: 60, validation: 20, test: 20 };
const pool = dataPool('circle', 200, 0.1, 1);

describe('dataPool and subset', () => {
	it('generates points or uses the slide 6 data', () => {
		expect(pool.points).toHaveLength(200);
		expect(dataPool('seismic', 10, 0, 1)).toBe(SEISMIC);
		expect(subset(pool, [3, 1]).points).toEqual([pool.points[3], pool.points[1]]);
	});
});

describe('train and score', () => {
	it('fits a deep tree to its training data', () => {
		const s = score(train('tree', { ...params, depth: 20 }, pool), pool);
		expect(s.accuracy).toBe(1);
		expect(s.total).toBe(200);
	});
	it('fits 1-NN to its training data', () => {
		expect(score(train('knn', { ...params, neighbors: 1 }, pool), pool).accuracy).toBe(1);
	});
	it('names the hyperparameter', () => {
		expect(hyperName('tree')).toBe('max_depth');
		expect(hyperName('knn')).toBe('k');
		expect(hyperMark('max_depth')).toBe('`max_depth`');
		expect(hyperMark('min_samples_leaf')).toBe('`min_samples_leaf`');
		expect(hyperMark('k')).toBe('k');
	});
});

describe('runCycle', () => {
	const r = runCycle(pool, percent, 1, 'tree', params, [1, 2, 4, 8]);
	it('splits 60/20/20 and scores every candidate on the validation set', () => {
		expect([r.split.train.length, r.split.validation.length, r.split.test.length]).toEqual([
			120, 40, 40
		]);
		expect(r.candidates.map((c) => c.value)).toEqual([1, 2, 4, 8]);
		for (const c of r.candidates) expect(c.validation.total).toBe(40);
	});
	it('keeps the best validation accuracy and tests it once', () => {
		const best = Math.max(...r.candidates.map((c) => c.validation.accuracy));
		expect(r.candidates[r.best].validation.accuracy).toBe(best);
		expect(r.test.total).toBe(40);
	});
	it('reports per split seed', () => {
		const h = holdoutBySeed(pool, percent, [1, 2], 'tree', params, [1, 2, 4, 8]);
		expect(h).toHaveLength(2);
		expect(h[0].value).toBe(r.candidates[r.best].value);
	});
	it('handles no candidates', () => {
		expect(runCycle(pool, percent, 1, 'knn', params, []).test.total).toBe(0);
	});
});

describe('runCv and runGrid', () => {
	const sets = trainTestSplit(pool, percent, 1);
	it('uses the training and validation shares for cross-validation', () => {
		expect(sets.train.points).toHaveLength(160);
		expect(sets.test.points).toHaveLength(40);
		const cv = runCv(sets.train, 5, true, 1, 'tree', params);
		expect(cv.rounds).toHaveLength(5);
		expect(cv.rounds.every((x) => x.total === 32)).toBe(true);
	});
	it('scores every combination with cross-validation', () => {
		const g = runGrid(sets, 5, true, 1, 'tree', params, { depths: [2, 4], leaves: [1, 5], ks: [] });
		expect(g.cells.map((c) => c.values)).toEqual([
			[2, 1],
			[2, 5],
			[4, 1],
			[4, 5]
		]);
		expect(g.cells[1].score).toBe(
			runCv(sets.train, 5, true, 1, 'tree', { ...params, depth: 2, leaf: 5 }).meanAccuracy
		);
		expect(g.test?.total).toBe(40);
		const k = runGrid(sets, 3, false, 1, 'knn', params, { depths: [], leaves: [], ks: [1, 15] });
		expect(k.axes).toEqual([{ name: 'k', values: [1, 15] }]);
	});
	it('reproduces the slide 92 grid', () => {
		const g = slideGrid();
		expect(g.cells).toHaveLength(9);
		expect(g.cells[g.best]).toEqual({ values: [8, 5], score: 0.93 });
		expect(g.test).toBeNull();
	});
});

describe('runMatrix', () => {
	it('tallies M1 and M2 on the mammal test set', () => {
		const m1 = runMatrix(parseRecords(M1_RECORDS).data!);
		expect(m1.matrix).toEqual([
			[1, 3],
			[0, 6]
		]);
		expect(m1.summary.errorRate).toBeCloseTo(0.3, 12);
		expect(matrixAt(m1, 0)).toEqual([
			[0, 0],
			[0, 0]
		]);
		expect(matrixAt(m1, 1)).toEqual([
			[0, 1],
			[0, 0]
		]);
		expect(matrixAt(m1, 99)).toEqual(m1.matrix);
		const m2 = runMatrix(parseRecords(M2_RECORDS).data!);
		expect(m2.matrix).toEqual([
			[3, 1],
			[0, 6]
		]);
	});
});
