import { describe, expect, it } from 'vitest';
import { SLIDE_MACHINES, bestMachines, epsilonGreedyProbabilities, simulateBandit } from './bandit';

describe('slot machines (slide 30)', () => {
	it('exploits B; ε-greedy with ε = 0.1 plays B with probability 0.9333', () => {
		expect(bestMachines(SLIDE_MACHINES)).toEqual([1]);
		const p = epsilonGreedyProbabilities(SLIDE_MACHINES, 0.1);
		expect(p.map((x) => Number(x.toFixed(4)))).toEqual([0.0333, 0.9333, 0.0333]);
		expect(epsilonGreedyProbabilities(SLIDE_MACHINES, 0)).toEqual([0, 1, 0]);
	});

	it('splits ties among the best', () => {
		const tied = [
			{ name: 'A', average: 0.5, plays: 1 },
			{ name: 'B', average: 0.5, plays: 1 }
		];
		expect(epsilonGreedyProbabilities(tied, 0)).toEqual([0.5, 0.5]);
	});

	it('simulates plays reproducibly, updating the averages', () => {
		const run = simulateBandit(SLIDE_MACHINES, [0.4, 0.5, 0.7], {
			epsilon: 0.1,
			plays: 200,
			seed: 2
		});
		expect(run.plays.length).toBe(200);
		expect(run.counts.reduce((a, b) => a + b, 0)).toBe(200);
		expect(run.machines.map((m) => m.plays)).toEqual(
			SLIDE_MACHINES.map((m, i) => m.plays + run.counts[i])
		);
		expect(run.total).toBe(run.plays.reduce((a, p) => a + p.payoff, 0));
		expect(
			simulateBandit(SLIDE_MACHINES, [0.4, 0.5, 0.7], { epsilon: 0.1, plays: 200, seed: 2 })
		).toEqual(run);
		const greedy = simulateBandit(SLIDE_MACHINES, [0.4, 0.55, 0.3], {
			epsilon: 0,
			plays: 50,
			seed: 1
		});
		expect(greedy.plays.every((p) => !p.explore)).toBe(true);
		expect(
			simulateBandit(SLIDE_MACHINES, [0, 0, 0], { epsilon: 0, plays: 1e9, seed: 1 }).plays.length
		).toBe(1000);
	});
});
