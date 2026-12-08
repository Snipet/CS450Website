/**
 * Policy evaluation and policy iteration (Reinforcement Learning slides 13–14, 24).
 *
 * Evaluation solves the fixed-policy Bellman equations exactly (no max, so they are
 * linear: Vπ(s) = Σ P(s′|s,π(s)) [R + γ Vπ(s′)]) by Gaussian elimination. With γ = 1 a
 * policy that may never reach an exit has no finite value where every move costs
 * something: such states get −∞ (or +∞ for a positive step reward); with a step reward of
 * 0 the never-ending part is worth 0.
 *
 * Policy iteration: evaluate, then improve — switch each state whose action is worse than
 * the best one under Vπ (by more than TIE_TOLERANCE) to the first best action in order —
 * until no state switches.
 */
import type { Diagnostic } from '../diagnostics';
import {
	TIE_TOLERANCE,
	actionValue,
	argmaxAll,
	isExit,
	nextStates,
	type Mdp,
	type Policy
} from './mdp';

/** Solves A x = b (Gaussian elimination with partial pivoting); null when A is singular. */
export function solveLinear(a: number[][], b: number[]): number[] | null {
	const n = b.length;
	const m = a.map((row, i) => [...row, b[i]]);
	for (let col = 0; col < n; col++) {
		let pivot = col;
		for (let r = col + 1; r < n; r++) if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
		if (Math.abs(m[pivot][col]) < 1e-12) return null;
		[m[col], m[pivot]] = [m[pivot], m[col]];
		for (let r = 0; r < n; r++) {
			if (r === col) continue;
			const f = m[r][col] / m[col][col];
			if (f === 0) continue;
			for (let c = col; c <= n; c++) m[r][c] -= f * m[col][c];
		}
	}
	return m.map((row, i) => row[n] / row[i]);
}

/** States from which following `policy` reaches an exit with positive probability. */
export function reachesExit(mdp: Mdp, policy: Policy): boolean[] {
	const reach = mdp.exits.map((e) => e !== null);
	let changed = true;
	while (changed) {
		changed = false;
		for (let s = 0; s < mdp.states.length; s++)
			if (!reach[s] && [...nextStates(mdp, s, policy[s]!).keys()].some((t) => reach[t]))
				reach[s] = changed = true;
	}
	return reach;
}

/**
 * States that, following `policy`, reach an exit with probability 1. Under γ = 1 only
 * these have finite values when moves cost something.
 */
export function properStates(mdp: Mdp, policy: Policy): boolean[] {
	// A state is improper when it can reach a state that never exits.
	const improper = reachesExit(mdp, policy).map((r) => !r);
	let changed = true;
	while (changed) {
		changed = false;
		for (let s = 0; s < mdp.states.length; s++)
			if (
				!improper[s] &&
				!isExit(mdp, s) &&
				[...nextStates(mdp, s, policy[s]!).keys()].some((t) => improper[t])
			)
				improper[s] = changed = true;
	}
	return improper.map((x) => !x);
}

/** Vπ for every state (exits hold their exit value). */
export function evaluatePolicy(mdp: Mdp, policy: Policy): number[] {
	const n = mdp.states.length;
	const values = mdp.exits.map((e) => e ?? 0);
	// The states whose values are solved for; the others are fixed (exits, ±∞, or 0).
	const solve: number[] = [];
	if (mdp.gamma < 1) {
		for (let s = 0; s < n; s++) if (!isExit(mdp, s)) solve.push(s);
	} else if (mdp.stepReward === 0) {
		// No reward along the way: a state is worth the exit value it expects to reach, and a
		// state that never exits is worth 0.
		const reach = reachesExit(mdp, policy);
		for (let s = 0; s < n; s++) if (!isExit(mdp, s) && reach[s]) solve.push(s);
	} else {
		const proper = properStates(mdp, policy);
		for (let s = 0; s < n; s++) {
			if (isExit(mdp, s)) continue;
			if (proper[s]) solve.push(s);
			else values[s] = mdp.stepReward > 0 ? Infinity : -Infinity;
		}
	}
	const index = new Map(solve.map((s, i) => [s, i]));
	const a = solve.map(() => new Array<number>(solve.length).fill(0));
	const b = solve.map(() => 0);
	solve.forEach((s, i) => {
		a[i][i] += 1;
		for (const [t, p] of nextStates(mdp, s, policy[s]!)) {
			b[i] += p * mdp.stepReward;
			const j = index.get(t);
			if (j !== undefined) a[i][j] -= mdp.gamma * p;
			else if (mdp.gamma !== 0) b[i] += mdp.gamma * p * values[t];
		}
	});
	const x = solveLinear(a, b);
	if (x) solve.forEach((s, i) => (values[s] = x[i]));
	return values;
}

