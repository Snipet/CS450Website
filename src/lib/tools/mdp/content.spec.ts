import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { NOTES, QUESTIONS, REWARD_VARIANTS } from './content';
import { presetById } from './presets';

const slides = (c: { slide?: number | readonly [number, number] }) =>
	c.slide === undefined ? [] : typeof c.slide === 'number' ? [c.slide] : [...c.slide];

describe('MDP tool content', () => {
	it('cites slides of the deck and links to existing presets', () => {
		for (const item of [...NOTES, ...QUESTIONS]) {
			expect(item.cite.deck).toBe('rl');
			for (const n of slides(item.cite)) expect(n).toBeLessThanOrEqual(decks.rl.slides);
			if (item.preset) expect(presetById(item.preset.id)?.label).toBe(item.preset.label);
		}
		for (const v of REWARD_VARIANTS) expect(presetById(v.preset)).toBeDefined();
	});

	it('uses plain copy', () => {
		const text = JSON.stringify([NOTES, QUESTIONS]).toLowerCase();
		for (const phrase of [
			'helps you',
			'intuition',
			'learn by',
			'explore',
			'mistake',
			'misconception'
		])
			expect(text).not.toContain(phrase);
	});
});
