import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { NOTES, QUESTIONS } from './content';
import { presetById } from './presets';

describe('DBSCAN content', () => {
	it('cites existing slides and presets, without teaching claims', () => {
		for (const n of [...NOTES, ...QUESTIONS]) {
			const s = n.cite.slide!;
			expect(typeof s === 'number' ? s : s[1]).toBeLessThanOrEqual(decks[n.cite.deck].slides);
		}
		for (const n of NOTES) if (n.preset) expect(presetById(n.preset.id)).toBeDefined();
		for (const q of QUESTIONS)
			for (const p of q.presets ?? []) expect(presetById(p.id)).toBeDefined();
		expect(JSON.stringify([NOTES, QUESTIONS])).not.toMatch(
			/help(s)? you|understand|intuition|learn by|explor|common mistake|misconception/i
		);
	});
});