/** Qπ(s, a) for every action of every ordinary state, from Vπ (empty rows for exits). */
export function actionValues(mdp: Mdp, values: readonly number[]): number[][] {
	return mdp.states.map((_, s) =>
		isExit(mdp, s) ? [] : mdp.actions.map((_, a) => actionValue(mdp, values, s, a))
	);
}

export interface PolicyChange {
	state: number;
	from: number;
	to: number;
	/** Qπ(s, old action) and Qπ(s, new action). */
	fromValue: number;
	toValue: number;
}

export interface PolicyRound {
	/** 1-based. */
	index: number;
	/** The policy evaluated in this round. */
	policy: (number | null)[];
	/** Its values Vπ. */
	values: number[];
	/** Qπ(s, a) under Vπ, used by the improvement step. */
	q: number[][];
	/** States that switch action in the improvement step (none in the last round). */
	changes: PolicyChange[];
	/** The improved policy. */
	next: (number | null)[];
}

export interface PolicyIterationResult {
	rounds: PolicyRound[];
	/** Whether the last round changed nothing and every value is finite (the policy is optimal). */
	converged: boolean;
	diagnostics: Diagnostic[];
}

export const MAX_ROUNDS = 50;

/** One improvement step: the switches and the new policy. */
export function improvePolicy(
	mdp: Mdp,
	policy: Policy,
	q: readonly (readonly number[])[]
): { changes: PolicyChange[]; next: (number | null)[] } {
	const changes: PolicyChange[] = [];
	const next = policy.map((a, s) => {
		if (a === null || isExit(mdp, s)) return null;
		const best = argmaxAll(q[s]);
		const current = q[s][a];
		const top = q[s][best[0]];
		const worse = current === top ? false : !(current >= top - TIE_TOLERANCE);
		if (!worse) return a;
		changes.push({ state: s, from: a, to: best[0], fromValue: current, toValue: top });
		return best[0];
	});
	return { changes, next };
}

export function policyIteration(
	mdp: Mdp,
	initial: Policy,
	options: { maxRounds?: number } = {}
): PolicyIterationResult {
	const maxRounds = Math.min(options.maxRounds ?? MAX_ROUNDS, MAX_ROUNDS);
	const diagnostics: Diagnostic[] = [];
	const rounds: PolicyRound[] = [];
	let policy = mdp.states.map((_, s) => (isExit(mdp, s) ? null : (initial[s] ?? 0)));
	let converged = false;
	for (let k = 1; k <= maxRounds; k++) {
		const values = evaluatePolicy(mdp, policy);
		const q = actionValues(mdp, values);
		const { changes, next } = improvePolicy(mdp, policy, q);
		rounds.push({ index: k, policy, values, q, changes, next });
		if (!changes.length) {
			const stuck = values.flatMap((v, s) => (Number.isFinite(v) ? [] : [mdp.states[s]]));
			if (stuck.length)
				diagnostics.push({
					severity: 'warning',
					message: `From ${stuck.join(', ')} the policy may never reach an exit, so ${stuck.length === 1 ? 'its value is' : 'their values are'} ${values.some((v) => v === Infinity) ? '+∞' : '−∞'} with γ = 1, and no single switch makes ${stuck.length === 1 ? 'it' : 'them'} finite: policy iteration stops without the optimal policy. Start from a policy that reaches an exit from every square.`
				});
			else converged = true;
			break;
		}
		policy = next;
	}
	if (!converged && !diagnostics.length)
		diagnostics.push({
			severity: 'warning',
			message: `Stopped after ${maxRounds} rounds without a stable policy.`
		});
	return { rounds, converged, diagnostics };
}

/** A policy as text: the first letter of each state's action (U, D, L, R), "." for exits. */
export function formatPolicy(mdp: Mdp, policy: Policy): string {
	return policy.map((a, s) => (isExit(mdp, s) || a === null ? '.' : mdp.actions[a][0])).join('');
}

/**
 * Reads `formatPolicy` text: one character per state; letters are matched to the first
 * letter of an action (case-insensitive). Null when the length or a letter is wrong.
 */
export function parsePolicy(mdp: Mdp, text: string): (number | null)[] | null {
	if (text.length !== mdp.states.length) return null;
	const out: (number | null)[] = [];
	for (let s = 0; s < text.length; s++) {
		if (isExit(mdp, s)) {
			out.push(null);
			continue;
		}
		const a = mdp.actions.findIndex((name) => name[0].toUpperCase() === text[s].toUpperCase());
		if (a < 0) return null;
		out.push(a);
	}
	return out;
}
