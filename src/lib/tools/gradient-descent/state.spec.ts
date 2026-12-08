import { describe, expect, it } from 'vitest';
import { decode, encode } from '$lib/url-state';
import { completeDescentState, defaultDescentState, isSavedDescentState } from './state';

describe('gradient-descent tool state', () => {
	it('opens on the slide 14 example', () => {
		const d = defaultDescentState();
		expect(d).toEqual({
			start: -2.5,
			alpha: 0.15,
			steps: 5,
			examples: 1000,
			batch: 32,
			epochs: 10,
			step: 0
		});
		expect(isSavedDescentState(d)).toBe(true);
	});

	it('accepts the LinkStates shape and opens a linked preset', () => {
		expect(isSavedDescentState({})).toBe(true);
		expect(completeDescentState({ preset: 'diverge' })).toMatchObject({ alpha: 1.1, steps: 10 });
		expect(completeDescentState({ preset: 'diverge', alpha: 0.2 }).alpha).toBe(0.2);
		expect(completeDescentState({ preset: 'batches-256' })).toMatchObject({
			examples: 60000,
			batch: 256,
			epochs: 20,
			alpha: 0.15
		});
	});

	it('rejects bad shapes and values', () => {
		for (const bad of [
			null,
			[],
			{ preset: 'x' },
			{ start: 11 },
			{ alpha: -0.1 },
			{ alpha: 3 },
			{ steps: 0 },
			{ steps: 101 },
			{ examples: 0 },
			{ batch: 1.5 },
			{ epochs: 'many' },
			{ step: -1 }
		])
			expect(isSavedDescentState(bad)).toBe(false);
	});

	it('round-trips through the URL hash', () => {
		const s = { ...defaultDescentState(), alpha: 0.9, step: 4 };
		const back = decode(encode(s), isSavedDescentState);
		expect(back).toEqual(s);
		expect(completeDescentState(back!)).toEqual(s);
	});
});
