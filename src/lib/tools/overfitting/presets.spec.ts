import { describe, expect, it } from 'vitest';
import { richProblems } from '$lib/components/ui/rich-text';
import { decks } from '$lib/lectures';
import { OVERFITTING_PRESETS, matchPreset, presetById } from './presets';
import { isSavedOverfittingState } from './state';

describe('overfitting presets', () => {
	it('have unique ids, valid values, and citations within their decks', () => {
		const ids = OVERFITTING_PRESETS.map((p) => p.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const p of OVERFITTING_PRESETS) {
			expect(isSavedOverfittingState(p.value)).toBe(true);
			const c = p.cite!;
			const last = typeof c.slide === 'number' ? c.slide : c.slide![1];
			expect(last).toBeLessThanOrEqual(decks[c.deck].slides);
		}
	});
	it('are matched back from their own scenarios', () => {
		for (const p of OVERFITTING_PRESETS) expect(matchPreset(p.value)?.id).toBe(p.id);
	});
	it('stop matching after an edit', () => {
		expect(matchPreset({ ...presetById('tree-depth')!.value, seed: 5 })).toBeUndefined();
		expect(matchPreset({ ...presetById('bias-variance')!.value, bvN: 7 })).toBeUndefined();
	});
	it('write notation in the inline markup', () => {
		for (const p of OVERFITTING_PRESETS) {
			expect(richProblems(p.label), p.id).toEqual([]);
			expect(richProblems(p.description ?? ''), p.id).toEqual([]);
		}
	});
});
