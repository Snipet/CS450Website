import { describe, expect, it } from 'vitest';
import { decode, encode } from '$lib/url-state';
import { completeQState, defaultQState, isSavedQState, isValidWorld } from './state';

describe('Q-learning tool state', () => {
	it('opens on slide 32’s corridor', () => {
		const d = defaultQState();
		expect(d).toMatchObject({
			problem: 'corridor',
			behavior: 'right',
			alpha: 0.5,
			corridorGamma: 0.9,
			corridorGoal: 10,
			episodes: 3,
			averages: [0.4, 0.55, 0.3],
			plays: [20, 3, 2]
		});
		expect(isSavedQState(d)).toBe(true);
	});

	it('accepts the LinkStates shape', () => {
		expect(isSavedQState({})).toBe(true);
		expect(isSavedQState({ preset: 'grid-learn' })).toBe(true);
		expect(
			isSavedQState({
				problem: 'grid',
				world: 'S . +1',
				alpha: 0.2,
				epsilon: 0.1,
				episodes: 50,
				seed: 4
			})
		).toBe(true);
	});

	it('rejects bad shapes and values', () => {
		for (const bad of [
			null,
			[],
			{ problem: 'maze' },
			{ world: 'S x' },
			{ alpha: 2 },
			{ epsilon: -1 },
			{ episodes: 0 },
			{ episodes: 1e6 },
			{ seed: 1.5 },
			{ rule: 'td' },
			{ behavior: 'left' },
			{ schedule: 'x' },
			{ step: -1 },
			{ averages: [0.1, 0.2] },
			{ plays: [1, 2, 3.5] },
			{ chances: [0, 0, 2] },
			{ banditPlays: 0 },
			{ square: 'x'.repeat(20) }
		])
			expect(isSavedQState(bad)).toBe(false);
	});

	it('fills in fields over a base', () => {
		const base = { ...defaultQState(), problem: 'grid' as const };
		expect(completeQState({ alpha: 0.2 }, base)).toMatchObject({ problem: 'grid', alpha: 0.2 });
	});

	it('round-trips through the URL hash', () => {
		const s = { ...defaultQState(), step: 4 };
		expect(decode(encode(s), isSavedQState)).toEqual(s);
		expect(isValidWorld('. . . +1\n. # . -1\nS . . .')).toBe(true);
		expect(isValidWorld(7)).toBe(false);
	});
});
