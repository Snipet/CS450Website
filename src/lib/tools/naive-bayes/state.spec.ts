import { describe, expect, it } from 'vitest';
import { decode, encode } from '$lib/url-state';
import { NAIVE_BAYES_PRESETS } from './presets';
import {
	MAX_STEP,
	completeNaiveBayesState,
	defaultNaiveBayesState,
	isK,
	isSavedNaiveBayesState
} from './state';

describe('naïve Bayes tool state', () => {
	it('opens on slide 26’s parameters at the decision', () => {
		const d = defaultNaiveBayesState();
		expect(d).toMatchObject({ source: 'slide', message: 'the to and', step: MAX_STEP });
		expect(isSavedNaiveBayesState(d)).toBe(true);
	});

	it('opens presets from links; explicit fields win', () => {
		expect(completeNaiveBayesState({ preset: 'no-smoothing' })).toMatchObject({
			source: 'trained',
			k: 0
		});
		expect(completeNaiveBayesState({ preset: 'no-smoothing', k: 2 }).k).toBe(2);
		expect(completeNaiveBayesState({ message: 'hi' })).toMatchObject({
			source: 'slide',
			message: 'hi'
		});
	});

	it('round-trips every preset through the hash', () => {
		for (const p of NAIVE_BAYES_PRESETS) {
			const s = { ...p.value, step: 3 };
			expect(decode(encode(s), isSavedNaiveBayesState)).toEqual(s);
		}
	});

	it('rejects bad values', () => {
		for (const bad of [
			null,
			[],
			{ preset: 'x' },
			{ source: 'given' },
			{ corpus: 3 },
			{ corpus: 'x'.repeat(30_000) },
			{ k: -1 },
			{ k: '1' },
			{ k: 11 },
			{ message: 'x'.repeat(30_000) },
			{ step: 1.5 }
		])
			expect(isSavedNaiveBayesState(bad)).toBe(false);
		expect([isK(0), isK(0.5), isK(0.25), isK(10), isK(NaN), isK(-1), isK(10.5)]).toEqual([
			true,
			true,
			true,
			true,
			false,
			false,
			false
		]);
	});
});
