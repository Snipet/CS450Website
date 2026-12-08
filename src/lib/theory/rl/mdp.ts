/**
 * Finite Markov decision processes in the convention of Reinforcement Learning
 * (slides 9, 18–19, 22):
 *
 * - R(s, a, s′) is the step reward, paid on every move, including a move into an exit;
 * - exits (terminal states) hold a fixed value that enters a backup as V(s′) and is never
 *   updated ("terminal squares keep their exit reward"): a move from (3,3) into +1 is worth
 *   −0.04 + γ · 1;
 * - a move into a wall or off the edge stays put.
 *
 * States and actions are numbered; `states[i]` and `actions[a]` are their display names.
 * Outcomes keep each possible move separately (the intended move and each slip), as the
 * slides write them: "0.8 → +1, 0.1 → stay (0.918), 0.1 → (3,2) (0.660)".
 */

export interface Outcome {
	/** Index of the state the agent lands in. */
	to: number;
	/** P(s′ | s, a) for this move (> 0). */
	probability: number;
	/** The direction actually moved: the intended action or a slip ("Up", "Right"). */
	move: string;
	/** True when the move bumped into a wall or the edge and the agent stayed put. */
	stay: boolean;
}

export interface Mdp {
	/** Display names, e.g. "(1,1)" or "A". */
	states: readonly string[];
	/** Action names in tie-breaking order (the first maximizing action wins). */
	actions: readonly string[];
	/** The fixed value of each exit (terminal state), or null for an ordinary state. */
	exits: readonly (number | null)[];
	/** outcomes[s][a]: where action a may take the agent from s. Empty for exits. */
	outcomes: readonly (readonly (readonly Outcome[])[])[];
	/** R(s, a, s′): the reward of every move. */
	stepReward: number;
	/** Discount γ in [0, 1]. */
	gamma: number;
	/** Where episodes start. */
	start: number;
}

/** A value per state (exits hold their exit value). */
export type Values = readonly number[];

/** An action index per state; null for exits. */
export type Policy = readonly (number | null)[];

/**
 * Two action values closer than this count as tied; the first action in the MDP's action
 * order is then chosen (Up, Down, Left, Right in the grid world). Slide 11's +0.1 policy
 * shows Up wherever all actions tie.
 */
export const TIE_TOLERANCE = 1e-6;

export const isExit = (mdp: Mdp, s: number): boolean => mdp.exits[s] !== null;

/** Indices of the ordinary (non-exit) states. */
export function ordinaryStates(mdp: Mdp): number[] {
	const out: number[] = [];
	for (let s = 0; s < mdp.states.length; s++) if (!isExit(mdp, s)) out.push(s);
	return out;
}

/** Values before the first sweep: 0 for ordinary states, the exit value for exits. */
export function initialValues(mdp: Mdp): number[] {
	return mdp.exits.map((e) => e ?? 0);
}

/** One outcome's share of an action value: P(s′|s,a) · [R + γ V(s′)]. */
export interface BackupTerm {
	outcome: Outcome;
	/** R(s, a, s′). */
	reward: number;
	/** V(s′) read from the values being backed up. */
	next: number;
	/** P · (R + γ V(s′)). */
	value: number;
}

export interface ActionBackup {
	action: number;
	terms: BackupTerm[];
	/** Σ P(s′|s,a) [R + γ V(s′)]: the action's expected value (Q). */
	value: number;
}

export interface StateBackup {
	state: number;
	actions: ActionBackup[];
	/** Actions within TIE_TOLERANCE of the best, in action order. */
	best: number[];
	/** maxₐ Σ P(s′|s,a) [R + γ V(s′)]. */
	value: number;
}

/** p · x with 0 · ±∞ read as 0 (an outcome that never happens contributes nothing). */
const times = (p: number, x: number): number => (p === 0 ? 0 : p * x);

/** Σ P(s′|s,a) [R + γ V(s′)] for one action. */
export function actionValue(mdp: Mdp, values: Values, s: number, a: number): number {
	let total = 0;
	for (const o of mdp.outcomes[s][a])
		total += times(o.probability, mdp.stepReward + times(mdp.gamma, values[o.to]));
	return total;
}

