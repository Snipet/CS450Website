import { describe, expect, it } from 'vitest';
import { decode, encode } from '$lib/url-state';
import { completeRlhfState, defaultRlhfState, isSavedRlhfState, isScores } from './state';

describe('RLHF tool state', () => {
	it('opens on the slides’ examples', () => {
		const d = defaultRlhfState();
		expect(d).toMatchObject({
			scores: '10110101',
			G: 7,
			b: 10,
			ratio: 1.5,
			advantage: 1,
			epsilon: 0.2
		});
		expect(isSavedRlhfState(d)).toBe(true);
	});

	it('accepts the LinkStates shape', () => {
		expect(isSavedRlhfState({})).toBe(true);
		expect(isSavedRlhfState({ preset: 'grpo' })).toBe(true);
	});

	it('rejects bad shapes and values', () => {
		for (const bad of [
			null,
			[],
			{ scores: '' },
			{ scores: '102' },
			{ scores: '1'.repeat(17) },
			{ pick: 'C' },
			{ gamma: 2 },
			{ epsilon: -0.1 },
			{ ratio: 5 },
			{ kl: -1 },
			{ chosenPolicy: 1 },
			{ spread: 'x' },
			{ step: -1 },
			{ rA: 1e9 },
			{ preset: 3 }
		])
			expect(isSavedRlhfState(bad)).toBe(false);
	});

	it('fills in fields over a base and round-trips', () => {
		expect(completeRlhfState({ G: 85, b: 90 })).toMatchObject({ G: 85, b: 90, ratio: 1.5 });
		const s = { ...defaultRlhfState(), step: 3 };
		expect(decode(encode(s), isSavedRlhfState)).toEqual(s);
		expect(isScores('01')).toBe(true);
		expect(isScores('0')).toBe(false);
	});
});
