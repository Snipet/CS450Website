import { describe, expect, it } from 'vitest';
import { decode, encode } from '$lib/url-state';
import {
	completeNeuronState,
	defaultNeuronState,
	isNeuronActivation,
	isSavedNeuronState
} from './state';

describe('neuron tool state', () => {
	it('opens on Hidden 1 of slide 9, AND, and the perceptron from 0', () => {
		const d = defaultNeuronState();
		expect(d).toMatchObject({
			x: [1, 0],
			w: [3.7, 3.7],
			b: -1.5,
			activation: 'sigmoid',
			table: '0001',
			alpha: 0.5,
			step: 0
		});
		expect(isSavedNeuronState(d)).toBe(true);
	});

	it('accepts the LinkStates shape and opens a linked preset', () => {
		expect(isSavedNeuronState({})).toBe(true);
		expect(isSavedNeuronState({ preset: 'learn-xor' })).toBe(true);
		const s = completeNeuronState({ preset: 'learn-xor' });
		expect(s).toMatchObject({ table: '0110', alpha: 0.5, startW1: 0, step: 0 });
		expect(s.x).toEqual(defaultNeuronState().x);
		const n = completeNeuronState({ preset: 'umbrella', b: -1 });
		expect(n).toMatchObject({ x: [0, 1, 0], w: [1, 3, 0.5], b: -1, activation: 'sgn' });
		const linked = completeNeuronState({ x: [2], w: [-1], activation: 'relu', table: '1000' });
		expect(linked).toMatchObject({ x: [2], w: [-1], b: -1.5, activation: 'relu', table: '1000' });
	});

	it('rejects bad shapes and values', () => {
		for (const bad of [
			null,
			[],
			'x',
			{ preset: 'nope' },
			{ x: [1, 2] },
			{ w: [1] },
			{ x: [1, 2], w: [1] },
			{ x: [], w: [] },
			{ x: [1, 2, 3, 4, 5, 6, 7], w: [1, 2, 3, 4, 5, 6, 7] },
			{ x: [1e9], w: [1] },
			{ x: ['1'], w: [1] },
			{ b: NaN },
			{ activation: 'linear' },
			{ table: '012' },
			{ lineW1: 500 },
			{ alpha: 0 },
			{ alpha: 0.0001 },
			{ alpha: 11 },
			{ startB: 'x' },
			{ step: -1 },
			{ step: 1.5 }
		])
			expect(isSavedNeuronState(bad)).toBe(false);
		expect(isNeuronActivation('sgn')).toBe(true);
		expect(isNeuronActivation('tanh')).toBe(false);
	});

	it('round-trips through the URL hash', () => {
		const s = { ...defaultNeuronState(), table: '0110', step: 7 };
		const back = decode(encode(s), isSavedNeuronState);
		expect(back).toEqual(s);
		expect(completeNeuronState(back!)).toEqual(s);
	});
});
