import { describe, expect, it } from 'vitest';
import { EVALUATION_PRESETS } from './presets';
import {
	completeEvaluationState,
	defaultEvaluationState,
	isCandidates,
	isCounts,
	isSavedEvaluationState,
	isSplit,
	isValidRecords,
	parseCandidates
} from './state';

describe('isSavedEvaluationState', () => {
	it('accepts the default, every preset, and link shapes', () => {
		expect(isSavedEvaluationState(defaultEvaluationState())).toBe(true);
		for (const p of EVALUATION_PRESETS) {
			expect(isSavedEvaluationState(p.value)).toBe(true);
			expect(isSavedEvaluationState({ preset: p.id })).toBe(true);
		}
		expect(isSavedEvaluationState({ records: 'Yes No\nNo No', folds: 3, tab: 'matrix' })).toBe(
			true
		);
	});
	it('rejects wrong shapes and ranges', () => {
		for (const bad of [
			null,
			[],
			{ preset: 'x' },
			{ tab: 'splits' },
			{ data: 'moons' },
			{ n: 5 },
			{ n: 401 },
			{ noise: 0.5 },
			{ seed: -1 },
			{ model: 'svm' },
			{ split: [50, 30, 30] },
			{ split: [5, 45, 50] },
			{ folds: 1 },
			{ folds: 11 },
			{ shuffle: 1 },
			{ depth: 21 },
			{ leaf: 0 },
			{ neighbors: 51 },
			{ depths: [] },
			{ depths: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
			{ leaves: [0] },
			{ leaves: [1, 2, 3, 4, 5] },
			{ ks: [1.5] },
			{ gridSource: 'other' },
			{ records: 'Yes' },
			{ matrixMode: 'grid' },
			{ counts: [[1, 2]] },
			{
				counts: [
					[1, 2],
					[3, -1]
				]
			},
			{ cycleStep: -2 }
		])
			expect(isSavedEvaluationState(bad)).toBe(false);
	});
});

describe('completeEvaluationState', () => {
	it('fills a preset link and lets fields override it', () => {
		const s = completeEvaluationState({ preset: 'kfold-10', folds: 4 });
		expect(s.tab).toBe('cv');
		expect(s.folds).toBe(4);
		expect(s.cvStep).toBe(-1);
	});
	it('uses the defaults for an empty link', () => {
		expect(completeEvaluationState({})).toEqual(defaultEvaluationState());
	});
});

describe('guards', () => {
	it('check splits, candidate lists, counts, and records', () => {
		expect(isSplit([60, 20, 20])).toBe(true);
		expect(isSplit([100, 0, 0])).toBe(true);
		expect(isCandidates([2, 4, 8], 1, 10)).toBe(true);
		expect(isCandidates([2, 40], 1, 10)).toBe(false);
		expect(
			isCounts([
				[1, 0],
				[0, 1]
			])
		).toBe(true);
		expect(isValidRecords('a b')).toBe(true);
		expect(isValidRecords('')).toBe(false);
	});
});

describe('parseCandidates', () => {
	it('reads whole numbers in range, dropping repeats', () => {
		expect(parseCandidates('2, 4 8;4', 1, 10)).toEqual({ values: [2, 4, 8], error: null });
		expect(parseCandidates('', 1, 10).error).toBe('Type at least one value.');
		expect(parseCandidates('2, x', 1, 10).error).toBe('“x” is not a whole number.');
		expect(parseCandidates('2, 11', 1, 10).error).toBe('Values from 1 to 10.');
		expect(parseCandidates('1 2 3 4 5 6 7 8 9', 1, 10).error).toBe('At most 8 values.');
		expect(parseCandidates('1 2 3 4 5', 1, 10, 4).error).toBe('At most 4 values.');
	});
});
