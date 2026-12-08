import { describe, expect, it } from 'vitest';
import { CAVITY_TOOTHACHE, DENTIST, marginal, parseJointText } from '$lib/theory/probability';
import { describeMarginalStep, describeStage } from './describe';
import { conditionalView } from './view';

const ct = parseJointText(CAVITY_TOOTHACHE);
const dentist = parseJointText(DENTIST);

describe('describeMarginalStep', () => {
	it('sums the atomic events of each entry (slide 18)', () => {
		const m = marginal(ct.joint!, ['Cavity']);
		expect(describeMarginalStep(ct.joint!, ct.texts, m, 0)).toBe(
			'P(Cavity = false): sum the atomic events with Cavity = false, summing out Toothache: 0.8 + 0.1 = 0.9.'
		);
		expect(describeMarginalStep(ct.joint!, ct.texts, m, 9)).toMatch(
			/^P\(Cavity = true\).*= 0\.1\.$/
		);
		const both = marginal(ct.joint!, ['Cavity', 'Toothache']);
		expect(describeMarginalStep(ct.joint!, ct.texts, both, 0)).toBe(
			'P(Cavity = false, Toothache = false): sum the atomic events with Cavity = false and Toothache = false: 0.8 = 0.8.'
		);
		const d = marginal(dentist.joint!, ['Cavity']);
		expect(describeMarginalStep(dentist.joint!, dentist.texts, d, 1)).toMatch(
			/summing out Toothache and Catch/
		);
		expect(describeMarginalStep(ct.joint!, ct.texts, { variables: [], entries: [] }, 0)).toBe('');
	});
});

describe('describeStage (slide 22)', () => {
	it('selects, sums and renormalizes', () => {
		const { dist } = conditionalView(ct.joint!, ['Toothache'], { Cavity: 'false' });
		const say = (s: 'select' | 'sum-out' | 'total' | 'renormalize') =>
			describeStage(ct.joint!, ct.texts, dist, s);
		expect(say('select')).toBe('Select the 2 entries with Cavity = false: 0.8 and 0.1.');
		expect(say('total')).toBe('They sum to P(Cavity = false) = 0.9 (by marginalization).');
		expect(say('renormalize')).toBe(
			'Renormalize: divide each by 0.9, so P(Toothache | Cavity = false) is 0.889, 0.111.'
		);
	});

	it('sums out hidden variables and handles impossible or missing evidence', () => {
		const { dist } = conditionalView(dentist.joint!, ['Cavity'], { Toothache: 'true' });
		expect(describeStage(dentist.joint!, dentist.texts, dist, 'sum-out')).toBe(
			'Sum out Catch: P(Cavity = false, Toothache = true) = 0.064 + 0.016 = 0.08; P(Cavity = true, Toothache = true) = 0.012 + 0.108 = 0.12.'
		);
		const none = conditionalView(ct.joint!, ['Cavity'], {}).dist;
		expect(describeStage(ct.joint!, ct.texts, none, 'select')).toBe(
			'No evidence: every one of the 4 entries is selected.'
		);
		expect(describeStage(ct.joint!, ct.texts, none, 'total')).toBe('They sum to P(True) = 1.');
		const zero = parseJointText('A B\nx p 0.5\nx q 0.5\ny p 0\ny q 0');
		const z = conditionalView(zero.joint!, ['B'], { A: 'y' }).dist;
		expect(describeStage(zero.joint!, zero.texts, z, 'total')).toMatch(/not defined/);
		expect(describeStage(zero.joint!, zero.texts, z, 'renormalize')).toMatch(/probability 0/);
		expect(describeStage(zero.joint!, zero.texts, z, 'select')).toBe(
			'Select the 2 entries with A = y: 0 and 0.'
		);
	});
});
