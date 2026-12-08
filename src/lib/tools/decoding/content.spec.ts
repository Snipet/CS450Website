import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { crossEntropy } from '$lib/theory/llm';
import { HALLUCINATION, ICL_CARDS, LOSS_TABLE, QUESTIONS, TRAINING_LOOP } from './content';
import { presetById } from './presets';

describe('decoding content', () => {
	it('the slide 30 table matches −ln(p)', () => {
		for (const row of LOSS_TABLE) expect(crossEntropy(row.p).toFixed(2)).toBe(row.loss);
		expect(TRAINING_LOOP).toHaveLength(5);
	});

	it('questions cite the deck and link to presets that exist', () => {
		for (const q of QUESTIONS) {
			expect(q.cite.deck).toBe('llm');
			const s = q.cite.slide;
			expect(typeof s === 'number' ? s : s![1]).toBeLessThanOrEqual(decks.llm.slides);
			if (q.preset) expect(presetById(q.preset.id)?.label).toBe(q.preset.label);
		}
	});

	it('hallucination and in-context lists follow slides 53 and 36', () => {
		expect(HALLUCINATION.why).toHaveLength(4);
		expect(HALLUCINATION.helps).toHaveLength(4);
		expect(HALLUCINATION.banner).toBe('Fluent is not the same as correct');
		expect(ICL_CARDS.map((c) => c.title)).toEqual([
			'Before: fine-tune once per task',
			'GPT-3: one model, many tasks'
		]);
	});
});
