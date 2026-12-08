import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { presetById } from './presets';
import {
	EXAMPLES,
	KNN_NOTES,
	LINEAR_NOTES,
	NN_VS_LINEAR,
	QUESTIONS,
	SUPERVISED_NOTES,
	SUPERVISION_CONTINUUM
} from './content';

const within = (c: { deck: keyof typeof decks; slide?: number | readonly [number, number] }) => {
	const last = typeof c.slide === 'number' ? c.slide : (c.slide?.[1] ?? 1);
	return last <= decks[c.deck].slides;
};

describe('classifier content', () => {
	it('cites slides that exist and links presets that exist', () => {
		for (const e of EXAMPLES) expect(within(e.cite)).toBe(true);
		for (const n of [...SUPERVISED_NOTES, ...KNN_NOTES, ...LINEAR_NOTES]) {
			expect(within(n.cite)).toBe(true);
			if (n.preset) expect(presetById(n.preset.id)?.label).toBe(n.preset.label);
		}
		for (const q of QUESTIONS) {
			expect(within(q.cite)).toBe(true);
			if (q.preset) expect(presetById(q.preset.id)?.label).toBe(q.preset.label);
		}
	});
	it('has unique example ids and both supervised and unsupervised problems', () => {
		expect(new Set(EXAMPLES.map((e) => e.id)).size).toBe(EXAMPLES.length);
		expect(EXAMPLES.some((e) => e.kind === 'Regression')).toBe(true);
		expect(EXAMPLES.some((e) => e.supervision === 'Unsupervised')).toBe(true);
	});
	it('has slide 22 as 4 + 2 + 2 + 3 items and the slide 41 continuum', () => {
		expect(NN_VS_LINEAR.map((g) => g.items.length)).toEqual([4, 2, 2, 3]);
		expect(SUPERVISION_CONTINUUM.map((c) => c.name)).toEqual([
			'Unsupervised',
			'Semi-supervised',
			'Weakly supervised',
			'Supervised'
		]);
	});
});
