import { describe, expect, it } from 'vitest';
import { decks, type Citation } from '$lib/lectures';
import { CONVENTIONS, NOTES, QUESTIONS } from './content';
import { presetById } from './presets';

const within = (c: Citation) => {
	const slides =
		c.slide === undefined ? [] : typeof c.slide === 'number' ? [c.slide] : [...c.slide];
	return slides.every((n) => n >= 1 && n <= decks[c.deck].slides);
};

describe('naive bayes content', () => {
	it('cites slides that exist and links presets by their labels', () => {
		for (const n of NOTES) expect(within(n.cite)).toBe(true);
		for (const q of QUESTIONS) {
			expect(within(q.cite)).toBe(true);
			if (q.preset) expect(presetById(q.preset.id)?.label).toBe(q.preset.label);
		}
	});

	it('has unique ids', () => {
		expect(new Set(NOTES.map((n) => n.id)).size).toBe(NOTES.length);
		expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
		expect(CONVENTIONS.length).toBeGreaterThan(0);
	});
});
