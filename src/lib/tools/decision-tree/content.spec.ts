import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { NOTES, QUESTIONS } from './content';
import { presetById } from './presets';

const BANNED =
	/helps you|learn by|build intuition|common mistake|misconception|explore|in the lab/i;

describe('content', () => {
	it('cites real slides and loads real presets', () => {
		for (const item of [...NOTES, ...QUESTIONS]) {
			const slides = Array.isArray(item.cite.slide) ? item.cite.slide : [item.cite.slide];
			for (const s of slides) expect(s).toBeLessThanOrEqual(decks[item.cite.deck].slides);
			if (item.preset) expect(presetById(item.preset.id)?.label, item.id).toBe(item.preset.label);
		}
	});

	it('states facts without teaching-purpose wording or names', () => {
		const text = JSON.stringify([NOTES, QUESTIONS]);
		expect(text).not.toMatch(BANNED);
		expect(text).not.toMatch(/Shannon|Ockham|Burns|Schwartz|Quinlan|Mitchell/);
	});
});
