import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { hasErrors } from '$lib/theory/diagnostics';
import { parsePoints } from '$lib/theory/learning';
import { CLASSIFIER_PRESETS, baseScenario, matchPreset, presetById } from './presets';

describe('classifier presets', () => {
	it('have unique ids, valid data, and citations within their decks', () => {
		const ids = CLASSIFIER_PRESETS.map((p) => p.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const p of CLASSIFIER_PRESETS) {
			expect(hasErrors(parsePoints(p.value.data).diagnostics)).toBe(false);
			const cite = p.cite!;
			const last = typeof cite.slide === 'number' ? cite.slide : cite.slide![1];
			expect(last).toBeLessThanOrEqual(decks[cite.deck].slides);
		}
	});
	it('are matched back from their own scenarios (except where they share one)', () => {
		for (const p of CLASSIFIER_PRESETS) {
			const found = matchPreset(p.value);
			if (p.id === 'class-scores') expect(found?.id).toBe('linear-toy');
			else expect(found?.id).toBe(p.id);
		}
	});
	it('stop matching after an edit', () => {
		expect(matchPreset({ ...presetById('k5-figure')!.value, k: 4 })).toBeUndefined();
		expect(matchPreset({ ...presetById('linear-toy')!.value, b: 0 })).toBeUndefined();
	});
	it('start from fresh copies of the base', () => {
		const a = baseScenario();
		a.W[0][0] = 99;
		expect(baseScenario().W[0][0]).toBe(0.2);
	});
});
