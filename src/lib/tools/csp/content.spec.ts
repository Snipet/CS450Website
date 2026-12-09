import { describe, expect, it } from 'vitest';
import { plainText, richProblems } from '$lib/components/ui/rich-text';
import { decks, type Citation } from '$lib/lectures';
import { DEFINITIONS, QUESTIONS } from './content';
import { CSP_PRESETS } from './presets';

const within = (c: Citation) => {
	const slides =
		c.slide === undefined ? [] : typeof c.slide === 'number' ? [c.slide] : [...c.slide];
	return slides.every((n) => n >= 1 && n <= decks[c.deck].slides);
};

describe('csp content', () => {
	it('cites slides that exist and links presets by their labels', () => {
		for (const d of DEFINITIONS) expect(within(d.cite), d.id).toBe(true);
		for (const q of QUESTIONS) {
			expect(within(q.cite), q.id).toBe(true);
			const preset = q.preset;
			if (preset) expect(CSP_PRESETS.find((p) => p.id === preset.id)?.label).toBe(preset.label);
		}
	});

	it('has unique ids', () => {
		expect(new Set(DEFINITIONS.map((d) => d.id)).size).toBe(DEFINITIONS.length);
		expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
	});

	it('writes notation in the inline markup', () => {
		for (const d of DEFINITIONS) {
			expect(plainText(d.term), d.id).toBe(d.term);
			expect(richProblems(d.text), d.id).toEqual([]);
		}
		for (const q of QUESTIONS) {
			expect(richProblems(q.question), q.id).toEqual([]);
			expect(richProblems(q.answer), q.id).toEqual([]);
		}
	});
});
