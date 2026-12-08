import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { generate, parseDistribution, decide } from '$lib/theory/llm';
import { DECODING_PRESETS, matchPreset } from './presets';

describe('decoding presets', () => {
	it('have unique ids, groups, descriptions and valid citations', () => {
		expect(new Set(DECODING_PRESETS.map((p) => p.id)).size).toBe(DECODING_PRESETS.length);
		for (const p of DECODING_PRESETS) {
			expect(p.group).toBeTruthy();
			expect(p.description).toBeTruthy();
			expect(p.cite?.deck).toBe('llm');
			const slides = p.cite?.slide;
			const list = typeof slides === 'number' ? [slides] : (slides ?? []);
			for (const n of list) expect(n).toBeLessThanOrEqual(decks.llm.slides);
			// A range is a run of neighbouring slides ("slides 34–65" would cite 32 slides).
			if (Array.isArray(slides)) expect(slides[1] - slides[0]).toBeLessThanOrEqual(5);
		}
	});

	it('each preset matches itself', () => {
		for (const p of DECODING_PRESETS) expect(matchPreset(p.value)?.id).toBe(p.id);
	});

	it('ignores settings that do not matter', () => {
		const greedy = DECODING_PRESETS.find((p) => p.id === 'slide-5')!.value;
		expect(matchPreset({ ...greedy, seed: 42, k: 5, p: 0.5 })?.id).toBe('slide-5');
		expect(matchPreset({ ...greedy, temperature: 2 })).toBeUndefined();
	});

	it('slide 5: greedy picks on, the, mat', () => {
		const p = DECODING_PRESETS.find((x) => x.id === 'slide-5')!.value;
		const r = generate('The cat sat', { ...p, seed: p.seed });
		expect(r.tokens).toEqual(['on', 'the', 'mat']);
	});

	it('the sampling presets give the sentences they describe', () => {
		const text = (id: string) => {
			const v = DECODING_PRESETS.find((x) => x.id === id)!.value;
			return generate('The cat sat', v).text;
		};
		expect(text('sampling-run')).toBe('The cat sat on a chair.');
		expect(text('hot')).toBe('The cat sat on my bed.');
	});

	it('slide 33 with top-p 0.9 keeps four tokens; top-k 2 renormalizes to 0.615 / 0.385', () => {
		const top = DECODING_PRESETS.find((x) => x.id === 'slide-33')!.value;
		const probs = parseDistribution(top.dist, top.kind).probs!;
		expect(decide(probs, top).keptCount).toBe(4);
		const k2 = DECODING_PRESETS.find((x) => x.id === 'top-k')!.value;
		expect(decide(probs, k2).final.map((x) => x.toFixed(3))).toEqual([
			'0.615',
			'0.385',
			'0.000',
			'0.000',
			'0.000'
		]);
	});
});
