import { describe, expect, it } from 'vitest';
import { presetById } from './presets';
import {
	completeRandomForestState,
	defaultRandomForestState,
	isSavedRandomForestState,
	numberIn,
	wholeIn
} from './state';

describe('random forest URL state', () => {
	it('accepts the default, preset links, and the LinkStates fields', () => {
		expect(isSavedRandomForestState(defaultRandomForestState())).toBe(true);
		expect(isSavedRandomForestState({ preset: 'mammal-vote' })).toBe(true);
		expect(
			isSavedRandomForestState({ view: 'vote', trees: 9, m: 1, bootstrap: false, seed: 4 })
		).toBe(true);
	});

	it('rejects wrong shapes and ranges', () => {
		for (const bad of [
			null,
			[],
			{ view: 'x' },
			{ trees: 0 },
			{ trees: 31 },
			{ m: 0 },
			{ topK: 1 },
			{ bootstrap: 'yes' },
			{ data: 'A, B\n1' },
			{ measure: 'misclassification' },
			{ record: [1] },
			{ curves: { n: 5 } },
			{ curves: { extra: 7 } },
			{ compare: { m: 3 } },
			{ compare: { trees: 51 } },
			{ steps: { build: -1 } }
		])
			expect(isSavedRandomForestState(bad), JSON.stringify(bad)).toBe(false);
	});

	it('fills in defaults; a link’s m sets a custom subset', () => {
		const s = completeRandomForestState({ m: 1 });
		expect(s.subset).toBe('custom');
		expect(s.m).toBe(1);
		const p = completeRandomForestState(
			{ preset: 'mammal-vote', seed: 9 },
			presetById('mammal-vote')!.value
		);
		expect(p.view).toBe('vote');
		expect(p.seed).toBe(9);
		expect(completeRandomForestState({ curves: { trees: 10 } }).curves.trees).toBe(10);
		expect(completeRandomForestState({ steps: { build: 4 } }).steps.build).toBe(4);
	});

	it('clamps numbers', () => {
		expect(wholeIn(NaN, 1, 9)).toBe(1);
		expect(wholeIn(-Infinity, 1, 9)).toBe(1);
		expect(wholeIn(Infinity, 1, 9)).toBe(9);
		expect(numberIn(0.5, 0, 0.3)).toBe(0.3);
		expect(numberIn(NaN, 0, 0.3)).toBe(0);
	});
});
