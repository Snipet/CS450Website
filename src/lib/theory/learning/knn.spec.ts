import { describe, expect, it } from 'vitest';
import {
	clampK,
	distance,
	knnClassify,
	knnPredictor,
	knnTrace,
	predictRanked,
	rankAll,
	rankNeighbors,
	regionGrid,
	voteOf
} from './knn';
import { KNN_FIGURE, KNN_FIGURE_QUERY, NN_TOY, NN_TOY_QUERY } from './lecture-data';
import { makePointSet } from './points';

const r1 = (v: number) => Math.round(v * 10) / 10;

describe('distance and ranking', () => {
	it('is Euclidean', () => {
		expect(distance(0, 0, 3, 4)).toBe(5);
	});
	it('ranks equal distances by listing order', () => {
		const set = makePointSet([
			{ x: 1, y: 0, label: 'a' },
			{ x: -1, y: 0, label: 'b' },
			{ x: 0, y: 2, label: 'a' }
		]);
		expect(rankNeighbors(set.points, { x: 0, y: 0 }).map((n) => n.index)).toEqual([0, 1, 2]);
	});
});

describe('slide 16: nearest neighbor of the test example', () => {
	it('is S1 at distance √45 ≈ 6.708, class 1', () => {
		const r = knnClassify(NN_TOY, NN_TOY_QUERY, 1);
		expect(NN_TOY.points[r.neighbors[0].index].name).toBe('S1');
		expect(r.neighbors[0].distance).toBeCloseTo(Math.sqrt(45), 10);
		expect(r.winner).toBe('class 1');
	});
	it('ranks S4, S3, S2, C1, S6 next', () => {
		const ranked = rankNeighbors(NN_TOY.points, NN_TOY_QUERY).slice(1, 6);
		expect(ranked.map((n) => NN_TOY.points[n.index].name)).toEqual(['S4', 'S3', 'S2', 'C1', 'S6']);
		expect(ranked.map((n) => Math.round(n.distance * 1000) / 1000)).toEqual([
			10.44, 10.77, 17.72, 19.313, 20.025
		]);
	});
	it('gives class 1 with 3-NN (3–0) and 5-NN (4–1)', () => {
		expect(knnClassify(NN_TOY, NN_TOY_QUERY, 3).votes.map((v) => v.count)).toEqual([3, 0]);
		const five = knnClassify(NN_TOY, NN_TOY_QUERY, 5);
		expect(five.votes.map((v) => v.count)).toEqual([4, 1]);
		expect(five.winner).toBe('class 1');
	});
});

describe('slide 17: k = 5 around the query x', () => {
	const r = knnClassify(KNN_FIGURE, KNN_FIGURE_QUERY, 5);
	it('finds the five points inside the circle', () => {
		expect(r.neighbors.map((n) => r1(n.distance))).toEqual([14.2, 14.9, 17.5, 27.5, 30.1]);
		expect(r.neighbors.map((n) => n.label)).toEqual(['black', 'black', 'red', 'red', 'black']);
		expect(r1(r.radius)).toBe(30.1);
	});
	it('votes 3 black to 2 red: black', () => {
		expect(r.votes).toEqual([
			{ label: 'black', count: 3 },
			{ label: 'red', count: 2 }
		]);
		expect(r.winner).toBe('black');
		expect(r.tied).toEqual([]);
	});
	it('has the 6th nearest outside the circle at 37.0', () => {
		expect(r1(rankNeighbors(KNN_FIGURE.points, KNN_FIGURE_QUERY)[5].distance)).toBe(37);
	});
	it('gives black with k = 1 and k = 3 (2–1)', () => {
		expect(knnClassify(KNN_FIGURE, KNN_FIGURE_QUERY, 1).winner).toBe('black');
		const three = knnClassify(KNN_FIGURE, KNN_FIGURE_QUERY, 3);
		expect(three.votes.map((v) => v.count)).toEqual([2, 1]);
		expect(three.winner).toBe('black');
	});
});

describe('ties', () => {
	const ranked = [
		{ index: 4, distance: 1, label: 'b' },
		{ index: 2, distance: 2, label: 'a' },
		{ index: 0, distance: 3, label: 'a' },
		{ index: 1, distance: 4, label: 'b' }
	];
	it('gives a tied vote to the class of the nearest tied neighbor', () => {
		expect(voteOf(ranked, ['a', 'b'], 4, 'nearest')).toEqual({
			votes: [
				{ label: 'a', count: 2 },
				{ label: 'b', count: 2 }
			],
			winner: 'b',
			tied: ['a', 'b']
		});
	});
	it('leaves a tie unclassified with the none rule', () => {
		expect(voteOf(ranked, ['a', 'b'], 4, 'none').winner).toBeNull();
	});
	it('has no winner with no votes', () => {
		expect(voteOf([], ['a'], 3).winner).toBeNull();
	});
});

describe('clampK', () => {
	it('keeps k in 1 … n', () => {
		expect(clampK(0, 5)).toBe(1);
		expect(clampK(9, 5)).toBe(5);
		expect(clampK(2.6, 5)).toBe(3);
		expect(clampK(Number.NaN, 5)).toBe(1);
		expect(clampK(3, 0)).toBe(1);
	});
});

describe('knnTrace', () => {
	it('has k + 2 steps with growing votes', () => {
		const r = knnClassify(NN_TOY, NN_TOY_QUERY, 5);
		const steps = knnTrace(r, NN_TOY.classes);
		expect(steps.map((s) => s.kind)).toEqual([
			'distances',
			'neighbor',
			'neighbor',
			'neighbor',
			'neighbor',
			'neighbor',
			'vote'
		]);
		expect(steps[5].votes.map((v) => v.count)).toEqual([4, 1]);
		expect(steps[1].neighbor?.index).toBe(0);
	});
});

describe('predictors and region grids', () => {
	it('agree with knnClassify', () => {
		const predict = knnPredictor(KNN_FIGURE, 5);
		expect(predict(KNN_FIGURE_QUERY.x, KNN_FIGURE_QUERY.y)).toBe('black');
		const queries = [KNN_FIGURE_QUERY, { x: 10, y: 160 }, { x: 250, y: 200 }];
		const ranks = rankAll(KNN_FIGURE.points, queries);
		for (const k of [1, 3, 5, 7]) {
			const viaRank = predictRanked(KNN_FIGURE.points, KNN_FIGURE.classes, ranks, k);
			expect(viaRank).toEqual(queries.map((q) => knnClassify(KNN_FIGURE, q, k).winner));
			expect(viaRank).toEqual(queries.map((q) => knnPredictor(KNN_FIGURE, k)(q.x, q.y)));
		}
	});
	it('classifies cell centers, row 0 at the top, ties as −1', () => {
		const set = makePointSet([
			{ x: 0, y: 0, label: 'a' },
			{ x: 0, y: 10, label: 'b' }
		]);
		const g = regionGrid(knnPredictor(set, 1), set.classes, { x0: 0, x1: 2, y0: 0, y1: 10 }, 1, 2);
		expect(Array.from(g.cells)).toEqual([1, 0]);
		const tie = regionGrid(knnPredictor(set, 2, 'none'), set.classes, g.bounds, 1, 2);
		expect(Array.from(tie.cells)).toEqual([-1, -1]);
	});
	it('returns null with no training points', () => {
		expect(knnPredictor(makePointSet([]), 1)(0, 0)).toBeNull();
	});
});
