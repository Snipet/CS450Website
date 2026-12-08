import { describe, expect, it } from 'vitest';
import { FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, formatPolicy } from '$lib/theory/rl';
import { REWARD_VARIANTS } from './content';
import { OPTIMAL_POLICY, SHORTCUT_POLICY } from './state';
import {
	bellmanHolds,
	buildRun,
	inspectAt,
	policySummary,
	startingPolicy,
	stateNamed,
	sweepWindow,
	variantPolicies,
	viewAt,
	worldOf
} from './view';

const vi = buildRun(FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, 'vi', SHORTCUT_POLICY);
const pi = buildRun(FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, 'pi', SHORTCUT_POLICY);
const s = (name: string) => vi.mdp.states.indexOf(name);

describe('runs', () => {
	it('have one step per sweep, or two per round', () => {
		expect(vi.steps).toBe(38);
		expect(vi.pi).toBeNull();
		expect(pi.steps).toBe(8);
		expect(formatPolicy(pi.mdp, pi.start)).toBe(SHORTCUT_POLICY);
	});

	it('start from Up everywhere when the policy text does not fit', () => {
		expect(formatPolicy(vi.mdp, startingPolicy(vi.mdp, 'RR'))).toBe('UUU.UU.UUUU');
	});

	it('warn about a positive step reward with γ = 1 under policy iteration too', () => {
		const settings = { ...FOUR_BY_THREE_SETTINGS, stepReward: 0.1 };
		const run = buildRun(FOUR_BY_THREE, settings, 'pi', SHORTCUT_POLICY);
		expect(run.diagnostics[0].message).toMatch(/grow without bound/);
		expect(pi.diagnostics).toEqual([]);
	});

	it('read worlds', () => {
		expect(worldOf('S +1')?.columns).toBe(2);
		expect(worldOf('S x')).toBeNull();
	});
});

describe('value iteration views', () => {
	it('show the starting values and what sweep 1 computes', () => {
		const v = viewAt(vi, 0);
		expect(v.kind).toBe('start');
		expect(v.values[s('(3,3)')]).toBe(0);
		expect(inspectAt(vi, v, s('(3,3)')).value).toBeCloseTo(0.76, 10);
	});

	it('back up from the previous sweep (slide 18 notes: (2,3) = 0.56 at sweep 2)', () => {
		const v = viewAt(vi, 2);
		expect(v.kind).toBe('sweep');
		const b = inspectAt(vi, v, s('(2,3)'));
		expect(b.value).toBeCloseTo(0.56, 10);
		expect(v.values[s('(2,3)')]).toBeCloseTo(0.56, 10);
	});

	it('mark changed arrows and arrows that differ from the final policy', () => {
		expect(viewAt(vi, 11).differs.map((x) => vi.mdp.states[x])).toEqual(['(3,1)']);
		expect(viewAt(vi, 12).changed.map((x) => vi.mdp.states[x])).toEqual(['(3,1)']);
		expect(viewAt(vi, 12).differs).toEqual([]);
		expect(viewAt(vi, 999).index).toBe(37);
	});

	it('check the Bellman equation at the end (slide 22)', () => {
		const last = viewAt(vi, 37);
		expect(bellmanHolds(vi, last.values, s('(3,3)'))).toBe(true);
		expect(bellmanHolds(vi, viewAt(vi, 3).values, s('(1,1)'))).toBe(false);
		expect(bellmanHolds(vi, last.values, s('(4,3)'))).toBe(true);
	});
});

describe('policy iteration views', () => {
	it('evaluate, then improve', () => {
		const e = viewAt(pi, 0);
		expect(e).toMatchObject({ kind: 'evaluate', index: 1, changed: [] });
		expect(e.values[s('(1,1)')]).toBeCloseTo(0.508, 3);
		expect(e.below.map((x) => pi.mdp.states[x])).toEqual(['(1,1)', '(2,1)', '(3,1)', '(4,1)']);
		const i = viewAt(pi, 1);
		expect(i.kind).toBe('improve');
		expect(i.changed.map((x) => pi.mdp.states[x])).toEqual(['(1,1)']);
		expect(pi.mdp.actions[i.policy[s('(1,1)')]!]).toBe('Up');
		const q = inspectAt(pi, i, s('(1,1)'));
		expect(q.actions[0].value).toBeCloseTo(0.6727, 4);
		const last = viewAt(pi, 7);
		expect(formatPolicy(pi.mdp, last.policy)).toBe(OPTIMAL_POLICY);
		expect(last.below).toEqual([]);
		expect(last.differs).toEqual([]);
	});
});

describe('helpers', () => {
	it('find squares by name', () => {
		expect(stateNamed(vi.mdp, '(3,1)')).toBe(s('(3,1)'));
		expect(stateNamed(vi.mdp, '(9,9)')).toBe(vi.mdp.start);
	});

	it('window long sweep tables', () => {
		expect(sweepWindow(5, 0)).toEqual([0, 1, 2, 3, 4]);
		expect(sweepWindow(40, 20, 3, 1)).toEqual([0, 1, 2, null, 19, 20, 21, null, 39]);
		expect(sweepWindow(0, 0)).toEqual([]);
	});

	it('compute slide 11’s policies and describe them in words', () => {
		const v = variantPolicies(FOUR_BY_THREE, 0.8, REWARD_VARIANTS);
		expect(v.map((x) => formatPolicy(x.mdp, x.policy))).toEqual([
			'RRR.UR.RRRU',
			'RRR.UU.ULLL',
			'RRR.UL.ULLD',
			'UUL.UL.UUUD'
		]);
		expect(policySummary(v[1].mdp, v[1].policy)).toBe(
			'Row 3: Right, Right, Right, exit +1; Row 2: Up, wall, Up, exit −1; Row 1: Up, Left, Left, Left'
		);
	});
});
