import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { NOTES, QUESTIONS } from './content';
import { OVERFITTING_TABS, presetById } from './presets';

const within = (c: { deck: keyof typeof decks; slide?: number | readonly [number, number] }) => {
	const last = typeof c.slide === 'number' ? c.slide : (c.slide?.[1] ?? 1);
	return last <= decks[c.deck].slides;
};

describe('overfitting content', () => {
	it('has notes for every tab with valid citations and presets', () => {
		for (const tab of OVERFITTING_TABS) {
			expect(NOTES[tab].length).toBeGreaterThan(0);
			for (const n of NOTES[tab]) {
				expect(within(n.cite)).toBe(true);
				if (n.preset) expect(presetById(n.preset.id)?.label).toBe(n.preset.label);
			}
		}
		for (const q of QUESTIONS) {
			expect(within(q.cite)).toBe(true);
			if (q.preset) expect(presetById(q.preset.id)?.label).toBe(q.preset.label);
		}
	});
	it('names no person', () => {
		const text = JSON.stringify([NOTES, QUESTIONS]);
		expect(text).not.toMatch(/Ockham|Shannon|Tan et al/);
	});
});
