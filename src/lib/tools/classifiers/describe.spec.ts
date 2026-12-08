import { describe, expect, it } from 'vitest';
import {
	KNN_FIGURE,
	KNN_FIGURE_QUERY,
	NN_TOY,
	NN_TOY_QUERY,
	makePointSet
} from '$lib/theory/learning';
import { describeKnnResult, describeKnnStep } from './describe';
import { runKnn } from './view';

describe('describeKnnStep', () => {
	it('describes the slide 16 run', () => {
		const run = runKnn(NN_TOY, NN_TOY_QUERY, 1, 'nearest');
		expect(run.steps.map((_, i) => describeKnnStep(run, i))).toEqual([
			'Compute the distance from the query (47, 30) to each of the 12 training examples.',
			'1st nearest: S1 (44, 36), class 1, at distance 6.708. Votes so far: class 1: 1, class 2: 0.',
			'k = 1: f(x) is the label of the training example nearest to x, class 1.'
		]);
	});
	it('describes the slide 17 vote', () => {
		const run = runKnn(KNN_FIGURE, KNN_FIGURE_QUERY, 5, 'nearest');
		expect(describeKnnStep(run, 3)).toBe(
			'3rd nearest: point 48 (143, 139), red, at distance 17.464. Votes so far: black: 2, red: 1.'
		);
		expect(describeKnnStep(run, 99)).toBe('k = 5: the vote is black: 3, red: 2, so f(x) = black.');
	});
});

describe('describeKnnResult with ties', () => {
	const set = makePointSet([
		{ x: 1, y: 0, label: 'a' },
		{ x: 2, y: 0, label: 'b' },
		{ x: 3, y: 0, label: 'a' },
		{ x: 4, y: 0, label: 'b' }
	]);
	it('gives the tie to the nearest class', () => {
		expect(describeKnnResult(runKnn(set, { x: 0, y: 0 }, 2, 'nearest'))).toBe(
			'k = 2: the vote is a: 1, b: 1; a and b tie, and the tie goes to the class of the nearest of those neighbors: f(x) = a.'
		);
	});
	it('leaves a tie unclassified', () => {
		expect(describeKnnResult(runKnn(set, { x: 0, y: 0 }, 4, 'none'))).toBe(
			'k = 4: the vote is a: 2, b: 2; a and b tie, and a tie is left unclassified.'
		);
	});
	it('uses ordinals', () => {
		const run = runKnn(set, { x: 0, y: 0 }, 4, 'none');
		expect(describeKnnStep(run, 2)).toMatch(/^2nd nearest/);
		expect(describeKnnStep(run, 4)).toMatch(/^4th nearest/);
	});
});
