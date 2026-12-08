import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { CONCEPTS, NOTES, QUESTIONS } from './content';
import { presetById } from './presets';

const BANNED = /help(s)? you|understand|intuition|learn by|explor|common mistake|misconception/i;

describe('k-means content', () => {
	const all = [...CONCEPTS, ...NOTES];
	it('cites slides that exist and links to existing presets', () => {
		for (const n of [...all, ...QUESTIONS]) {
			const s = n.cite.slide;
			const last = typeof s === 'number' ? s : s![1];
			expect(last).toBeLessThanOrEqual(decks[n.cite.deck].slides);
		}
		for (const n of NOTES) if (n.preset) expect(presetById(n.preset.id)).toBeDefined();
		for (const q of QUESTIONS)
			for (const p of q.presets ?? []) expect(presetById(p.id)).toBeDefined();
	});
	it('states what the slides say without teaching claims', () => {
		const text = [
			...all.flatMap((n) => [n.title, ...n.points]),
			...QUESTIONS.flatMap((q) => [q.question, q.answer])
		].join(' ');
		expect(text).not.toMatch(BANNED);
		expect(new Set(all.map((n) => n.id)).size).toBe(all.length);
	});
});
