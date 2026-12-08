import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { ENSEMBLES_PRESETS, matchPreset, presetById } from './presets';
import { isSavedEnsemblesState } from './state';

describe('ensembles presets', () => {
	it('are valid states with unique ids and real citations', () => {
		const ids = new Set<string>();
		for (const p of ENSEMBLES_PRESETS) {
			expect(ids.has(p.id)).toBe(false);
			ids.add(p.id);
			expect(isSavedEnsemblesState(p.value), p.id).toBe(true);
			const slides = Array.isArray(p.cite!.slide) ? p.cite!.slide : [p.cite!.slide];
			for (const s of slides) expect(s).toBeLessThanOrEqual(decks.ensembles.slides);
			expect(matchPreset(p.value)?.id, p.id).toBe(p.id);
		}
		expect(presetById('nope')).toBeUndefined();
	});

	it('match only the keys the view shows', () => {
		const p = presetById('bagging-slides')!.value;
		expect(matchPreset({ ...p, n: 3, bagRounds: 7 })?.id).toBe('bagging-slides');
		expect(matchPreset({ ...p, bagSource: 'random' })).toBeUndefined();
	});
});
