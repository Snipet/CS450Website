/**
 * Value iteration (Reinforcement Learning slide 19):
 *
 * ```
 * V(s) ← 0 for every state
 * repeat:
 *     for each state s:
 *         V′(s) ← maxₐ Σ P(s′|s,a) [ R + γ V(s′) ]
 *     V ← V′
 * until no value changes by more than a tiny ε
 * π(s) ← the action that achieved the max
 * ```
 *
 * Sweeps are synchronous (every V′(s) is computed from the previous sweep's values, which
 * slide 21 requires) and exits keep their exit value (slide 19 notes, slide 21 settings).
 * The run stops after the first sweep whose largest change is below the tolerance
 * (default 1e-9: 37 sweeps for the 4×3 world), or at the sweep limit.
 */
import type { Diagnostic } from '../diagnostics';
import {
	bellmanUpdate,
	canReachExit,
	greedyPolicy,
	initialValues,
	isExit,
	samePolicy,
	type Mdp,
	type Values
} from './mdp';

export const DEFAULT_TOLERANCE = 1e-9;
export const MAX_SWEEPS = 3000;
/** Sweeps run when the values cannot settle (γ = 1 with a reward that never ends). */
export const DIVERGING_SWEEPS = 100;

export interface ValueIterationOptions {
	/** Stop after the first sweep whose largest change is below this (default 1e-9). */
	tolerance?: number;
	/** Most sweeps to run (default and cap MAX_SWEEPS). */
	maxSweeps?: number;
	/** Starting values (default: 0, exits at their exit value). */
	initial?: Values;
}

export interface Sweep {
	/** 0 for the starting values. */
	index: number;
	values: number[];
	/** Largest |V_k(s) − V_k−1(s)|; 0 for sweep 0. */
	change: number;
	/** The state that changed most (first in state order), or null for sweep 0. */
	changedMost: number | null;
	/** The greedy policy on these values (ties to the first action in order). */
	policy: (number | null)[];
}

export interface ValueIterationResult {
	sweeps: Sweep[];
	/** Whether the last sweep changed every value by less than the tolerance. */
	converged: boolean;
	tolerance: number;
	/** First sweep from which every later greedy policy equals the last one. */
	policyStableFrom: number;
	diagnostics: Diagnostic[];
}

/**
 * Why values may not settle: γ = 1 with a positive step reward (an agent that never exits
 * collects reward forever), or squares that can never reach an exit while every move costs
 * something. Returns warnings, and whether the run should be short.
 */
export function convergenceWarnings(mdp: Mdp): { diagnostics: Diagnostic[]; diverges: boolean } {
	const diagnostics: Diagnostic[] = [];
	if (mdp.gamma < 1 || mdp.stepReward === 0) return { diagnostics, diverges: false };
	if (mdp.stepReward > 0) {
		diagnostics.push({
			severity: 'warning',
			message:
				'With γ = 1 and a positive step reward, an agent that never exits collects reward forever: the values grow without bound. Use γ < 1 (the slides use γ = 0.99 for a step reward of +0.1).'
		});
		return { diagnostics, diverges: true };
	}
	const reach = canReachExit(mdp);
	const stuck = mdp.states.filter((_, s) => !isExit(mdp, s) && !reach[s]);
	if (stuck.length) {
		diagnostics.push({
			severity: 'warning',
			message: `${stuck.join(', ')} cannot reach an exit: with γ = 1 and a step cost, ${stuck.length === 1 ? 'its value falls' : 'their values fall'} without bound.`
		});
		return { diagnostics, diverges: true };
	}
	return { diagnostics, diverges: false };
}

function largestChange(prev: Values, next: Values): { change: number; state: number | null } {
	let change = 0;
	let state: number | null = null;
	for (let s = 0; s < next.length; s++) {
		if (next[s] === prev[s]) continue;
		const d = Math.abs(next[s] - prev[s]);
		if (d > change) {
			change = d;
			state = s;
		}
	}
	return { change, state };
}

export function valueIteration(
	mdp: Mdp,
	options: ValueIterationOptions = {}
): ValueIterationResult {
	const tolerance = options.tolerance ?? DEFAULT_TOLERANCE;
	const { diagnostics, diverges } = convergenceWarnings(mdp);
	const limit = Math.min(
		options.maxSweeps ?? MAX_SWEEPS,
		MAX_SWEEPS,
		diverges ? DIVERGING_SWEEPS : Infinity
	);
	let values = options.initial ? [...options.initial] : initialValues(mdp);
	const sweeps: Sweep[] = [
		{ index: 0, values, change: 0, changedMost: null, policy: greedyPolicy(mdp, values) }
	];
	let converged = false;
	for (let k = 1; k <= limit; k++) {
		const next = bellmanUpdate(mdp, values);
		const { change, state } = largestChange(values, next);
		sweeps.push({
			index: k,
			values: next,
			change,
			changedMost: state,
			policy: greedyPolicy(mdp, next)
		});
		values = next;
		if (change < tolerance) {
			converged = true;
			break;
		}
	}
	if (!converged && !diverges)
		diagnostics.push({
			severity: 'info',
			message: `Stopped after ${limit} sweeps; the largest change was still ${sweeps[sweeps.length - 1].change.toPrecision(3)}.`
		});
	const final = sweeps[sweeps.length - 1].policy;
	let policyStableFrom = sweeps.length - 1;
	while (policyStableFrom > 0 && samePolicy(sweeps[policyStableFrom - 1].policy, final))
		policyStableFrom--;
	return { sweeps, converged, tolerance, policyStableFrom, diagnostics };
}

/** The values after the last sweep (V* when the run converged). */
export const finalValues = (result: ValueIterationResult): number[] =>
	result.sweeps[result.sweeps.length - 1].values;

/** The greedy policy after the last sweep. */
export const finalPolicy = (result: ValueIterationResult): (number | null)[] =>
	result.sweeps[result.sweeps.length - 1].policy;
