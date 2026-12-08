import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { DPO_TABLE, LLM_TABLE, NOTES, QUESTIONS, REWARD_SOURCES, RLVR_TABLE } from './content';
import { presetById } from './presets';

describe('RLHF content', () => {
	it('reproduces the slide tables', () => {
		expect(LLM_TABLE.map((r) => r[0])).toEqual(['State', 'Action', 'Policy', 'Episode', 'Reward']);
		expect(REWARD_SOURCES.map((r) => r.method)).toEqual([
			'RLHF',
			'DPO',
			'RLAIF / Constitutional AI',
			'RLVR'
		]);
		expect(DPO_TABLE.length).toBe(5);
		expect(RLVR_TABLE.every((r) => r[2] === '1 or 0')).toBe(true);
	});

	it('cites the deck and links to existing presets', () => {
		for (const item of [...NOTES, ...QUESTIONS]) {
			expect(item.cite.deck).toBe('rl');
			const slides =
				typeof item.cite.slide === 'number' ? [item.cite.slide] : [...item.cite.slide!];
			for (const n of slides) expect(n).toBeLessThanOrEqual(decks.rl.slides);
		}
		for (const q of QUESTIONS)
			if (q.preset) expect(presetById(q.preset.id)?.label).toBe(q.preset.label);
	});

	it('uses plain copy', () => {
		const text = JSON.stringify([NOTES, QUESTIONS]).toLowerCase();
		for (const phrase of ['helps you', 'intuition', 'learn by', 'common mistake', 'misconception'])
			expect(text).not.toContain(phrase);
	});
});
