import { describe, expect, it } from 'vitest';
import { FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, gridMdp, parseGridWorld } from './gridworld';
import {
	actionValues,
	evaluatePolicy,
	formatPolicy,
	improvePolicy,
	parsePolicy,
	policyIteration,
	properStates,
	reachesExit,
	solveLinear
} from './policy';
import { finalValues, valueIteration } from './value-iteration';

const world = gridMdp(FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS);
const named = (values: readonly number[], names: string[]) =>
	names.map((n) => Number(values[world.states.indexOf(n)].toFixed(3)));
const BOTTOM = ['(1,1)', '(2,1)', '(3,1)', '(4,1)'];
const TOP = ['(1,3)', '(2,3)', '(3,3)', '(1,2)', '(3,2)'];
/** Slide 14's "shortcut": along the bottom, up past −1. */
const SHORTCUT = 'RRR.UU.RRUL';

describe('solveLinear', () => {
	it('solves a small system and rejects a singular one', () => {
		expect(
			solveLinear(
				[
					[2, 1],
					[1, 3]
				],
				[3, 5]
			)!.map((x) => Number(x.toFixed(10)))
		).toEqual([0.8, 1.4]);
		expect(
			solveLinear(
				[
					[1, 2],
					[2, 4]
				],
				[1, 2]
			)
		).toBeNull();
	});
});

describe('policy evaluation', () => {
	it('values the shortcut policy as slide 14 does', () => {
		const v = evaluatePolicy(world, parsePolicy(world, SHORTCUT)!);
		expect(named(v, BOTTOM)).toEqual([0.508, 0.527, 0.577, 0.357]);
		expect(named(v, TOP)).toEqual([0.812, 0.868, 0.918, 0.762, 0.66]);
	});

	it('values the slide 13 notes’ “Up everywhere, Right along the top row” policy', () => {
		const v = evaluatePolicy(world, parsePolicy(world, 'RRR.UU.UUUU')!);
		expect(BOTTOM.map((n) => Number(v[world.states.indexOf(n)].toFixed(5)))).toEqual([
			0.67176, 0.35341, 0.43506, -0.88499
		]);
	});

	it('gives V* for the optimal policy and Vπ ≤ V* elsewhere', () => {
		const star = finalValues(valueIteration(world));
		const opt = evaluatePolicy(world, parsePolicy(world, 'RRR.UU.ULLL')!);
		opt.forEach((x, s) => expect(x).toBeCloseTo(star[s], 8));
		const short = evaluatePolicy(world, parsePolicy(world, SHORTCUT)!);
		short.forEach((x, s) => expect(x).toBeLessThanOrEqual(star[s] + 1e-9));
	});

	it('gives −∞ where a policy may never exit and every move costs', () => {
		// Without slipping, Left at (1,1) bumps the edge forever, and (2,1) walks into it.
		const sure = gridMdp(FOUR_BY_THREE, { ...FOUR_BY_THREE_SETTINGS, forward: 1 });
		const pi = parsePolicy(sure, 'RRR.UU.LLLL')!;
		expect(properStates(sure, pi)[sure.states.indexOf('(1,1)')]).toBe(false);
		expect(properStates(sure, pi)[sure.states.indexOf('(1,3)')]).toBe(true);
		const v = evaluatePolicy(sure, pi);
		expect(v[sure.states.indexOf('(1,1)')]).toBe(-Infinity);
		expect(v[sure.states.indexOf('(2,1)')]).toBe(-Infinity);
		expect(v[sure.states.indexOf('(1,3)')]).toBeCloseTo(0.88, 10);
		// With slips, (1,1) can reach an exit, but may also never leave the left column.
		const slip = parsePolicy(world, 'LLL.LL.LLLL')!;
		expect(properStates(world, slip)[world.states.indexOf('(3,3)')]).toBe(false);
		expect(evaluatePolicy(world, slip)[world.states.indexOf('(3,3)')]).toBe(-Infinity);
	});

	it('gives +∞ for a positive step reward and 0 for none when looping', () => {
		const pi = parsePolicy(world, 'LLL.LL.LLLL')!;
		const plus = gridMdp(FOUR_BY_THREE, { stepReward: 0.1, gamma: 1, forward: 1 });
		expect(evaluatePolicy(plus, pi)[world.states.indexOf('(1,1)')]).toBe(Infinity);
		const zero = gridMdp(FOUR_BY_THREE, { stepReward: 0, gamma: 1, forward: 1 });
		const v = evaluatePolicy(zero, parsePolicy(zero, 'RRR.LL.LLLL')!);
		expect(v[world.states.indexOf('(1,1)')]).toBe(0);
		expect(v[world.states.indexOf('(3,3)')]).toBe(1);
	});

	it('finds where a policy can reach an exit', () => {
		const sure = gridMdp(FOUR_BY_THREE, { ...FOUR_BY_THREE_SETTINGS, forward: 1 });
		const reach = reachesExit(sure, parsePolicy(sure, 'RRR.UU.LLLL')!);
		expect(reach[sure.states.indexOf('(1,1)')]).toBe(false);
		expect(reach[sure.states.indexOf('(3,1)')]).toBe(false);
		expect(reach[sure.states.indexOf('(3,3)')]).toBe(true);
		expect(reachesExit(world, parsePolicy(world, 'RRR.UU.LLLL')!).every(Boolean)).toBe(true);
	});

	it('discounts with γ < 1', () => {
		const m = gridMdp(FOUR_BY_THREE, { stepReward: 0.1, gamma: 0.99, forward: 0.8 });
		const v = evaluatePolicy(m, parsePolicy(m, 'UUL.UL.UUUD')!);
		expect(v[0]).toBeCloseTo(10, 8);
	});
});

