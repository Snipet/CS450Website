import { describe, expect, it } from 'vitest';
import { SLIDE_92 } from './lecture-data';
import {
	bestCell,
	combinations,
	crossValidate,
	gridSearch,
	kFolds,
	splitThreeWays
} from './validation';

describe('kFolds', () => {
	it('cuts the listed order into consecutive folds (slide 91: round r holds out fold r)', () => {
		const f = kFolds(5, 5, { shuffle: false });
		expect(f.folds).toEqual([[0], [1], [2], [3], [4]]);
		expect(f.foldOf).toEqual([0, 1, 2, 3, 4]);
	});
	it('gives the first n mod k folds one more example', () => {
		const f = kFolds(13, 5, { shuffle: false });
		expect(f.folds.map((x) => x.length)).toEqual([3, 3, 3, 2, 2]);
	});
	it('shuffles reproducibly and covers every example once', () => {
		const a = kFolds(20, 4, { seed: 7 });
		const b = kFolds(20, 4, { seed: 7 });
		expect(a).toEqual(b);
		expect(a.folds.flat().sort((x, y) => x - y)).toEqual([...Array(20).keys()]);
		expect(kFolds(20, 4, { seed: 8 }).folds).not.toEqual(a.folds);
	});
	it('clamps k to 2 … n', () => {
		expect(kFolds(3, 10, { shuffle: false }).k).toBe(3);
		expect(kFolds(10, 1, { shuffle: false }).k).toBe(2);
		expect(kFolds(0, 5).folds).toEqual([]);
	});
});

describe('crossValidate', () => {
	it('trains on k − 1 folds, scores the held-out fold, and averages the k scores', () => {
		const f = kFolds(6, 3, { shuffle: false });
		const seen: number[][] = [];
		const cv = crossValidate(f, (train, test) => {
			seen.push(train);
			return { correct: test[0] === 0 ? 2 : 1, total: test.length };
		});
		expect(seen).toEqual([
			[2, 3, 4, 5],
			[0, 1, 4, 5],
			[0, 1, 2, 3]
		]);
		expect(cv.rounds.map((r) => r.accuracy)).toEqual([1, 0.5, 0.5]);
		expect(cv.meanAccuracy).toBeCloseTo(2 / 3, 12);
		expect(cv.meanError).toBeCloseTo(1 / 3, 12);
	});
	it('handles no folds', () => {
		expect(crossValidate(kFolds(0, 3), () => ({ correct: 0, total: 0 })).meanAccuracy).toBe(0);
	});
});

describe('splitThreeWays', () => {
	it('splits by percentage and keeps every example once', () => {
		const s = splitThreeWays(20, { train: 60, validation: 20, test: 20 }, { shuffle: false });
		expect([s.train.length, s.validation.length, s.test.length]).toEqual([12, 4, 4]);
		expect(s.train[0]).toBe(0);
		const all = [...s.train, ...s.validation, ...s.test].sort((a, b) => a - b);
		expect(all).toEqual([...Array(20).keys()]);
	});
	it('gives a small nonzero share one example', () => {
		const s = splitThreeWays(5, { train: 98, validation: 1, test: 1 });
		expect([s.train.length, s.validation.length, s.test.length]).toEqual([3, 1, 1]);
	});
	it('allows an empty validation set', () => {
		const s = splitThreeWays(10, { train: 80, validation: 0, test: 20 });
		expect([s.train.length, s.validation.length, s.test.length]).toEqual([8, 0, 2]);
	});
});

describe('grid search (slide 92)', () => {
	const axes = [
		{ name: SLIDE_92.rows.name, values: [...SLIDE_92.rows.values] },
		{ name: SLIDE_92.columns.name, values: [...SLIDE_92.columns.values] }
	];
	it('tries every combination, the first axis slowest', () => {
		expect(combinations(axes).slice(0, 4)).toEqual([
			[2, 1],
			[2, 5],
			[2, 10],
			[4, 1]
		]);
		expect(combinations([])).toEqual([]);
	});
	it('keeps max_depth = 8, min_samples_leaf = 5 (0.93)', () => {
		const score = ([d, l]: number[]) =>
			SLIDE_92.scores[SLIDE_92.rows.values.indexOf(d as 2)][
				SLIDE_92.columns.values.indexOf(l as 1)
			];
		const g = gridSearch(axes, score);
		expect(g.cells).toHaveLength(9);
		expect(g.cells[g.best]).toEqual({ values: [8, 5], score: 0.93 });
	});
	it('gives ties to the first combination', () => {
		expect(gridSearch([{ name: 'a', values: [1, 2, 3] }], () => 0.5).best).toBe(0);
		expect(
			bestCell([
				{ values: [1], score: 0.2 },
				{ values: [2], score: 0.4 },
				{ values: [3], score: 0.4 }
			])
		).toBe(1);
	});
});
