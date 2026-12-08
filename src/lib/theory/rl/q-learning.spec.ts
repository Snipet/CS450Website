import { describe, expect, it } from 'vitest';
import { SLIDE_CORRIDOR, corridorMdp } from './corridor';
import { FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, gridMdp } from './gridworld';
import { policyDifferences } from './mdp';
import {
	MAX_STEPS,
	episodeAt,
	epsilonGreedyActionProbabilities,
	initialQ,
	policyFromQ,
	qTableAt,
	qUpdate,
	replayExperiences,
	runQLearning,
	stateValue,
	valuesFromQ
} from './q-learning';
import { finalPolicy, valueIteration } from './value-iteration';

const corridor = corridorMdp(SLIDE_CORRIDOR);
const RIGHT = 1;

describe('the update rule (slide 31)', () => {
	it('moves halfway to the target with α = 0.5', () => {
		expect(qUpdate(0, 0, 10, 0.5, 0.9)).toEqual({ target: 9, tdError: 9, value: 4.5 });
		expect(qUpdate(4.5, 0, 10, 0.5, 0.9).value).toBe(6.75);
	});
});

describe('Q-learning by hand in the corridor (slide 32)', () => {
	const run = runQLearning(corridor, {
		alpha: 0.5,
		epsilon: 0,
		episodes: 7,
		seed: 1,
		fixedAction: RIGHT
	});

	it('reproduces the six rows of slide 32', () => {
		const rows = run.steps
			.slice(0, 6)
			.map((s) => [
				s.episode,
				corridor.states[s.state],
				corridor.states[s.next],
				s.reward,
				s.old,
				Number(s.target.toFixed(6)),
				Number(s.value.toFixed(6))
			]);
		expect(rows).toEqual([
			[1, 'A', 'B', 0, 0, 0, 0],
			[1, 'B', 'C', 0, 0, 0, 0],
			[1, 'C', 'Goal', 0, 0, 9, 4.5],
			[2, 'A', 'B', 0, 0, 0, 0],
			[2, 'B', 'C', 0, 0, 4.05, 2.025],
			[2, 'C', 'Goal', 0, 4.5, 9, 6.75]
		]);
		expect(run.steps[2]).toMatchObject({ terminal: true, nextValue: 10, choice: 'fixed' });
	});

	it('continues as the notes say: A first learns in episode 3 (0.91125)', () => {
		const after = (e: number) => {
			const { q } = qTableAt(corridor, run, run.episodes[e - 1].last);
			return [0, 1, 2].map((s) => Number(q[s][RIGHT].toFixed(5)));
		};
		expect(after(3)).toEqual([0.91125, 4.05, 7.875]);
		expect(after(4)).toEqual([2.27813, 5.56875, 8.4375]);
		expect(after(7)).toEqual([5.63836, 7.59375, 8.92969]);
		expect(run.episodes.map((e) => e.exit)).toEqual(Array(7).fill(3));
		expect(run.episodes[0].total).toBe(10);
	});

	it('approaches 7.29, 8.1, 9 (the value iteration numbers)', () => {
		const long = runQLearning(corridor, {
			alpha: 0.5,
			epsilon: 0,
			episodes: 200,
			seed: 1,
			fixedAction: RIGHT
		});
		expect(long.final.slice(0, 3).map((r) => r[RIGHT])).toEqual([
			expect.closeTo(7.29, 6),
			expect.closeTo(8.1, 6),
			expect.closeTo(9, 6)
		]);
	});
});

