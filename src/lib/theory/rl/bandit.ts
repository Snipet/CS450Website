/**
 * Exploration vs. exploitation on slot machines (Reinforcement Learning slide 30): three
 * machines with their average payoff so far and the number of plays. Exploiting plays the
 * best average (B); ε-greedy plays a random machine with probability ε (each machine
 * ε / n), otherwise the best one (ties share that part equally).
 */
import { pick, seededRandom } from './random';

export interface Machine {
	name: string;
	/** Average payoff so far. */
	average: number;
	plays: number;
}

/** Slide 30: A avg 0.40 over 20 plays, B 0.55 over 3, C 0.30 over 2. */
export const SLIDE_MACHINES: readonly Machine[] = [
	{ name: 'A', average: 0.4, plays: 20 },
	{ name: 'B', average: 0.55, plays: 3 },
	{ name: 'C', average: 0.3, plays: 2 }
];

/** The machines with the best average (in order). */
export function bestMachines(machines: readonly Machine[]): number[] {
	const top = Math.max(...machines.map((m) => m.average));
	return machines.flatMap((m, i) => (m.average === top ? [i] : []));
}

/** P(play each machine) under ε-greedy: ε / n each, plus (1 − ε) split among the best. */
export function epsilonGreedyProbabilities(
	machines: readonly Machine[],
	epsilon: number
): number[] {
	const n = machines.length;
	const best = bestMachines(machines);
	return machines.map((_, i) => epsilon / n + (best.includes(i) ? (1 - epsilon) / best.length : 0));
}

export const MAX_BANDIT_PLAYS = 1000;

export interface BanditPlay {
	/** 1-based. */
	index: number;
	machine: number;
	/** Whether the machine was picked at random (probability ε). */
	explore: boolean;
	/** 1 or 0. */
	payoff: number;
}

export interface BanditRun {
	plays: BanditPlay[];
	/** The machines' averages and play counts after the run (starting from the given ones). */
	machines: Machine[];
	/** Total payoff of the simulated plays. */
	total: number;
	/** Plays of each machine in the simulation. */
	counts: number[];
}

/**
 * Plays the machines ε-greedily for `plays` rounds, starting from their current averages
 * and counts. Each play pays 1 with the machine's true chance (`chances`), else 0; ties
 * among the best averages go to a random one of them.
 */
export function simulateBandit(
	machines: readonly Machine[],
	chances: readonly number[],
	options: { epsilon: number; plays: number; seed: number }
): BanditRun {
	const random = seededRandom(options.seed);
	const state = machines.map((m) => ({ ...m }));
	const n = state.length;
	const count = Math.max(0, Math.min(MAX_BANDIT_PLAYS, Math.round(options.plays)));
	const plays: BanditPlay[] = [];
	const counts = state.map(() => 0);
	let total = 0;
	for (let i = 1; i <= count; i++) {
		let machine: number;
		const explore = random() < options.epsilon;
		if (explore) machine = Math.floor(random() * n);
		else {
			const best = bestMachines(state);
			machine = best.length === 1 ? best[0] : best[Math.floor(random() * best.length)];
		}
		const payoff = pick([chances[machine], 1 - chances[machine]], random()) === 0 ? 1 : 0;
		const m = state[machine];
		m.plays++;
		m.average += (payoff - m.average) / m.plays;
		counts[machine]++;
		total += payoff;
		plays.push({ index: i, machine, explore, payoff });
	}
	return { plays, machines: state, total, counts };
}
