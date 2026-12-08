import { describe, expect, it } from 'vitest';
import { formatPointsText, makeDataset } from '$lib/theory/neural';
import { decode, encode } from '$lib/url-state';
import { SLIDE_WEIGHTS } from './forward';
import {
	completeNetworkState,
	defaultNetworkState,
	isSavedNetworkState,
	scenarioOf
} from './state';

describe('neural-network tool state', () => {
	it('opens on the slide 9 forward pass for input (1, 0)', () => {
		const d = defaultNetworkState();
		expect(d).toMatchObject({
			tab: 'forward',
			weights: SLIDE_WEIGHTS,
			input: 'x10',
			round: true,
			activation: 'sigmoid',
			names: ['Cat', 'Dog', 'Truck'],
			scores: [2, 1, -1],
			dataset: 'xor',
			fstep: 0,
			tstep: 0
		});
		expect(isSavedNetworkState(d)).toBe(true);
		expect(scenarioOf(d)).not.toHaveProperty('fstep');
	});

	it('accepts the LinkStates shape and opens a linked preset', () => {
		expect(isSavedNetworkState({})).toBe(true);
		expect(isSavedNetworkState({ preset: 'spiral' })).toBe(true);
		expect(completeNetworkState({ preset: 'spiral' })).toMatchObject({
			tab: 'training',
			dataset: 'spiral',
			hidden: 2,
			width: 8
		});
		expect(completeNetworkState({ preset: 'cold', temperature: 3 })).toMatchObject({
			tab: 'softmax',
			temperature: 3
		});
		const linked = completeNetworkState({ tab: 'softmax', scores: [1, 2, 3, 4], correct: 3 });
		expect(linked.names).toEqual(['Cat', 'Dog', 'Truck', 'Class 4']);
		expect(linked.correct).toBe(3);
		const points = formatPointsText(makeDataset('circle').points);
		expect(isSavedNetworkState({ dataset: 'custom', points })).toBe(true);
		expect(completeNetworkState({ dataset: 'custom', points }).points).toBe(points);
	});

	it('rejects bad shapes and values', () => {
		for (const bad of [
			null,
			[],
			'x',
			{ preset: 'nope' },
			{ tab: 'other' },
			{ weights: [1, 2, 3] },
			{ weights: [...SLIDE_WEIGHTS.slice(0, 8), 1000] },
			{ input: 'x22' },
			{ round: 'yes' },
			{ activation: 'sgn' },
			{ sizes: 5 },
			{ z: 7 },
			{ layers: 0 },
			{ names: ['a'] },
			{ names: ['a', 'b'], scores: [1, 2, 3] },
			{ scores: [1, 99] },
			{ temperature: 0 },
			{ correct: 3 },
			{ correct: 1.5 },
			{ dataset: 'moons' },
			{ dataset: 'custom', points: '1 2' },
			{ dataSeed: -1 },
			{ hidden: 4 },
			{ width: 0 },
			{ trainActivation: 'tanh' },
			{ alpha: 0 },
			{ batch: 0 },
			{ epochs: 6000 },
			{ example: -1 },
			{ pass: 'sideways' },
			{ fstep: -1 },
			{ tstep: 0.5 }
		])
			expect(isSavedNetworkState(bad)).toBe(false);
	});

	it('round-trips through the URL hash', () => {
		const s = { ...defaultNetworkState(), tab: 'training' as const, tstep: 12, fstep: 2 };
		const back = decode(encode(s), isSavedNetworkState);
		expect(back).toEqual(s);
		expect(completeNetworkState(back!)).toEqual(s);
	});
});
