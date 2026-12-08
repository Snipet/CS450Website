import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { NOTES, QUESTIONS, REWARD_VARIANTS } from './content';
import { presetById } from './presets';
import {
	FOUR_BY_THREE,
	FOUR_BY_THREE_SETTINGS,
	finalValues,
	gridMdp,
	valueIteration
} from '$lib/theory/rl';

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

	it('works the slide 22 Up row with V(2,3), correcting the notes’ 0.812 (slide 22 notes)', () => {
		const mdp = gridMdp(FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS);
		const v = finalValues(valueIteration(mdp));
		const at = (name: string) => Number(v[mdp.states.indexOf(name)].toFixed(3));
		expect(at('(2,3)')).toBe(0.868);
		const answer = QUESTIONS.find((q) => q.id === 'up-row')!.answer;
		expect(answer).toContain('0.1 × (−0.04 + 0.868)');
		const up = 0.8 * (-0.04 + at('(3,3)')) + 0.1 * (-0.04 + at('(2,3)')) + 0.1 * (-0.04 + 1);
		expect(up.toFixed(3)).toBe('0.881');
		// The notes' version, with V(1,3) = 0.812 for the left slip, does not give 0.881.
		const notes = 0.8 * (-0.04 + 0.918) + 0.1 * (-0.04 + 0.812) + 0.1 * (-0.04 + 1);
		expect(notes.toFixed(3)).toBe('0.876');
	});

	it('works (3,1) from the rounded values as the slide 13 notes do', () => {
		const answer = QUESTIONS.find((q) => q.id === 'best-neighbor')!.answer;
		const up = -0.04 + 0.8 * 0.66 + 0.1 * 0.655 + 0.1 * 0.388;
		expect(up.toFixed(3)).toBe('0.592');
		expect(answer).toContain('= 0.592 (0.593 from the unrounded values');
	});
});
