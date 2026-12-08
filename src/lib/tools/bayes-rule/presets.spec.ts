import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { BAYES_PRESETS, matchPreset, presetById } from './presets';
import { analyze, fmt } from './view';

describe('Bayes’ rule presets', () => {
	it('have unique ids, valid citations and valid numbers', () => {
		expect(new Set(BAYES_PRESETS.map((p) => p.id)).size).toBe(BAYES_PRESETS.length);
		for (const p of BAYES_PRESETS) {
			const c = p.cite!;
			const slides = typeof c.slide === 'number' ? [c.slide] : [...(c.slide as [number, number])];
			for (const s of slides) expect(s).toBeLessThanOrEqual(decks[c.deck].slides);
			expect(analyze(p.value).result).not.toBeNull();
			expect(matchPreset(p.value)?.id).toBe(p.id);
			expect(presetById(p.id)).toBe(p);
		}
		expect(presetById('nope')).toBeUndefined();
	});

	it('reproduce the slide answers', () => {
		const post = (id: string) => fmt(analyze(presetById(id)!.value).result!.posterior);
		expect(post('wedding')).toBe('0.111');
		expect(post('wedding-rounded')).toBe('0.113');
		expect(post('screening')).toBe('0.0776');
		expect(post('nova')).toBe('0.0338');
		expect(post('cavity')).toBe('0.333');
		expect(post('burglary')).toBe('0.374');
	});

	it('never name people credited on the slides', () => {
		const text = JSON.stringify(BAYES_PRESETS);
		for (const name of ['Bayes (17', 'Thomas', 'xkcd', 'Kan']) expect(text).not.toContain(name);
	});
});
