/**
 * A fixed plan in an MDP (Reinforcement Learning slide 8): the plan Up, Up, Right, Right,
 * Right reaches +1 only when the moves go as intended (0.8⁵ ≈ 0.33), plus a little by
 * lucky slips (0.32776 in all). Exits end the episode, so they absorb.
 */
import { isExit, type Mdp } from './mdp';

/** P(being in each state) after carrying out `actions` from `start`. */
export function planDistribution(mdp: Mdp, start: number, actions: readonly number[]): number[] {
	let dist: number[] = mdp.states.map((_, s) => (s === start ? 1 : 0));
	for (const a of actions) {
		const next = dist.map(() => 0);
		dist.forEach((p, s) => {
			if (p === 0) return;
			if (isExit(mdp, s)) {
				next[s] += p;
				return;
			}
			for (const o of mdp.outcomes[s][a]) next[o.to] += p * o.probability;
		});
		dist = next;
	}
	return dist;
}

/** The chance that every move goes as intended: (forward probability)^(number of moves). */
export function allIntended(forward: number, moves: number): number {
	return forward ** moves;
}
