import { describe, expect, it } from 'vitest';
import { BURGLARY_NET, constructNetwork, enumerate, parseNetwork } from '$lib/theory/probability';
import { describeConstructionStep, describeInferenceStep } from './describe';

const net = parseNetwork(BURGLARY_NET).net!;
const B = 'Burglary';
const E = 'Earthquake';
const A = 'Alarm';
const J = 'JohnCalls';
const M = 'MaryCalls';

describe('describeInferenceStep', () => {
	const e = enumerate(net, B, { [J]: true, [M]: true }).result!;
	it('narrates terms, sums and normalization for P(B | j, m)', () => {
		expect(describeInferenceStep(net, e, 0)).toBe(
			'Term 1 of 4 for b: P(b, e, a, j, m) = P(b) P(e) P(a | b, e) P(j | a) P(m | a) = .001 × .002 × .95 × .90 × .70 = 1.2 × 10⁻⁶.'
		);
		expect(describeInferenceStep(net, e, 4)).toBe('Sum the 4 terms: P(b, j, m) = 0.000592.');
		expect(describeInferenceStep(net, e, 9)).toBe('Sum the 4 terms: P(¬b, j, m) = 0.00149.');
		expect(describeInferenceStep(net, e, 10)).toBe(
			'Normalize: P(j, m) = 0.000592 + 0.00149 = 0.00208, so P(b | j, m) = 0.284 and P(¬b | j, m) = 0.716.'
		);
		expect(describeInferenceStep(net, e, 99)).toBe(describeInferenceStep(net, e, 10));
	});

	it('handles no evidence and impossible evidence', () => {
		const none = enumerate(net, A, {}).result!;
		expect(describeInferenceStep(net, none, none.terms.length / 2)).toMatch(
			/^Sum the 16 terms: P\(a\) = /
		);
		expect(describeInferenceStep(net, none, none.terms.length + 2)).toMatch(
			/^Normalize: the total = .*so P\(a\) = 0\.00252/
		);
		const never = parseNetwork('A: 0\nB | A: 1 0').net!;
		const z = enumerate(never, 'A', { B: true }).result!;
		expect(describeInferenceStep(never, z, 4)).toBe(
			'Normalize: P(b) = 0, so the posterior is not defined.'
		);
	});
});

describe('describeConstructionStep (slides 24–33)', () => {
	const c = constructNetwork(net, [M, J, A, B, E]);
	it('adds each node, then selects its parents', () => {
		expect(describeConstructionStep(net, c, 0)).toBe(
			'Add MaryCalls (step 1 of 5). It is first in the ordering, so it has no parents.'
		);
		expect(describeConstructionStep(net, c, 1)).toBe(
			'MaryCalls has no parents: P(M) needs 1 number; 1 so far.'
		);
		expect(describeConstructionStep(net, c, 4)).toBe(
			'Add Alarm (step 3 of 5). Its parents are chosen from MaryCalls and JohnCalls.'
		);
		expect(describeConstructionStep(net, c, 5)).toBe(
			'Parents of Alarm: MaryCalls and JohnCalls. No earlier variable can be left out. 4 numbers; 7 so far.'
		);
		expect(describeConstructionStep(net, c, 7)).toBe(
			'Parents of Burglary: Alarm. Given Alarm, Burglary is independent of MaryCalls and JohnCalls, so P(B | A) = P(B | M, J, A). 2 numbers; 9 so far.'
		);
		expect(describeConstructionStep(net, c, 9)).toMatch(
			/Parents of Earthquake: Alarm and Burglary\..* 4 numbers; 13 so far\.$/
		);
	});

	it('says when a node gets no parents', () => {
		const d = constructNetwork(net, [B, E, A, J, M]);
		expect(describeConstructionStep(net, d, 3)).toBe(
			'Earthquake gets no parents. Given nothing, Earthquake is independent of Burglary, so P(E) = P(E | B). 1 number; 2 so far.'
		);
	});
});
