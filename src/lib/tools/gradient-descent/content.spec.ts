import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { NOTES } from './content';
import { DESCENT_PRESETS } from './presets';

const FORBIDDEN = [
	/help(s)? you/i,
	/\blearn(ing)? by\b/i,
	/intuition/i,
	/\bexplor/i,
	/\bdiscover/i,
	/\bstudents?\b/i,
	/common mistake/i,
	/misconception/i,
	/understand/i
];

describe('gradient-descent tool copy', () => {
	it('cites slides of the deck', () => {
		for (const n of NOTES) {
			expect(n.cite.deck).toBe('neural-nets');
			expect(n.cite.slide as number).toBeLessThanOrEqual(decks['neural-nets'].slides);
		}
	});

	it('states what things are, not what the site teaches', () => {
		const texts = [
			...NOTES.flatMap((n) => [n.title, ...n.points]),
			...DESCENT_PRESETS.flatMap((p) => [p.label, p.description ?? ''])
		];
		for (const t of texts) for (const re of FORBIDDEN) expect(t).not.toMatch(re);
	});
});
