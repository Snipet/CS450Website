import { describe, expect, it } from 'vitest';
import { AGGLOMERATIVE_CODE, kMeansCode } from './pseudocode';

describe('pseudocode listings', () => {
	it('basic K-means (slide 17), with the slide 22 rule as a note on line 5', () => {
		expect(kMeansCode('unchanged').map((l) => l.n)).toEqual([1, 2, 3, 4, 5]);
		expect(kMeansCode('unchanged')[4].note).toBeUndefined();
		expect(kMeansCode('one-percent')[4].note).toMatch(/only 1% of the points change clusters/);
	});
	it('agglomerative clustering (slide 34)', () => {
		expect(AGGLOMERATIVE_CODE.map((l) => l.text)).toEqual([
			'Compute the proximity matrix',
			'Let each data point be a cluster',
			'Repeat',
			'Merge the two closest clusters',
			'Update the proximity matrix',
			'Until only a single cluster remains'
		]);
	});
});