describe('ε-greedy runs', () => {
	const world = gridMdp(FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS);
	const options = { alpha: 0.1, epsilon: 0.2, episodes: 300, seed: 3 };

	it('is reproducible for a seed', () => {
		const a = runQLearning(world, options);
		const b = runQLearning(world, options);
		expect(a.steps).toEqual(b.steps);
		expect(runQLearning(world, { ...options, seed: 4 }).steps).not.toEqual(a.steps);
	});

	it('records each step consistently', () => {
		const run = runQLearning(world, options);
		for (const s of run.steps.slice(0, 200)) {
			expect(s.target).toBeCloseTo(s.reward + world.gamma * s.nextValue, 12);
			expect(s.value).toBeCloseTo(s.old + s.alpha * (s.target - s.old), 12);
			expect(['explore', 'greedy', 'tie']).toContain(s.choice);
			expect(world.outcomes[s.state][s.action].some((o) => o.to === s.next)).toBe(true);
		}
		expect(run.steps.filter((s) => s.choice === 'explore').length).toBeGreaterThan(0);
		const e = run.episodes[4];
		expect(episodeAt(run, e.first)).toBe(e);
		expect(episodeAt(run, -1)).toBeUndefined();
		expect(run.steps[e.last].terminal || e.exit === null).toBe(true);
	});

	it('learns the optimal policy at most squares with α = 1/N(s,a)', () => {
		const run = runQLearning(world, {
			...options,
			alphaSchedule: 'visits',
			episodes: 2000,
			epsilon: 0.3
		});
		const learned = policyFromQ(world, run.final);
		const best = finalPolicy(valueIteration(world));
		expect(policyDifferences(learned, best).length).toBeLessThanOrEqual(2);
		const v = valuesFromQ(world, run.final);
		expect(v[world.start]).toBeGreaterThan(0.5);
		expect(v[world.start]).toBeLessThan(0.9);
	});

	it('runs SARSA with the next action in the target', () => {
		const run = runQLearning(world, { ...options, rule: 'sarsa', episodes: 20 });
		const s = run.steps.find((x) => !x.terminal)!;
		expect(s.nextAction).not.toBeNull();
		expect(run.steps[s.index + 1].action).toBe(s.nextAction);
		const q = qTableAt(world, run, s.index - 1).q;
		expect(s.nextValue).toBe(q[s.next][s.nextAction!]);
	});

	it('caps the run and cuts off long episodes', () => {
		const run = runQLearning(world, { ...options, episodes: 2000, maxSteps: 50 });
		expect(run.steps.length).toBe(50);
		expect(run.truncated).toBe(true);
		expect(run.diagnostics[0].message).toMatch(/Stopped after 50 steps/);
		const cut = runQLearning(world, {
			...options,
			fixedAction: 2,
			episodes: 2,
			maxEpisodeSteps: 5
		});
		expect(cut.episodes.map((e) => e.exit)).toEqual([null, null]);
		expect(cut.diagnostics.at(-1)!.message).toMatch(/2 episodes were cut off after 5 steps/);
		// Always Left from (1,1) never reaches an exit. The episode the run limit interrupts
		// is not counted as cut off.
		const left = { ...options, fixedAction: 2, episodes: 3, maxEpisodeSteps: 5 };
		const mid = runQLearning(world, { ...left, maxSteps: 12 });
		expect(mid.episodes.map((e) => e.last - e.first + 1)).toEqual([5, 5, 2]);
		expect(mid.diagnostics.map((d) => d.message)).toEqual([
			'Stopped after 12 steps (the limit for a run), in episode 3 of 3.',
			'2 episodes were cut off after 5 steps without reaching an exit.'
		]);
		const between = runQLearning(world, { ...left, maxSteps: 10 });
		expect(between.episodes.length).toBe(2);
		expect(between.diagnostics[0].message).toBe(
			'Stopped after 10 steps (the limit for a run), after episode 2 of 3.'
		);
		expect(runQLearning(world, { ...options, maxSteps: 1e9 }).options.maxSteps).toBe(MAX_STEPS);
		expect(
			runQLearning(world, { ...options, alpha: 0, episodes: 1 }).diagnostics[0].message
		).toMatch(/nothing is learned/);
	});
});

describe('Q tables', () => {
	it('start at a value and read off V and π', () => {
		const q = initialQ(corridor, 0);
		expect(q).toEqual([[0, 0], [0, 0], [0, 0], []]);
		q[2][1] = 9;
		expect(stateValue(corridor, q, 2)).toBe(9);
		expect(stateValue(corridor, q, 3)).toBe(10);
		expect(valuesFromQ(corridor, q)).toEqual([0, 0, 9, 10]);
		expect(policyFromQ(corridor, q)).toEqual([0, 0, 1, null]);
	});

	it('replay up to a step, counting visits', () => {
		const run = runQLearning(corridor, {
			alpha: 0.5,
			epsilon: 0,
			episodes: 2,
			seed: 1,
			fixedAction: RIGHT
		});
		expect(qTableAt(corridor, run, -1).q).toEqual(initialQ(corridor));
		const { q, visits } = qTableAt(corridor, run, 4);
		expect(q[1][RIGHT]).toBe(2.025);
		expect(q[2][RIGHT]).toBe(4.5);
		expect(visits[0][RIGHT]).toBe(2);
		expect(visits[2][RIGHT]).toBe(1);
	});
});

