import { describe, expect, it } from 'vitest';
import { decode, encode } from '$lib/url-state';
import {
	SHORTCUT_POLICY,
	completeMdpState,
	defaultMdpState,
	isAlgorithm,
	isSavedMdpState,
	isValidWorld
} from './state';

describe('MDP tool state', () => {
	it('opens on the 4×3 world with value iteration', () => {
		const d = defaultMdpState();
		expect(d).toMatchObject({
			stepReward: -0.04,
			gamma: 1,
			forward: 0.8,
			algorithm: 'vi',
			policy: SHORTCUT_POLICY,
			square: '(3,3)',
			prizes: [100, 1000, 10000, 50000],
			chances: [0.9, 0.75, 0.5, 0.1]
		});
		expect(isSavedMdpState(d)).toBe(true);
	});

	it('accepts the LinkStates shape', () => {
		expect(isSavedMdpState({})).toBe(true);
		expect(isSavedMdpState({ preset: 'shortcut' })).toBe(true);
		expect(isSavedMdpState({ corridorGamma: 0.5, panel: 'corridor' })).toBe(true);
		expect(
			isSavedMdpState({
				world: 'S . +1',
				stepReward: -1,
				gamma: 0.9,
				algorithm: 'pi',
				policy: 'RR.'
			})
		).toBe(true);
	});

	it('rejects bad shapes and values', () => {
		for (const bad of [
			null,
			[],
			'x',
			{ world: 'S x' },
			{ world: 5 },
			{ stepReward: 11 },
			{ gamma: 1.5 },
			{ forward: -0.1 },
			{ algorithm: 'q' },
			{ policy: 'RRX' },
			{ step: -1 },
			{ step: 1.5 },
			{ square: '3,3' },
			{ corridorSquares: 9 },
			{ corridorGoal: 1000 },
			{ prizes: [] },
			{ prizes: [-1] },
			{ chances: [2] },
			{ discountK: 2000 },
			{ rewards: 'x'.repeat(700) },
			{ world: `S +1${' '.repeat(700)}` },
			{ panel: 'run' },
			{ preset: 7 }
		])
			expect(isSavedMdpState(bad)).toBe(false);
	});

	it('fills in defaults over a base and evens out the game show lists', () => {
		const base = { ...defaultMdpState(), stepReward: -2 };
		const s = completeMdpState({ gamma: 0.5, prizes: [1, 2, 3], chances: [0.5, 0.5] }, base);
		expect(s.stepReward).toBe(-2);
		expect(s.gamma).toBe(0.5);
		expect(s.prizes).toEqual([1, 2]);
		expect(s.chances).toEqual([0.5, 0.5]);
	});

	it('round-trips through the URL hash', () => {
		const s = { ...defaultMdpState(), step: 12, square: '(3,1)' };
		expect(decode(encode(s), isSavedMdpState)).toEqual(s);
		expect(decode('#v1.garbage', isSavedMdpState)).toBeNull();
	});

	it('checks world text and algorithms', () => {
		expect(isValidWorld('. . . +1\n. # . -1\nS . . .')).toBe(true);
		expect(isValidWorld('. .\n.')).toBe(false);
		expect(isAlgorithm('pi')).toBe(true);
		expect(isAlgorithm('x')).toBe(false);
	});
});
