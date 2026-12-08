import { describe, expect, it } from 'vitest';
import {
	FOUR_BY_THREE,
	FOUR_BY_THREE_SETTINGS,
	backup,
	corridorMdp,
	SLIDE_CORRIDOR,
	gridMdp,
	initialValues,
	parseGridWorld
} from '$lib/theory/rl';
import {
	backupArithmetic,
	describeStep,
	exitsText,
	formatChange,
	nameList,
	outcomesText,
	shortValue,
	valueOf
} from './describe';
import { SHORTCUT_POLICY } from './state';
import { buildRun, viewAt } from './view';

const vi = buildRun(FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, 'vi', SHORTCUT_POLICY);
const pi = buildRun(FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, 'pi', SHORTCUT_POLICY);
const m = vi.mdp;
const s = (name: string) => m.states.indexOf(name);

describe('backup arithmetic in the slides’ form', () => {
	it('slide 22: Right at (3,3)', () => {
		const b = backup(m, viewAt(vi, 37).values, s('(3,3)'));
		expect(backupArithmetic(m, b.actions[3])).toBe(
			'0.8(−0.04 + 1) + 0.1(−0.04 + 0.918) + 0.1(−0.04 + 0.660) = 0.918'
		);
		expect(outcomesText(m, b.actions[3])).toBe('0.8 → +1, 0.1 → stay (0.918), 0.1 → (3,2) (0.660)');
		expect(outcomesText(m, b.actions[0])).toBe('0.8 → stay (0.918), 0.1 → (2,3) (0.868), 0.1 → +1');
	});

	it('slide 18 notes: sweeps 1 and 2', () => {
		const b1 = backup(m, initialValues(m), s('(3,3)'));
		expect(backupArithmetic(m, b1.actions[3])).toBe(
			'0.8(−0.04 + 1) + 0.1(−0.04 + 0) + 0.1(−0.04 + 0) = 0.76'
		);
		const b2 = backup(m, viewAt(vi, 1).values, s('(2,3)'));
		expect(backupArithmetic(m, b2.actions[3])).toBe(
			'0.8(−0.04 + 0.76) + 0.1(−0.04 − 0.04) + 0.1(−0.04 − 0.04) = 0.56'
		);
		const b3 = backup(m, viewAt(vi, 1).values, s('(3,2)'));
		expect(backupArithmetic(m, b3.actions[0])).toBe(
			'0.8(−0.04 + 0.76) + 0.1(−0.04 − 0.04) + 0.1(−0.04 − 1) = 0.464'
		);
	});

	it('multiplies by γ when γ < 1 and drops a probability of 1', () => {
		const c = corridorMdp(SLIDE_CORRIDOR);
		const b = backup(c, initialValues(c), 2);
		expect(backupArithmetic(c, b.actions[1])).toBe('0 + 0.9 × 10 = 9');
		const g = gridMdp(FOUR_BY_THREE, { ...FOUR_BY_THREE_SETTINGS, gamma: 0.5 });
		const v = initialValues(g).map((x, i) => (i === s('(2,3)') ? -0.04 : x));
		expect(backupArithmetic(g, backup(g, v, s('(1,3)')).actions[3])).toBe(
			'0.8(−0.04 + 0.5 × (−0.04)) + 0.1(−0.04 + 0.5 × 0) + 0.1(−0.04 + 0.5 × 0) = −0.056'
		);
	});
});

describe('words', () => {
	it('format values, lists and changes', () => {
		expect(shortValue(0.76)).toBe('0.76');
		expect(shortValue(0.660274)).toBe('0.660');
		expect(shortValue(-Infinity)).toBe('−∞');
		expect(exitsText(m)).toBe('+1 and −1');
		expect(exitsText(gridMdp(parseGridWorld('S').world!, FOUR_BY_THREE_SETTINGS))).toBe('');
		expect(exitsText(gridMdp(parseGridWorld('S 1 2 -3').world!, FOUR_BY_THREE_SETTINGS))).toBe(
			'+1, +2 and −3'
		);
		expect(nameList(['a'])).toBe('a');
		expect(nameList(['a', 'b', 'c'])).toBe('a, b and c');
		expect(nameList(['a', 'b', 'c'], 2)).toBe('a, b and 1 more');
		expect(formatChange(0)).toBe('0');
		expect(formatChange(0.6)).toBe('0.600');
		expect(formatChange(9.4e-10)).toBe('9.4 × 10⁻¹⁰');
		expect(valueOf('(3,3)')).toBe('V(3,3)');
		expect(valueOf('A', 'Vπ')).toBe('Vπ(A)');
	});
});

describe('step sentences', () => {
	it('value iteration', () => {
		expect(describeStep(vi, 0)).toBe(
			'Start: every square is worth 0 and the exits keep +1 and −1. Each sweep computes V′(s) = maxₐ Σ P(s′|s,a)[R + γV(s′)] for every square from the previous values.'
		);
		expect(describeStep(vi, 1)).toBe(
			'Sweep 1: every square is backed up from the values after sweep 0. Largest change: 0.760 at (3,3). The greedy policy changes at (2,3) and (3,2).'
		);
		expect(describeStep(vi, 12)).toMatch(
			/^Sweep 12: .* The greedy policy changes at \(3,1\)\. From here on it no longer changes\.$/
		);
		expect(describeStep(vi, 37)).toBe(
			'Sweep 37: no value changes by more than 10⁻⁹ (largest change 9.4 × 10⁻¹⁰), so stop. The values are V*, and π(s) is the action that achieved the max in each square; the greedy policy has not changed since sweep 12.'
		);
	});

	it('policy iteration', () => {
		expect(describeStep(pi, 0)).toBe(
			'Round 1, evaluate: compute Vπ of the starting policy (no max, so one linear equation per square). Start (1,1) is worth 0.508.'
		);
		expect(describeStep(pi, 1)).toBe(
			'Round 1, improve: switch each square to its best action under Vπ: (1,1) Right → Up (0.673 > 0.508).'
		);
		expect(describeStep(pi, 2)).toBe(
			'Round 2, evaluate: Vπ of the improved policy. Start (1,1) is now worth 0.691.'
		);
		expect(describeStep(pi, 7)).toBe(
			'Round 4, improve: no square has a better action, so the policy stops changing: it is optimal, and Vπ = V*.'
		);
	});

	it('runs that stop early', () => {
		const stuck = buildRun(FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, 'pi', 'LLL.LL.LLLL');
		expect(describeStep(stuck, 1)).toMatch(/no single switch makes the infinite values finite/);
		const grow = buildRun(FOUR_BY_THREE, { ...FOUR_BY_THREE_SETTINGS, stepReward: 0.1 }, 'vi', '');
		expect(describeStep(grow, grow.steps - 1)).toMatch(
			/The run stops here \(the limit for this run\)\.$/
		);
	});
});
