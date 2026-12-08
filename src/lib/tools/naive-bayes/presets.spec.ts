import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { classNames } from '$lib/theory/probability';
import { NAIVE_BAYES_PRESETS, matchPreset, presetById } from './presets';
import { buildModel, classifyMessage, fmtLog } from './view';

const run = (id: string) => {
	const s = presetById(id)!.value;
	const { model } = buildModel(s);
	return { model: model!, v: classifyMessage(model!, s.message) };
};

describe('naïve Bayes presets', () => {
	it('have unique ids, valid citations, models without errors, and match themselves', () => {
		expect(new Set(NAIVE_BAYES_PRESETS.map((p) => p.id)).size).toBe(NAIVE_BAYES_PRESETS.length);
		for (const p of NAIVE_BAYES_PRESETS) {
			const c = p.cite!;
			const slides = typeof c.slide === 'number' ? [c.slide] : [...(c.slide as [number, number])];
			for (const n of slides) expect(n).toBeLessThanOrEqual(decks[c.deck].slides);
			const b = buildModel(p.value);
			expect(b.model).not.toBeNull();
			expect(b.diagnostics).toEqual([]);
			expect(matchPreset(p.value)?.id).toBe(p.id);
		}
	});

	it('give the stated results', () => {
		const slide = run('spam-slide');
		expect(classNames(slide.model)[slide.v.classification.best]).toBe('¬spam');
		expect(slide.v.classification.scores.map((s) => fmtLog(s.logScore))).toEqual([
			'−13.914',
			'−13.140'
		]);
		const hand = run('hand-corpus');
		expect(classNames(hand.model)[hand.v.classification.best]).toBe('¬spam');
		expect(hand.v.classification.scores[1].posterior).toBeCloseTo(6.906 / 11.906, 3);
		const zero = run('no-smoothing');
		expect(classNames(zero.model)[zero.v.classification.best]).toBe('spam');
		expect(zero.v.classification.scores[1].product).toBe(0);
		expect(zero.v.classification.scores[0].posterior).toBe(1);
		const under = run('underflow');
		expect(under.v.words).toHaveLength(750);
		expect(under.v.classification.scores.every((s) => s.underflow)).toBe(true);
		expect(classNames(under.model)[under.v.classification.best]).toBe('spam');
		const unlisted = run('spam-slide-unlisted');
		expect(unlisted.v.classification.unknown.map((u) => u.word)).toEqual(['you', '2002', 'offer']);
		expect(run('slide-messages').v.classification.known.length).toBeGreaterThan(3);
	});
});
