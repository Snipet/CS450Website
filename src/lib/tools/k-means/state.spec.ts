import { describe, expect, it } from 'vitest';
import { KMEANS_PRESETS } from './presets';
import {
	completeKMeansState,
	defaultKMeansState,
	isSavedKMeansState,
	isValidPointsText,
	wholeIn
} from './state';

describe('k-means URL state', () => {
	it('defaults to the slide 18 preset', () => {
		const d = defaultKMeansState();
		expect(d.points).toBe(KMEANS_PRESETS[0].value.points);
		expect(d.step).toBe(0);
		expect(isSavedKMeansState(d)).toBe(true);
	});

	it('accepts a link with only a preset, and fields next to it override the preset', () => {
		expect(isSavedKMeansState({ preset: 'twenty-4' })).toBe(true);
		const s = completeKMeansState({ preset: 'twenty-4' });
		expect(s.k).toBe(4);
		expect(s.points).toBe(KMEANS_PRESETS.find((p) => p.id === 'twenty-4')!.value.points);
		expect(completeKMeansState({ preset: 'twenty-4', metric: 'manhattan' }).metric).toBe(
			'manhattan'
		);
		expect(completeKMeansState({ preset: 'silhouette' }).point).toBe(0);
		expect(completeKMeansState({ points: '1 1\n2 2', k: 2, init: 'random' })).toMatchObject({
			points: '1 1\n2 2',
			k: 2,
			init: 'random',
			point: null
		});
	});

	it('rejects garbage and out-of-range fields', () => {
		for (const bad of [
			null,
			[],
			'x',
			{ preset: 'nope' },
			{ points: 'A: 1' },
			{ points: 5 },
			{ k: 0 },
			{ k: 11 },
			{ k: 1.5 },
			{ init: 'farthest' },
			{ seed: -1 },
			{ metric: 'cosine' },
			{ stop: 'never' },
			{ empty: 'drop' },
			{ scaling: 'log' },
			{ point: -1 },
			{ chart: 'other' },
			{ step: -2 }
		])
			expect(isSavedKMeansState(bad)).toBe(false);
		expect(isSavedKMeansState({ point: null })).toBe(true);
		expect(isValidPointsText('centroid: 1 1\n0 0')).toBe(true);
		expect(isValidPointsText('matrix:\n0')).toBe(false);
	});

	it('wholeIn clamps and rounds', () => {
		expect(wholeIn(3.6, 1, 10)).toBe(4);
		expect(wholeIn(99, 1, 10)).toBe(10);
		expect(wholeIn(NaN, 1, 10)).toBe(1);
		expect(wholeIn(Infinity, 1, 10)).toBe(10);
	});
});
