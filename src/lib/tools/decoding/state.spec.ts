import { describe, expect, it } from 'vitest';
import { decode, encode } from '$lib/url-state';
import {
	SLIDE_33_TEXT,
	clampTo,
	completeDecodingState,
	defaultDecodingState,
	isSavedDecodingState,
	isValidDistribution
} from './state';
import { DECODING_PRESETS, completeDecodingLink, isSavedDecodingLink, presetById } from './presets';

describe('decoding tool state', () => {
	it('opens on the slide 5 run and the slide 33 distribution', () => {
		const d = defaultDecodingState();
		expect(d).toMatchObject({
			prompt: 'cat',
			method: 'greedy',
			maxTokens: 3,
			dist: SLIDE_33_TEXT,
			kind: 'probabilities',
			step: 0
		});
		expect(isSavedDecodingLink(d)).toBe(true);
	});

	it('accepts the LinkStates shape and applies a preset first', () => {
		expect(isSavedDecodingLink({})).toBe(true);
		expect(isSavedDecodingLink({ preset: 'top-k' })).toBe(true);
		expect(isSavedDecodingLink({ preset: 'nope' })).toBe(false);
		const s = completeDecodingLink({ preset: 'top-k', seed: 9 });
		expect(s).toMatchObject({ method: 'top-k', k: 2, seed: 9, step: 0 });
		const t = completeDecodingLink({ dist: 'a 0.5\nb 0.5', method: 'sampling' });
		expect(t).toMatchObject({ dist: 'a 0.5\nb 0.5', kind: 'probabilities', method: 'sampling' });
		const scores = completeDecodingLink({ preset: 'temperature', dist: 'x 1\ny 2' });
		expect(scores.kind).toBe('probabilities');
		// A kind that does not fit the preset's text is ignored (the scores 2, 1, 0, −1 are not probabilities).
		const kindOnly = completeDecodingLink({ preset: 'temperature', kind: 'probabilities' });
		expect(kindOnly).toMatchObject({ kind: 'scores' });
		expect(isValidDistribution(kindOnly.dist, kindOnly.kind)).toBe(true);
		expect(completeDecodingLink({ kind: 'scores' }).kind).toBe('scores');
		expect(completeDecodingState({})).toEqual(defaultDecodingState());
	});

	it('rejects bad shapes and values', () => {
		for (const bad of [
			null,
			[],
			'x',
			{ prompt: 'unknown' },
			{ maxTokens: 0 },
			{ maxTokens: 99 },
			{ method: 'beam' },
			{ temperature: 0 },
			{ temperature: 50 },
			{ k: 0 },
			{ k: 1.5 },
			{ p: 0 },
			{ p: 1.5 },
			{ seed: -1 },
			{ dist: 'mat' },
			{ dist: 'mat 2' },
			{ dist: 'mat 99', kind: 'scores' },
			{ kind: 'logits' },
			{ samples: 0 },
			{ pairs: 5 },
			{ lossP: 0 },
			{ shots: 'many' },
			{ step: -1 }
		])
			expect(isSavedDecodingState(bad)).toBe(false);
		expect(isSavedDecodingState({ dist: 'mat 2', kind: 'scores' })).toBe(true);
	});

	it('round-trips through the URL hash and ignores garbage', () => {
		const s = { ...defaultDecodingState(), method: 'top-p' as const, step: 4 };
		expect(decode(encode(s), isSavedDecodingLink)).toEqual(s);
		expect(decode('#v1.garbage', isSavedDecodingLink)).toBeNull();
	});

	it('checks distributions and clamps numbers', () => {
		expect(isValidDistribution(SLIDE_33_TEXT, 'probabilities')).toBe(true);
		expect(isValidDistribution('mat', 'scores')).toBe(false);
		expect(clampTo(0.123, 0.05, 10)).toBe(0.12);
		expect(clampTo(NaN, 0.05, 10)).toBe(0.05);
		expect(clampTo(Infinity, 0.05, 10)).toBe(10);
		expect(clampTo(-Infinity, 0.05, 10)).toBe(0.05);
		expect(clampTo(99, 0.05, 10)).toBe(10);
	});

	it('every preset validates and is found by id', () => {
		for (const p of DECODING_PRESETS) {
			expect(isSavedDecodingLink(p.value)).toBe(true);
			expect(presetById(p.id)).toBe(p);
		}
	});
});