describe('given experiences, worked in order (slide 32 by hand)', () => {
	const [A, B, C, GOAL] = [0, 1, 2, 3];
	const LEFT = 0;
	const walk = [
		{ state: A, action: RIGHT, next: B },
		{ state: B, action: RIGHT, next: C },
		{ state: C, action: RIGHT, next: GOAL }
	];

	it('reproduces slide 32 and matches the sampled run', () => {
		const { steps, final } = replayExperiences(corridor, [...walk, ...walk], { alpha: 0.5 });
		expect(steps.map((s) => [s.episode, s.t, s.old, s.target, s.value])).toEqual([
			[1, 1, 0, 0, 0],
			[1, 2, 0, 0, 0],
			[1, 3, 0, 9, 4.5],
			[2, 1, 0, 0, 0],
			[2, 2, 0, 4.05, 2.025],
			[2, 3, 4.5, 9, 6.75]
		]);
		expect(steps[2]).toMatchObject({ terminal: true, nextValue: 10, move: 'Right', reward: 0 });
		const run = runQLearning(corridor, {
			alpha: 0.5,
			epsilon: 0,
			episodes: 2,
			seed: 1,
			fixedAction: RIGHT
		});
		expect(final).toEqual(run.final);
		expect(steps.map((s) => s.value)).toEqual(run.steps.map((s) => s.value));
	});

	it('starts from a given table and reads the values earlier experiences wrote', () => {
		const initial = [[1, 2], [3, 5], [4, 6], []];
		const { steps, final } = replayExperiences(
			corridor,
			[
				{ state: B, action: LEFT, next: A },
				{ state: A, action: RIGHT, next: B },
				{ state: B, action: LEFT, next: A }
			],
			{ alpha: 0.5, initial }
		);
		// Q(B,Left) = 3 + 0.5 [0 + 0.9 × max(1, 2) − 3] = 2.4
		expect(steps[0].value).toBeCloseTo(2.4, 12);
		// Q(A,Right) = 2 + 0.5 [0 + 0.9 × max(2.4, 5) − 2] = 3.25
		expect(steps[1].nextValue).toBe(5);
		expect(steps[1].value).toBeCloseTo(3.25, 12);
		// Q(B,Left) again: old 2.4, max Q(A,·) = 3.25 → 2.4 + 0.5 [2.925 − 2.4] = 2.6625
		expect(steps[2].old).toBeCloseTo(2.4, 12);
		expect(steps[2].nextValue).toBeCloseTo(3.25, 12);
		expect(steps[2].value).toBeCloseTo(2.6625, 12);
		expect(final[B][LEFT]).toBeCloseTo(2.6625, 12);
		// The given table is not changed.
		expect(initial[B]).toEqual([3, 5]);
		expect(steps.every((s) => s.episode === 1 && s.choice === 'fixed')).toBe(true);
	});

	it('uses the step reward, slips and exits of a grid world', () => {
		const grid = gridMdp(FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS);
		const s32 = grid.states.indexOf('(3,2)');
		const minus = grid.exits.indexOf(-1);
		const start = grid.states.indexOf('(1,1)');
		const { steps } = replayExperiences(
			grid,
			[
				{ state: s32, action: 0, next: minus, move: 'Right' },
				{ state: start, action: 0, next: grid.states.indexOf('(1,2)') }
			],
			{ alpha: 0.5 }
		);
		// −0.04 + 1 × (−1) = −1.04; 0 + 0.5 × (−1.04) = −0.52.
		expect(steps[0]).toMatchObject({ reward: -0.04, terminal: true, nextValue: -1, move: 'Right' });
		expect(steps[0].value).toBeCloseTo(-0.52, 12);
		expect(steps[1]).toMatchObject({ episode: 2, t: 1, move: 'Up' });
		expect(steps[1].value).toBeCloseTo(-0.02, 12);
	});

	it('rejects experiences that do not fit the MDP', () => {
		expect(() =>
			replayExperiences(corridor, [{ state: GOAL, action: 0, next: A }], { alpha: 0.5 })
		).toThrow(RangeError);
		expect(() =>
			replayExperiences(corridor, [{ state: A, action: 2, next: B }], { alpha: 0.5 })
		).toThrow(RangeError);
		expect(() =>
			replayExperiences(corridor, [{ state: A, action: 0, next: 9 }], { alpha: 0.5 })
		).toThrow(RangeError);
	});
});

describe('ε-greedy on one state (slide 30)', () => {
	it('gives the best action 1 − ε + ε/n and every other action ε/n', () => {
		const p = epsilonGreedyActionProbabilities([0.2, 0.7, 0.1, 0.5], 0.1);
		expect(p.map((x) => Number(x.toFixed(6)))).toEqual([0.025, 0.925, 0.025, 0.025]);
		expect(epsilonGreedyActionProbabilities([1, 3], 0.2).map((x) => Number(x.toFixed(6)))).toEqual([
			0.1, 0.9
		]);
	});

	it('splits 1 − ε among exact ties, and is greedy at ε = 0, uniform at ε = 1', () => {
		expect(
			epsilonGreedyActionProbabilities([2, 2, 1], 0.3).map((x) => Number(x.toFixed(6)))
		).toEqual([0.45, 0.45, 0.1]);
		expect(epsilonGreedyActionProbabilities([0, 4], 0)).toEqual([0, 1]);
		expect(epsilonGreedyActionProbabilities([0, 4, 1, 2], 1)).toEqual([0.25, 0.25, 0.25, 0.25]);
		expect(epsilonGreedyActionProbabilities([], 0.1)).toEqual([]);
	});
});
