import { describe, expect, it } from 'vitest';
import { CLASSIFIER_PRESETS } from './presets';
import {
	completeClassifiersState,
	defaultClassifiersState,
	isSavedClassifiersState,
	isTab,
	isTieRule,
	isValidData
} from './state';

describe('isSavedClassifiersState', () => {
	it('accepts the default, every preset, and link shapes', () => {
		expect(isSavedClassifiersState(defaultClassifiersState())).toBe(true);
		for (const p of CLASSIFIER_PRESETS) {
			expect(isSavedClassifiersState({ ...p.value, step: 0 })).toBe(true);
			expect(isSavedClassifiersState({ preset: p.id })).toBe(true);
		}
		expect(isSavedClassifiersState({})).toBe(true);
		expect(isSavedClassifiersState({ data: '1 2 a\n3 4 b', query: [2, 3], k: 1, tab: 'knn' })).toBe(
			true
		);
	});
	it('rejects wrong shapes and ranges', () => {
		for (const bad of [
			null,
			[],
			'x',
			{ preset: 'nope' },
			{ tab: 'other' },
			{ data: '1 x a' },
			{ data: 5 },
			{ query: [1] },
			{ query: [1, Number.NaN] },
			{ k: 0 },
			{ k: 51 },
			{ k: 2.5 },
			{ tie: 'random' },
			{ regions: 'yes' },
			{ w: [1, 2, 3] },
			{ b: 1e9 },
			{ positive: 3 },
			{ W: [[1, 2, 3, 4]] },
			{
				W: [
					[1, 2, 3, 4],
					[1, 2, 3, 4],
					[1, 2, 3, 1e6]
				]
			},
			{ x: [1, 2, 3] },
			{ bias: [1, 2] },
			{ step: -2 }
		])
			expect(isSavedClassifiersState(bad)).toBe(false);
	});
});

describe('completeClassifiersState', () => {
	it('fills a preset link with the preset and overrides fields', () => {
		const s = completeClassifiersState({ preset: 'k5-figure', k: 3 });
		expect(s.k).toBe(3);
		expect(s.query).toEqual([150, 155]);
		expect(s.step).toBe(-1);
	});
	it('uses the default for an empty link', () => {
		expect(completeClassifiersState({})).toEqual(defaultClassifiersState());
	});
	it('copies arrays', () => {
		const W = [
			[1, 2, 3, 4],
			[1, 2, 3, 4],
			[1, 2, 3, 4]
		];
		const s = completeClassifiersState({ W });
		expect(s.W).toEqual(W);
		expect(s.W).not.toBe(W);
	});
});

describe('guards', () => {
	it('check tabs, tie rules, and data', () => {
		expect(isTab('linear')).toBe(true);
		expect(isTab('cv')).toBe(false);
		expect(isTieRule('none')).toBe(true);
		expect(isValidData('1 1 a')).toBe(true);
		expect(isValidData('')).toBe(false);
		expect(isValidData('1 1 a'.repeat(5000))).toBe(false);
	});
});
