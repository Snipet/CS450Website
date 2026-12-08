import { describe, expect, it } from 'vitest';
import {
	METRICS,
	boundsOf,
	distance,
	euclidean,
	isMetric,
	manhattan,
	meanOf,
	medoidOf,
	sameVector,
	squaredDistance
} from './vector';

describe('distances (slide 23)', () => {
	it('Euclidean and Manhattan', () => {
		expect(euclidean([0, 0], [3, 4])).toBe(5);
		expect(manhattan([0, 0], [3, -4])).toBe(7);
		expect(distance([1, 1], [4, 5])).toBe(5);
		expect(distance([1, 1], [4, 5], 'manhattan')).toBe(7);
		expect(squaredDistance([0, 0], [1, 1])).toBe(2);
		expect(squaredDistance([0, 0], [1, 1], 'manhattan')).toBe(4);
	});
	it('isMetric', () => {
		expect(METRICS.every(isMetric)).toBe(true);
		expect(isMetric('cosine')).toBe(false);
	});
});

describe('centroids and medoids (slide 14)', () => {
	const pts = [
		[0, 0],
		[2, 0],
		[4, 0],
		[100, 0]
	];
	it('meanOf: the centroid', () => {
		expect(meanOf(pts, [0, 1, 2])).toEqual([2, 0]);
		expect(meanOf([[1, 3]])).toEqual([1, 3]);
		expect(() => meanOf(pts, [])).toThrow();
	});
	it('medoidOf: the member with the smallest total distance', () => {
		// Points 1 and 2 tie (102): the lower index wins.
		expect(medoidOf(pts, [0, 1, 2, 3])).toBe(1);
		expect(medoidOf(pts, [1, 2, 3])).toBe(2);
		expect(medoidOf(pts, [0, 1])).toBe(0);
		expect(medoidOf(pts, [])).toBe(-1);
	});
	it('sameVector and boundsOf', () => {
		expect(sameVector([1, 2], [1, 2])).toBe(true);
		expect(sameVector([1, 2], [1, 2.0001])).toBe(false);
		expect(boundsOf(pts)).toEqual([0, 0, 100, 0]);
		expect(boundsOf([])).toBeNull();
	});
});
