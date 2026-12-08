/**
 * The slot-machine panel (slide 30): the machines from the state, ε-greedy probabilities,
 * and simulated runs with ε = 0 (never explore), the chosen ε, and ε = 1 (always explore)
 * on the same seed.
 */
import {
	bestMachines,
	epsilonGreedyProbabilities,
	simulateBandit,
	type BanditRun,
	type Machine
} from '$lib/theory/rl';
import type { QToolState } from './state';

const NAMES = ['A', 'B', 'C'];

export function machinesOf(s: QToolState): Machine[] {
	return s.averages.map((average, i) => ({ name: NAMES[i], average, plays: s.plays[i] }));
}

export interface BanditSummary {
	machines: Machine[];
	best: number[];
	probabilities: number[];
	/** Runs for each ε compared (0, the chosen ε, 1; no repeats). */
	runs: { epsilon: number; run: BanditRun; explored: number }[];
}

export function banditSummary(s: QToolState): BanditSummary {
	const machines = machinesOf(s);
	const epsilons = [0, s.banditEpsilon, 1].filter((e, i, all) => all.indexOf(e) === i);
	return {
		machines,
		best: bestMachines(machines),
		probabilities: epsilonGreedyProbabilities(machines, s.banditEpsilon),
		runs: epsilons.map((epsilon) => {
			const run = simulateBandit(machines, s.chances, {
				epsilon,
				plays: s.banditPlays,
				seed: s.banditSeed
			});
			return { epsilon, run, explored: run.plays.filter((p) => p.explore).length };
		})
	};
}
