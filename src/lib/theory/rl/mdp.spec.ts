import { describe, expect, it } from 'vitest';
import { FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, gridMdp } from './gridworld';
import {
	TIE_TOLERANCE,
	actionValue,
	argmaxAll,
	backup,
	bellmanUpdate,
	canReachExit,
	greedyActions,
	greedyPolicy,
	initialValues,
	isExit,
	maxChange,
	nextStates,
	ordinaryStates,
	policyDifferences,
	samePolicy
} from './mdp';

const world = gridMdp(FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS);
const at = (name: string) => world.states.indexOf(name);
/** V* of the 4×3 world (Reinforcement Learning slide 13), rounded as on the slide. */
const V_STAR: Record<string, number> = {
	'(1,3)': 0.812,
	'(2,3)': 0.868,
	'(3,3)': 0.918,
	'(4,3)': 1,
	'(1,2)': 0.762,
	'(3,2)': 0.66,
	'(4,2)': -1,
	'(1,1)': 0.705,
	'(2,1)': 0.655,
	'(3,1)': 0.611,
	'(4,1)': 0.388
};
const vStar = world.states.map((name) => V_STAR[name]);

describe('states and exits', () => {
	it('has 11 states, 9 of them ordinary (slide 9)', () => {
		expect(world.states.length).toBe(11);
		expect(ordinaryStates(world).length).toBe(9);
		expect(isExit(world, at('(4,3)'))).toBe(true);
		expect(isExit(world, at('(1,1)'))).toBe(false);
	});

	it('starts with 0 everywhere and the exits at +1 and −1', () => {
		const v = initialValues(world);
		expect(v[at('(4,3)')]).toBe(1);
		expect(v[at('(4,2)')]).toBe(-1);
		expect(v.filter((x) => x === 0).length).toBe(9);
	});
});

describe('Bellman backup', () => {
	it('reproduces slide 22 at (3,3): Right 0.918, Up 0.881, Left 0.812, Down 0.675', () => {
		const b = backup(world, vStar, at('(3,3)'));
		const byName = Object.fromEntries(b.actions.map((x) => [world.actions[x.action], x.value]));
		expect(byName.Right).toBeCloseTo(0.918, 3);
		expect(byName.Up).toBeCloseTo(0.881, 3);
		expect(byName.Left).toBeCloseTo(0.812, 3);
		expect(byName.Down).toBeCloseTo(0.675, 3);
		expect(b.best).toEqual([3]);
		expect(b.value).toBeCloseTo(0.918, 3);
	});

	it('lists each outcome as the slide does: 0.8 → +1, 0.1 → stay, 0.1 → (3,2)', () => {
		const right = backup(world, vStar, at('(3,3)')).actions[3];
		expect(
			right.terms.map((t) => [t.outcome.probability, world.states[t.outcome.to], t.outcome.stay])
		).toEqual([
			[0.8, '(4,3)', false],
			[0.1, '(3,3)', true],
			[0.1, '(3,2)', false]
		]);
		expect(right.terms.map((t) => t.value)).toEqual([
			0.8 * (-0.04 + 1),
			0.1 * (-0.04 + 0.918),
			0.1 * (-0.04 + 0.66)
		]);
	});

	it('gives the slide 18 notes’ sweep 1 and 2 numbers', () => {
		const v1 = bellmanUpdate(world, initialValues(world));
		expect(v1[at('(3,3)')]).toBeCloseTo(0.76, 10);
		expect(v1[at('(1,1)')]).toBeCloseTo(-0.04, 10);
		const v2 = bellmanUpdate(world, v1);
		expect(v2[at('(2,3)')]).toBeCloseTo(0.56, 10);
		expect(v2[at('(3,2)')]).toBeCloseTo(0.464, 10);
		expect(v2[at('(4,3)')]).toBe(1);
	});

	it('returns the exit value for an exit', () => {
		expect(backup(world, vStar, at('(4,2)'))).toEqual({
			state: at('(4,2)'),
			actions: [],
			best: [],
			value: -1
		});
	});

	it('computes single action values', () => {
		// Slide 13 notes: at (3,1) Left is best, Up 0.592 (0.593 exact), Down 0.554, Right 0.398.
		const s = at('(3,1)');
		expect(actionValue(world, vStar, s, 2)).toBeCloseTo(0.611, 3);
		expect(actionValue(world, vStar, s, 0)).toBeCloseTo(0.5925, 3);
		expect(actionValue(world, vStar, s, 3)).toBeCloseTo(0.3975, 4);
	});
});

describe('greedy policies', () => {
	it('reads the optimal policy off V* (slide 8)', () => {
		const pi = greedyPolicy(world, vStar);
		const arrows = world.states.map((_, s) => (pi[s] === null ? '.' : world.actions[pi[s]!][0]));
		expect(arrows.join('')).toBe('RRR.UU.ULLL');
		expect(greedyActions(world, vStar, at('(4,3)'))).toEqual([]);
	});

	it('breaks ties to the first action in order', () => {
		expect(argmaxAll([1, 3, 3 - TIE_TOLERANCE / 2, 2])).toEqual([1, 2]);
		expect(argmaxAll([-Infinity, -Infinity])).toEqual([0, 1]);
		expect(greedyActions(world, initialValues(world), at('(1,1)'))).toEqual([0, 1, 2, 3]);
	});

	it('compares policies', () => {
		const a = [0, 1, null];
		expect(samePolicy(a, [0, 1, null])).toBe(true);
		expect(samePolicy(a, [0, 2, null])).toBe(false);
		expect(policyDifferences(a, [1, 1, null])).toEqual([0]);
	});
});

describe('helpers', () => {
	it('measures the largest change', () => {
		expect(maxChange([1, 2, Infinity], [1, 2.5, Infinity])).toBe(0.5);
	});

	it('finds the states that can reach an exit', () => {
		expect(canReachExit(world).every(Boolean)).toBe(true);
	});

	it('sums outcomes that land on the same square', () => {
		// Up at (1,3): 0.8 bumps the top edge, 0.1 bumps the left edge (both stay), 0.1 → (2,3).
		const next = nextStates(world, at('(1,3)'), 0);
		expect(next.get(at('(1,3)'))).toBeCloseTo(0.9, 12);
		expect(next.get(at('(2,3)'))).toBeCloseTo(0.1, 12);
	});
});