/** Indices of the values within TIE_TOLERANCE of the largest (the largest first in order). */
export function argmaxAll(values: readonly number[], tolerance = TIE_TOLERANCE): number[] {
	let best = -Infinity;
	for (const v of values) if (v > best) best = v;
	if (best === -Infinity) return values.map((_, i) => i);
	const out: number[] = [];
	values.forEach((v, i) => {
		if (v === best || v >= best - tolerance) out.push(i);
	});
	return out;
}

/**
 * The Bellman backup of one ordinary state, action by action and outcome by outcome
 * (Reinforcement Learning slide 22's table). For an exit, `actions` is empty and the
 * value is the exit value.
 */
export function backup(mdp: Mdp, values: Values, s: number): StateBackup {
	const exit = mdp.exits[s];
	if (exit !== null) return { state: s, actions: [], best: [], value: exit };
	const actions: ActionBackup[] = mdp.actions.map((_, a) => {
		const terms = mdp.outcomes[s][a].map((outcome) => ({
			outcome,
			reward: mdp.stepReward,
			next: values[outcome.to],
			value: times(outcome.probability, mdp.stepReward + times(mdp.gamma, values[outcome.to]))
		}));
		return { action: a, terms, value: terms.reduce((sum, t) => sum + t.value, 0) };
	});
	const best = argmaxAll(actions.map((x) => x.value));
	return { state: s, actions, best, value: actions[best[0]].value };
}

/** One synchronous sweep: every ordinary state backed up from `values` (V′ ← B V). */
export function bellmanUpdate(mdp: Mdp, values: Values): number[] {
	return values.map((v, s) => {
		if (isExit(mdp, s)) return v;
		let best = -Infinity;
		for (let a = 0; a < mdp.actions.length; a++)
			best = Math.max(best, actionValue(mdp, values, s, a));
		return best;
	});
}

/** The best actions of a state under `values` (within TIE_TOLERANCE, in action order). */
export function greedyActions(mdp: Mdp, values: Values, s: number): number[] {
	if (isExit(mdp, s)) return [];
	return argmaxAll(mdp.actions.map((_, a) => actionValue(mdp, values, s, a)));
}

/**
 * The policy of a one-step lookahead on `values` (slide 23): in each ordinary state the
 * action with the best expected value, ties to the first action in order.
 */
export function greedyPolicy(mdp: Mdp, values: Values): (number | null)[] {
	return mdp.states.map((_, s) => (isExit(mdp, s) ? null : greedyActions(mdp, values, s)[0]));
}

/** Whether two policies choose the same action in every state. */
export function samePolicy(a: Policy, b: Policy): boolean {
	return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** States where two policies choose different actions. */
export function policyDifferences(a: Policy, b: Policy): number[] {
	const out: number[] = [];
	for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) out.push(i);
	return out;
}

/** The largest |a[i] − b[i]| (‖a − b‖∞); 0 for equal infinities. */
export function maxChange(a: Values, b: Values): number {
	let m = 0;
	for (let i = 0; i < a.length; i++) {
		if (a[i] === b[i]) continue;
		m = Math.max(m, Math.abs(a[i] - b[i]));
	}
	return m;
}

/**
 * States from which some sequence of actions reaches an exit with positive probability.
 * The others can never leave the ordinary squares.
 */
export function canReachExit(mdp: Mdp): boolean[] {
	const n = mdp.states.length;
	const reach = mdp.exits.map((e) => e !== null);
	let changed = true;
	while (changed) {
		changed = false;
		for (let s = 0; s < n; s++) {
			if (reach[s]) continue;
			if (mdp.outcomes[s].some((os) => os.some((o) => reach[o.to]))) {
				reach[s] = true;
				changed = true;
			}
		}
	}
	return reach;
}

/** The distribution over next states for one action, outcomes to the same state summed. */
export function nextStates(mdp: Mdp, s: number, a: number): Map<number, number> {
	const out = new Map<number, number>();
	for (const o of mdp.outcomes[s][a]) out.set(o.to, (out.get(o.to) ?? 0) + o.probability);
	return out;
}
