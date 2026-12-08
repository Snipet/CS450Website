/**
 * The corridor of Reinforcement Learning slides 20 and 32: squares A, B, C, then a Goal
 * square worth 10 (like the +1 exit). Moves are certain, each move pays the step reward
 * (0 on the slides), and γ = 0.9. The slides tabulate only Right moves; here Left moves one
 * square back, and Left from A bumps the end of the corridor and stays put (as bumping a
 * wall does in the 4×3 world).
 */
import type { Mdp, Outcome } from './mdp';

export interface CorridorSpec {
	/** Ordinary squares before the Goal (A, B, C, …). */
	squares: number;
	/** The Goal square's value. */
	goal: number;
	/** Reward of every move (0 on the slides: "step cost 0"). */
	stepReward: number;
	gamma: number;
}

export const MIN_CORRIDOR = 1;
export const MAX_CORRIDOR = 8;

/** Slide 20: A, B, C, Goal = 10, step cost 0, γ = 0.9. */
export const SLIDE_CORRIDOR: CorridorSpec = { squares: 3, goal: 10, stepReward: 0, gamma: 0.9 };

export const CORRIDOR_ACTIONS = ['Left', 'Right'] as const;

/** "A", "B", …; the last state is "Goal". */
export function corridorNames(squares: number): string[] {
	return [...Array.from({ length: squares }, (_, i) => String.fromCharCode(65 + i)), 'Goal'];
}

export function corridorMdp(spec: CorridorSpec): Mdp {
	const n = Math.max(MIN_CORRIDOR, Math.min(MAX_CORRIDOR, Math.round(spec.squares)));
	const states = corridorNames(n);
	const outcomes: Outcome[][][] = states.map((_, s) => {
		if (s === n) return [];
		const left = Math.max(0, s - 1);
		return [
			[{ to: left, probability: 1, move: 'Left', stay: left === s }],
			[{ to: s + 1, probability: 1, move: 'Right', stay: false }]
		];
	});
	return {
		states,
		actions: CORRIDOR_ACTIONS,
		exits: states.map((_, s) => (s === n ? spec.goal : null)),
		outcomes,
		stepReward: spec.stepReward,
		gamma: spec.gamma,
		start: 0
	};
}
