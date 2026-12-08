import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { LOOP_TABLE, METHOD_MAP, NOTES, QUESTIONS, SUPERVISED_TABLE } from './content';
import { presetById } from './presets';

describe('Q-learning content', () => {
	it('cites the deck and links to existing presets', () => {
		for (const item of [...NOTES, ...QUESTIONS, LOOP_TABLE, SUPERVISED_TABLE, METHOD_MAP]) {
			expect(item.cite.deck).toBe('rl');
			const slides =
				typeof item.cite.slide === 'number' ? [item.cite.slide] : [...item.cite.slide!];
			for (const n of slides) expect(n).toBeLessThanOrEqual(decks.rl.slides);
		}
		for (const item of [...NOTES, ...QUESTIONS])
			if (item.preset) expect(presetById(item.preset.id)?.label).toBe(item.preset.label);
	});

	it('uses plain copy', () => {
		const text = JSON.stringify([NOTES, QUESTIONS]).toLowerCase();
		for (const phrase of ['helps you', 'intuition', 'learn by', 'common mistake', 'misconception'])
			expect(text).not.toContain(phrase);
	});
});
