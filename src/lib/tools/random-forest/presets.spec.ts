import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { RANDOM_FOREST_PRESETS, matchPreset, presetById } from './presets';
import { isSavedRandomForestState } from './state';

describe('random forest presets', () => {
	it('are valid, unique, cite real slides, and match themselves', () => {
		const ids = new Set<string>();
		for (const p of RANDOM_FOREST_PRESETS) {
			expect(ids.has(p.id)).toBe(false);
			ids.add(p.id);
			expect(isSavedRandomForestState(p.value), p.id).toBe(true);
			const slides = Array.isArray(p.cite!.slide) ? p.cite!.slide : [p.cite!.slide];
			for (const s of slides) expect(s).toBeLessThanOrEqual(decks.ensembles.slides);
			expect(matchPreset(p.value)?.id, p.id).toBe(p.id);
		}
		expect(presetById('nope')).toBeUndefined();
	});

	it('match on the forest settings of the view', () => {
		const p = presetById('tennis-forest')!.value;
		expect(matchPreset({ ...p, seed: 2 })).toBeUndefined();
		expect(matchPreset({ ...p, curves: { ...p.curves, n: 40 } })?.id).toBe('tennis-forest');
		expect(matchPreset({ ...p, subset: 'custom', m: 3 })).toBeUndefined();
	});
});
