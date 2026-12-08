import { describe, expect, it } from 'vitest';
import { BURGLARY_NET } from '$lib/theory/probability';
import { decode, encode } from '$lib/url-state';
import { BAYES_NET_PRESETS } from './presets';
import {
	MAX_NET_STEP,
	completeBayesNetState,
	defaultBayesNetState,
	isSavedBayesNetState,
	isValidNetwork
} from './state';

describe('Bayesian network tool state', () => {
	it('opens on the burglar alarm network’s numbers', () => {
		const d = defaultBayesNetState();
		expect(d).toMatchObject({ network: BURGLARY_NET, tab: 'counts', step: 0 });
		expect(isSavedBayesNetState(d)).toBe(true);
	});

	it('opens presets from links at their last step; explicit fields win', () => {
		expect(completeBayesNetState({ preset: 'ordering-mjabe' })).toMatchObject({
			tab: 'ordering',
			ordering: ['MaryCalls', 'JohnCalls', 'Alarm', 'Burglary', 'Earthquake'],
			step: MAX_NET_STEP
		});
		expect(completeBayesNetState({ preset: 'slide-9', given: [] }).given).toEqual([]);
		expect(completeBayesNetState({ network: 'A\nB | A', tab: 'independence' }).network).toBe(
			'A\nB | A'
		);
	});

	it('round-trips every preset through the hash', () => {
		for (const p of BAYES_NET_PRESETS) {
			const s = { ...p.value, step: 2 };
			expect(decode(encode(s), isSavedBayesNetState)).toEqual(s);
		}
	});

	it('rejects bad shapes', () => {
		for (const bad of [
			null,
			[],
			{ preset: 'x' },
			{ network: 'A | A' },
			{ network: 7 },
			{ tab: 'cpt' },
			{ xs: 'A' },
			{ ys: [''] },
			{ assignment: { A: 1 } },
			{ evidence: [] },
			{ query: 3 },
			{ ordering: [1] },
			{ step: -1 },
			{ step: MAX_NET_STEP + 1 }
		])
			expect(isSavedBayesNetState(bad)).toBe(false);
		expect(isValidNetwork('A\nB | A')).toBe(true);
		expect(isValidNetwork('A | B\nB | A')).toBe(false);
	});
});
