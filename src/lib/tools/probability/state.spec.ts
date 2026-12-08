import { describe, expect, it } from 'vitest';
import { CAVITY_TOOTHACHE } from '$lib/theory/probability';
import { decode, encode } from '$lib/url-state';
import { PROBABILITY_PRESETS } from './presets';
import {
	completeProbabilityState,
	defaultProbabilityState,
	isSavedProbabilityState,
	isValidTable
} from './state';

describe('probability tool state', () => {
	it('opens on the Cavity/Toothache marginals', () => {
		const d = defaultProbabilityState();
		expect(d).toMatchObject({
			table: CAVITY_TOOTHACHE,
			tab: 'marginal',
			keep: ['Cavity'],
			step: 0
		});
		expect(isSavedProbabilityState(d)).toBe(true);
	});

	it('opens presets from { preset } links and tables from { table, tab }', () => {
		expect(completeProbabilityState({ preset: 'normalization' })).toMatchObject({
			tab: 'conditional',
			query: ['Toothache'],
			evidence: { Cavity: 'false' }
		});
		const own = completeProbabilityState({ table: 'A\nx 0.5\ny 0.5', tab: 'events' });
		expect(own).toMatchObject({ table: 'A\nx 0.5\ny 0.5', tab: 'events' });
		expect(isSavedProbabilityState({ table: 'A\nx 0.5\ny 0.5', tab: 'events' })).toBe(true);
	});

	it('round-trips through the URL hash', () => {
		for (const p of PROBABILITY_PRESETS) {
			const s = { ...p.value, step: 1 };
			expect(decode(encode(s), isSavedProbabilityState)).toEqual(s);
		}
	});

	it('rejects bad shapes, tables with errors and out-of-range values', () => {
		for (const bad of [
			null,
			[],
			{ preset: 'nope' },
			{ table: 'A\nx 0.5' },
			{ table: 5 },
			{ tab: 'bayes' },
			{ keep: 'Cavity' },
			{ keep: ['', 'x'] },
			{ evidence: { Cavity: 3 } },
			{ evidence: [] },
			{ a: [-1] },
			{ b: [1.5] },
			{ x: '' },
			{ order: [1] },
			{ row: 999 },
			{ step: -1 }
		])
			expect(isSavedProbabilityState(bad)).toBe(false);
		expect(isValidTable('A\nx 1')).toBe(true);
		expect(isValidTable('x'.repeat(20_000))).toBe(false);
	});
});
