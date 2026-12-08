import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { LINKAGES } from '$lib/theory/clustering';
import { LINKAGE_NOTES, NOTES, QUESTIONS } from './content';
import { presetById } from './presets';

const BANNED = /help(s)? you|understand|intuition|learn by|explor|common mistake|misconception/i;

describe('hierarchical content', () => {
	it('cites existing slides and presets', () => {
		const cites = [...NOTES, ...QUESTIONS].map((n) => n.cite);
		for (const l of LINKAGES) cites.push(LINKAGE_NOTES[l].cite);
		for (const c of cites) {
			const s = c.slide!;
			expect(typeof s === 'number' ? s : s[1]).toBeLessThanOrEqual(decks[c.deck].slides);
		}
		for (const n of NOTES) if (n.preset) expect(presetById(n.preset.id)).toBeDefined();
		for (const q of QUESTIONS)
			for (const p of q.presets ?? []) expect(presetById(p.id)).toBeDefined();
	});
	it('names a view only where the slide does (slides 35–38)', () => {
		expect(LINKAGES.map((l) => LINKAGE_NOTES[l].view)).toEqual([
			'Graph-based view',
			'Graph-based view',
			'Graph-based view',
			'Prototype-based view',
			null
		]);
	});
	it('has no teaching claims', () => {
		const text = JSON.stringify([NOTES, QUESTIONS, LINKAGE_NOTES]);
		expect(text).not.toMatch(BANNED);
	});
});
