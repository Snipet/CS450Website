import { describe, expect, it } from 'vitest';
import { BURGLARY_NET, CHAIN_NET } from './builtins';
import { MAX_HIDDEN, enumerate, jointProbability, posteriorTrue } from './network-inference';
import { parseNetwork } from './network';

const burglary = parseNetwork(BURGLARY_NET).net!;

describe('jointProbability (slide 20)', () => {
	it('P(j, m, a, ¬b, ¬e) = P(¬b) P(¬e) P(a | ¬b, ¬e) P(j | a) P(m | a)', () => {
		const r = jointProbability(burglary, {
			JohnCalls: true,
			MaryCalls: true,
			Alarm: true,
			Burglary: false,
			Earthquake: false
		});
		expect(r.factors.map((f) => [f.node, f.value, f.parentValues, f.p])).toEqual([
			['Burglary', false, [], 0.999],
			['Earthquake', false, [], 0.998],
			['Alarm', true, [false, false], 0.001],
			['JohnCalls', true, [true], 0.9],
			['MaryCalls', true, [true], 0.7]
		]);
		// Computed (not on the slide): 0.00062811126.
		expect(r.product).toBeCloseTo(0.00062811126, 15);
	});
});

describe('inference by enumeration (slides 1, 6)', () => {
	it('P(B | j, m) ≈ 0.284', () => {
		const { result } = enumerate(burglary, 'Burglary', { JohnCalls: true, MaryCalls: true });
		expect(result!.hidden).toEqual(['Earthquake', 'Alarm']);
		expect(result!.terms).toHaveLength(8);
		expect(result!.terms.slice(0, 4).map((t) => t.hiddenValues)).toEqual([
			[true, true],
			[true, false],
			[false, true],
			[false, false]
		]);
		expect(result!.evidenceProbability).toBeCloseTo(0.002084100239, 12);
		expect(result!.posterior[0]).toBeCloseTo(0.284172, 6);
		expect(result!.posterior[0] + result!.posterior[1]).toBeCloseTo(1, 12);
		expect(posteriorTrue(burglary, 'Earthquake', { JohnCalls: true, MaryCalls: true })).toBeCloseTo(
			0.176067,
			6
		);
	});

	it("answers slide 6's three questions (computed, not on the slides)", () => {
		const q1 = enumerate(burglary, 'Burglary', { MaryCalls: true, JohnCalls: false }).result!;
		expect(q1.posterior[0]).toBeCloseTo(66371210 / 9652244741, 12);
		expect(q1.sums[0]).toBeCloseTo(6.637121e-5, 15);
		expect(q1.evidenceProbability).toBeCloseTo(0.009652244741, 15);
		expect(posteriorTrue(burglary, 'JohnCalls', { Burglary: true, Earthquake: false })).toBeCloseTo(
			0.849,
			12
		);
		expect(posteriorTrue(burglary, 'Burglary', { Alarm: true })).toBeCloseTo(156670 / 419407, 12);
	});

	it('shows the slide 9–12 relationships with numbers', () => {
		const p = (q: string, e: Record<string, boolean>) => posteriorTrue(burglary, q, e);
		expect(p('JohnCalls', { Alarm: true, Burglary: true })).toBeCloseTo(0.9, 12);
		expect(p('JohnCalls', { Alarm: true })).toBeCloseTo(0.9, 12);
		expect(p('MaryCalls', { Alarm: true, JohnCalls: true })).toBeCloseTo(0.7, 12);
		expect(p('Burglary', { Alarm: true, Earthquake: true })).toBeCloseTo(0.003268, 6);
		expect(p('Alarm', { Burglary: true })).toBeCloseTo(0.94002, 12);
		expect(p('Alarm', { Burglary: true, JohnCalls: true })).toBeCloseTo(0.996468, 6);
		expect(p('MaryCalls', { JohnCalls: true })).toBeCloseTo(0.039972, 6);
		expect(p('MaryCalls', {})).toBeCloseTo(0.01173634498, 12);
		expect(p('JohnCalls', {})).toBeCloseTo(0.0521389757, 12);
		expect(p('Alarm', {})).toBeCloseTo(0.002516442, 12);
	});

	it('reports problems as diagnostics', () => {
		const chain = parseNetwork(CHAIN_NET).net!;
		expect(enumerate(chain, 'X', {}).diagnostics[0].message).toMatch(/CPT for every node/);
		expect(enumerate(burglary, 'Nope', {}).diagnostics[0].message).toMatch(/not a node/);
		expect(enumerate(burglary, 'Alarm', { Alarm: true }).diagnostics[0].message).toMatch(
			/observed/
		);
		const big = parseNetwork(
			Array.from({ length: MAX_HIDDEN + 2 }, (_, i) => `N${i}: .5`).join('\n')
		).net!;
		expect(enumerate(big, 'N0', {}).diagnostics[0].message).toMatch(/hidden variables/);
		expect(enumerate(big, 'N0', { N1: true }).result).not.toBeNull();
		const never = parseNetwork('A: 0\nB | A: 1 0').net!;
		const r = enumerate(never, 'A', { B: true }).result!;
		expect(r.evidenceProbability).toBe(0);
		expect(r.posterior.every((x) => Number.isNaN(x))).toBe(true);
		expect(posteriorTrue(burglary, 'Nope', {})).toBeNaN();
		// Evidence on unknown names is ignored.
		expect(enumerate(burglary, 'Alarm', { Nope: true }).result!.hidden).toHaveLength(4);
	});
});
