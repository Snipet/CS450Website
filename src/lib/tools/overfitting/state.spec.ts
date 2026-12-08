import { describe, expect, it } from 'vitest';
import {
	completeOverfittingState,
	defaultOverfittingState,
	isSavedOverfittingState
} from './state';

describe('isSavedOverfittingState', () => {
	it('accepts the default and link shapes', () => {
		expect(isSavedOverfittingState(defaultOverfittingState())).toBe(true);
		expect(isSavedOverfittingState({ preset: 'knn-k', noise: 0.2, seed: 4 })).toBe(true);
		expect(isSavedOverfittingState({ tab: 'mammals', family: 'polynomial' })).toBe(true);
	});
	it('rejects wrong shapes and ranges', () => {
		for (const bad of [
			null,
			'x',
			{ preset: 'nope' },
			{ tab: 'other' },
			{ family: 'svm' },
			{ shape: 'square' },
			{ nTrain: 5 },
			{ nHeld: 600 },
			{ noise: 1.5 },
			{ seed: 1.5 },
			{ showTest: 'no' },
			{ bvN: 2 },
			{ bvAdded: 0 },
			{ bvNoise: 0.5 },
			{ set: 'validation' },
			{ level: -2 },
			{ bvStep: 3 },
			{ mStep: 101 }
		])
			expect(isSavedOverfittingState(bad)).toBe(false);
	});
});

describe('completeOverfittingState', () => {
	it('fills a preset and lets fields override it', () => {
		const s = completeOverfittingState({ preset: 'polynomial', seed: 7 });
		expect(s.family).toBe('polynomial');
		expect(s.nTrain).toBe(15);
		expect(s.seed).toBe(7);
		expect(s.level).toBe(-1);
		expect(s.mStep).toBe(0);
	});
	it('uses the defaults for an empty link', () => {
		expect(completeOverfittingState({})).toEqual(defaultOverfittingState());
	});
});
