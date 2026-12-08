import { describe, expect, it } from 'vitest';
import { decode, encode } from '$lib/url-state';
import { BAYES_PRESETS } from './presets';
import {
	LAST_STEP,
	completeBayesRuleState,
	defaultBayesRuleState,
	isEventName,
	isSavedBayesRuleState
} from './state';

describe('Bayes’ rule tool state', () => {
	it('opens on Marie’s wedding with the whole derivation shown', () => {
		const d = defaultBayesRuleState();
		expect(d).toMatchObject({
			h: 'rain',
			e: 'predict',
			prior: '5/365',
			population: null,
			step: LAST_STEP
		});
		expect(isSavedBayesRuleState(d)).toBe(true);
	});

	it('opens a preset from a { preset } link, with explicit fields winning', () => {
		expect(isSavedBayesRuleState({ preset: 'screening' })).toBe(true);
		expect(completeBayesRuleState({ preset: 'screening' })).toMatchObject({
			h: 'cancer',
			prior: '0.01',
			falseAlarm: '0.096'
		});
		expect(completeBayesRuleState({ preset: 'screening', prior: '0.02' }).prior).toBe('0.02');
		expect(completeBayesRuleState({ h: 'x' })).toMatchObject({
			h: 'x',
			e: 'predict',
			view: 'probabilities'
		});
	});

	it('round-trips through the URL hash', () => {
		const s = { ...defaultBayesRuleState(), population: 3650, view: 'counts' as const, step: 2 };
		expect(decode(encode(s), isSavedBayesRuleState)).toEqual(s);
	});

	it('rejects bad shapes and values', () => {
		for (const bad of [
			null,
			[],
			'x',
			{ preset: 'nope' },
			{ h: '' },
			{ h: 'a|b' },
			{ e: 'x'.repeat(30) },
			{ prior: 5 },
			{ prior: 'x'.repeat(40) },
			{ population: 0 },
			{ population: 1.5 },
			{ population: 1e9 },
			{ view: 'table' },
			{ step: -1 }
		])
			expect(isSavedBayesRuleState(bad)).toBe(false);
	});

	it('every preset passes the validator', () => {
		for (const p of BAYES_PRESETS)
			expect(isSavedBayesRuleState({ ...p.value, preset: p.id })).toBe(true);
		expect(isEventName('Cavity = true')).toBe(true);
		expect(isEventName('P(x)')).toBe(false);
	});
});
