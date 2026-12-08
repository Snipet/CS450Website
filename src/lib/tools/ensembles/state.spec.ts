import { describe, expect, it } from 'vitest';
import {
	completeEnsemblesState,
	defaultEnsemblesState,
	defaultLabels,
	isLabelExample,
	isSavedEnsemblesState,
	isValidData,
	oddIn,
	wholeIn
} from './state';
import { presetById } from './presets';

describe('ensembles URL state', () => {
	it('accepts the default, a preset link, and partial links', () => {
		expect(isSavedEnsemblesState(defaultEnsemblesState())).toBe(true);
		expect(isSavedEnsemblesState({ preset: 'bagging-slides' })).toBe(true);
		expect(isSavedEnsemblesState({ view: 'boosting', data: 'x: 1 2\ny: 1 -1' })).toBe(true);
		expect(isSavedEnsemblesState({ n: 25, eps: 0.6 })).toBe(true);
	});

	it('rejects wrong shapes and ranges', () => {
		for (const bad of [
			null,
			[],
			'x',
			{ view: 'nope' },
			{ n: 24 },
			{ n: 103 },
			{ eps: 1.5 },
			{ data: 'x: 1\ny: 2' },
			{ bagRounds: 0 },
			{ boostSeed: -1 },
			{ convention: 'other' },
			{ draws: 0 },
			{ labels: { classes: ['a'], coders: [] } },
			{ steps: { bagging: -1 } },
			{ preset: 'x'.repeat(81) }
		])
			expect(isSavedEnsemblesState(bad), JSON.stringify(bad)).toBe(false);
	});

	it('checks the class-label example and the data text', () => {
		expect(isLabelExample(defaultLabels())).toBe(true);
		expect(isLabelExample({ classes: ['a', 'a'], coders: [] })).toBe(false);
		expect(isLabelExample({ classes: ['a', 'b'], coders: [{ ones: ['z'], prediction: 1 }] })).toBe(
			false
		);
		expect(isLabelExample({ classes: ['a b', 'c'], coders: [] })).toBe(false);
		expect(isValidData(42)).toBe(false);
	});

	it('fills in defaults, starting from a preset', () => {
		const base = presetById('adaboost-slides')!.value;
		const s = completeEnsemblesState({ preset: 'adaboost-slides', eps: 0.2 }, base);
		expect(s.view).toBe('boosting');
		expect(s.eps).toBe(0.2);
		expect(s.steps).toEqual({ bagging: 0, boosting: 0 });
		expect(completeEnsemblesState({ steps: { boosting: 2 } }).steps.boosting).toBe(2);
	});

	it('clamps numbers', () => {
		expect(wholeIn(NaN, 1, 5)).toBe(1);
		expect(wholeIn(Infinity, 1, 5)).toBe(5);
		expect(wholeIn(3.4, 1, 5)).toBe(3);
		expect(oddIn(24)).toBe(25);
		expect(oddIn(102)).toBe(101);
		expect(oddIn(-3)).toBe(1);
	});
});