describe('policy iteration (slides 14, 24)', () => {
	const result = policyIteration(world, parsePolicy(world, SHORTCUT)!);

	it('flips Start first (0.673 vs 0.508), then (2,1), then (3,1)', () => {
		expect(result.converged).toBe(true);
		expect(result.rounds.length).toBe(4);
		const changes = result.rounds.map((r) =>
			r.changes.map((c) => [
				world.states[c.state],
				world.actions[c.from],
				world.actions[c.to],
				Number(c.fromValue.toFixed(4)),
				Number(c.toValue.toFixed(4))
			])
		);
		expect(changes).toEqual([
			[['(1,1)', 'Right', 'Up', 0.5082, 0.6727]],
			[['(2,1)', 'Right', 'Left', 0.5266, 0.6181]],
			[['(3,1)', 'Up', 'Left', 0.5907, 0.6093]],
			[]
		]);
		expect(named(result.rounds[1].values, BOTTOM)).toEqual([0.691, 0.527, 0.577, 0.357]);
		expect(named(result.rounds[2].values, BOTTOM)).toEqual([0.705, 0.655, 0.591, 0.37]);
		expect(formatPolicy(world, result.rounds[3].policy)).toBe('RRR.UU.ULLL');
		expect(result.rounds[3].next).toEqual(result.rounds[3].policy);
	});

	it('stops at the round limit', () => {
		const r = policyIteration(world, parsePolicy(world, SHORTCUT)!, { maxRounds: 2 });
		expect(r.converged).toBe(false);
		expect(r.diagnostics[0].message).toMatch(/Stopped after 2 rounds/);
	});

	it('improves from Q values', () => {
		const pi = parsePolicy(world, SHORTCUT)!;
		const q = actionValues(world, evaluatePolicy(world, pi));
		expect(q[world.states.indexOf('(4,3)')]).toEqual([]);
		const { changes, next } = improvePolicy(world, pi, q);
		expect(changes.length).toBe(1);
		expect(formatPolicy(world, next)).toBe('RRR.UU.URUL');
	});

	it('repairs a policy that never exits when one switch makes a value finite', () => {
		const sure = gridMdp(FOUR_BY_THREE, { ...FOUR_BY_THREE_SETTINGS, forward: 1 });
		const r = policyIteration(sure, parsePolicy(sure, 'RRR.UU.LLLL')!);
		expect(r.converged).toBe(true);
		expect(r.rounds.at(-1)!.values.every(Number.isFinite)).toBe(true);
	});

	it('stops with a warning when every action keeps a value infinite', () => {
		const r = policyIteration(world, parsePolicy(world, 'LLL.LL.LLLL')!);
		expect(r.converged).toBe(false);
		expect(r.rounds.length).toBe(1);
		expect(r.diagnostics[0].message).toMatch(
			/^From \(1,3\), .* may never reach an exit, so their values are −∞/
		);
	});
});

describe('policy text', () => {
	it('round-trips and rejects bad text', () => {
		const pi = parsePolicy(world, 'rrr.uu.rrul')!;
		expect(formatPolicy(world, pi)).toBe(SHORTCUT);
		expect(parsePolicy(world, 'RRR')).toBeNull();
		expect(parsePolicy(world, 'RRX.UU.RRUL')).toBeNull();
	});

	it('ignores the letter at an exit', () => {
		const { world: w } = parseGridWorld('S +1');
		const m = gridMdp(w!, FOUR_BY_THREE_SETTINGS);
		expect(parsePolicy(m, 'RX')).toEqual([3, null]);
	});
});
