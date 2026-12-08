import { describe, expect, it } from 'vitest';
import { corridorMdp, SLIDE_CORRIDOR } from './corridor';
import { FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, gridMdp, parseGridWorld } from './gridworld';
import { policyDifferences } from './mdp';
import { formatPolicy } from './policy';
import {
	DIVERGING_SWEEPS,
	convergenceWarnings,
	finalPolicy,
	finalValues,
	valueIteration
} from './value-iteration';

const world = gridMdp(FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS);
const run = valueIteration(world);
/** Values in the map's order (1,3) (2,3) (3,3) (1,2) (3,2) (1,1) (2,1) (3,1) (4,1), 3 d.p. */
const ORDER = ['(1,3)', '(2,3)', '(3,3)', '(1,2)', '(3,2)', '(1,1)', '(2,1)', '(3,1)', '(4,1)'];
const row = (k: number) =>
	ORDER.map((name) => Number(run.sweeps[k].values[world.states.indexOf(name)].toFixed(3)));

describe('value iteration on the 4×3 world (slides 19–22)', () => {
	it('reproduces slide 21: after 1, 2, 3, 5 and 20 sweeps', () => {
		expect(row(1)).toEqual([-0.04, -0.04, 0.76, -0.04, -0.04, -0.04, -0.04, -0.04, -0.04]);
		expect(row(2)).toEqual([-0.08, 0.56, 0.832, -0.08, 0.464, -0.08, -0.08, -0.08, -0.08]);
		expect(row(3)).toEqual([0.392, 0.738, 0.89, -0.12, 0.572, -0.12, -0.12, 0.315, -0.12]);
		expect(row(5)).toEqual([0.698, 0.849, 0.914, 0.472, 0.648, 0.162, 0.313, 0.492, 0.185]);
		expect(row(20)).toEqual([0.812, 0.868, 0.918, 0.762, 0.66, 0.705, 0.655, 0.611, 0.388]);
	});

	it('matches the full sweep table of the deck map', () => {
		expect(row(4)).toEqual([0.577, 0.819, 0.906, 0.25, 0.629, -0.16, 0.188, 0.394, 0.1]);
		expect(row(12)).toEqual([0.811, 0.868, 0.918, 0.76, 0.66, 0.697, 0.635, 0.586, 0.361]);
		expect(row(17)).toEqual([0.812, 0.868, 0.918, 0.762, 0.66, 0.705, 0.655, 0.61, 0.385]);
	});

	it('keeps the exits fixed', () => {
		for (const s of run.sweeps) {
			expect(s.values[world.states.indexOf('(4,3)')]).toBe(1);
			expect(s.values[world.states.indexOf('(4,2)')]).toBe(-1);
		}
	});

	it('converges to 1e-9 after 37 sweeps (slide 21 notes)', () => {
		expect(run.converged).toBe(true);
		expect(run.sweeps.length - 1).toBe(37);
		expect(run.sweeps[37].change).toBeLessThan(1e-9);
		expect(run.sweeps[36].change).toBeGreaterThanOrEqual(1e-9);
		expect(run.sweeps[0].change).toBe(0);
		expect(run.sweeps[1].change).toBeCloseTo(0.76, 10);
		expect(world.states[run.sweeps[1].changedMost!]).toBe('(3,3)');
		expect(run.diagnostics).toEqual([]);
	});

	it('finds V* (slide 13) and π* (slide 8)', () => {
		const v = finalValues(run);
		expect(v[world.states.indexOf('(1,1)')]).toBeCloseTo(0.705308, 6);
		expect(v[world.states.indexOf('(4,1)')]).toBeCloseTo(0.387925, 6);
		expect(formatPolicy(world, finalPolicy(run))).toBe('RRR.UU.ULLL');
	});

	it('settles the policy after 12 sweeps, still wrong at (3,1) after 11 (slide 21)', () => {
		expect(run.policyStableFrom).toBe(12);
		expect(
			policyDifferences(run.sweeps[11].policy, finalPolicy(run)).map((s) => world.states[s])
		).toEqual(['(3,1)']);
	});
});

describe('rewards shape behavior (slide 11)', () => {
	const policy = (stepReward: number, gamma: number) => {
		const m = gridMdp(FOUR_BY_THREE, { stepReward, gamma, forward: 0.8 });
		return formatPolicy(m, finalPolicy(valueIteration(m)));
	};

	it('−2: hurry, even into −1 from (3,2)', () => {
		expect(policy(-2, 1)).toBe('RRR.UR.RRRU');
	});

	it('−0.04: take the safe route', () => {
		expect(policy(-0.04, 1)).toBe('RRR.UU.ULLL');
	});

	it('−0.01: never risk −1 (Left into the wall at (3,2), Down at (4,1))', () => {
		expect(policy(-0.01, 1)).toBe('RRR.UL.ULLD');
	});

	it('+0.1 with γ = 0.99: avoid both exits; ties show Up', () => {
		const m = gridMdp(FOUR_BY_THREE, { stepReward: 0.1, gamma: 0.99, forward: 0.8 });
		const r = valueIteration(m);
		expect(formatPolicy(m, finalPolicy(r))).toBe('UUL.UL.UUUD');
		expect(finalValues(r)[0]).toBeCloseTo(10, 6);
	});
});

describe('values that cannot settle', () => {
	it('stops early for a positive step reward with γ = 1', () => {
		const m = gridMdp(FOUR_BY_THREE, { stepReward: 0.1, gamma: 1, forward: 0.8 });
		const r = valueIteration(m);
		expect(r.converged).toBe(false);
		expect(r.sweeps.length - 1).toBe(DIVERGING_SWEEPS);
		expect(r.diagnostics[0].message).toMatch(/grow without bound/);
	});

	it('warns about squares that cannot reach an exit', () => {
		const { world: w } = parseGridWorld('S # .\n# # +1');
		const m = gridMdp(w!, FOUR_BY_THREE_SETTINGS);
		const { diagnostics, diverges } = convergenceWarnings(m);
		expect(diverges).toBe(true);
		expect(diagnostics[0].message).toBe(
			'(1,2) cannot reach an exit: with γ = 1 and a step cost, its value falls without bound.'
		);
		expect(convergenceWarnings(world)).toEqual({ diagnostics: [], diverges: false });
	});

	it('reports a run that hits the sweep limit', () => {
		const r = valueIteration(world, { maxSweeps: 5 });
		expect(r.sweeps.length).toBe(6);
		expect(r.diagnostics[0]).toMatchObject({ severity: 'info' });
		expect(r.diagnostics[0].message).toMatch(/Stopped after 5 sweeps/);
	});

	it('starts from given values', () => {
		const r = valueIteration(world, { initial: finalValues(run) });
		expect(r.sweeps.length).toBe(2);
	});
});

describe('the corridor (slide 20)', () => {
	it('reproduces the sweep table, done at sweep 4', () => {
		const r = valueIteration(corridorMdp(SLIDE_CORRIDOR));
		expect(r.sweeps.map((s) => s.values.slice(0, 3).map((v) => Number(v.toFixed(4))))).toEqual([
			[0, 0, 0],
			[0, 0, 9],
			[0, 8.1, 9],
			[7.29, 8.1, 9],
			[7.29, 8.1, 9]
		]);
		expect(r.sweeps[4].change).toBe(0);
	});

	it('gives 1.25, 2.5, 5 with γ = 0.5', () => {
		const v = finalValues(valueIteration(corridorMdp({ ...SLIDE_CORRIDOR, gamma: 0.5 })));
		expect(v.slice(0, 3)).toEqual([1.25, 2.5, 5]);
	});
});
