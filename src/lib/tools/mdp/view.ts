/**
 * What the MDP tool shows: the run (value iteration sweep by sweep, or policy iteration
 * round by round) and, per step, the values, the arrows, the squares to mark, and the
 * Bellman backup of the inspected square.
 */
import type { Diagnostic } from '$lib/theory/diagnostics';
import {
	backup,
	finalPolicy,
	finalValues,
	gridMdp,
	isExit,
	parseGridWorld,
	parsePolicy,
	placeName,
	policyDifferences,
	policyIteration,
	valueIteration,
	type GridMdp,
	type GridSettings,
	type GridWorld,
	type PolicyIterationResult,
	type StateBackup,
	type ValueIterationResult
} from '$lib/theory/rl';
import type { MdpAlgorithm } from './state';

export interface MdpRun {
	algorithm: MdpAlgorithm;
	mdp: GridMdp;
	/** Value iteration to convergence: the run itself, or the reference for policy iteration. */
	vi: ValueIterationResult;
	pi: PolicyIterationResult | null;
	/** Number of steps: sweeps 0…k, or an evaluate and an improve step per round. */
	steps: number;
	/** The starting policy of policy iteration (the text was read, or Up everywhere). */
	start: (number | null)[];
	diagnostics: Diagnostic[];
}

/** The world of grid text, or the 4×3 world when the text has errors. */
export function worldOf(text: string): GridWorld | null {
	return parseGridWorld(text).world;
}

/** Policy text read for this MDP, or Up everywhere (the first action) when it does not fit. */
export function startingPolicy(mdp: GridMdp, text: string): (number | null)[] {
	return parsePolicy(mdp, text) ?? mdp.states.map((_, s) => (isExit(mdp, s) ? null : 0));
}

export function buildRun(
	world: GridWorld,
	settings: GridSettings,
	algorithm: MdpAlgorithm,
	policyText: string
): MdpRun {
	const mdp = gridMdp(world, settings);
	const vi = valueIteration(mdp);
	const start = startingPolicy(mdp, policyText);
	if (algorithm === 'vi')
		return {
			algorithm,
			mdp,
			vi,
			pi: null,
			steps: vi.sweeps.length,
			start,
			diagnostics: vi.diagnostics
		};
	const pi = policyIteration(mdp, start);
	// γ = 1 with a positive step reward: say why values may be infinite (value iteration's
	// warning), as the value-iteration view does.
	const unbounded =
		mdp.gamma >= 1 && mdp.stepReward > 0
			? vi.diagnostics.filter((d) => d.severity === 'warning')
			: [];
	return {
		algorithm,
		mdp,
		vi,
		pi,
		steps: pi.rounds.length * 2,
		start,
		diagnostics: [...unbounded, ...pi.diagnostics]
	};
}

export type StepKind = 'start' | 'sweep' | 'evaluate' | 'improve';

export interface StepView {
	kind: StepKind;
	/** Sweep number (value iteration) or 1-based round (policy iteration). */
	index: number;
	/** The values on the squares. */
	values: number[];
	/** The arrows: the greedy policy (value iteration) or the policy (policy iteration). */
	policy: (number | null)[];
	/** The values the inspected backup reads: the previous sweep's, or Vπ. */
	reads: number[];
	/** States whose arrow changed at this step. */
	changed: number[];
	/** States whose arrow differs from the optimal policy. */
	differs: number[];
	/** Policy iteration: states where Vπ(s) < V*(s) (more than 0.0005 below). */
	below: number[];
}

export function viewAt(run: MdpRun, step: number): StepView {
	const optimal = finalPolicy(run.vi);
	if (run.pi) {
		const round = run.pi.rounds[Math.min(run.pi.rounds.length - 1, Math.floor(step / 2))];
		const improve = step % 2 === 1;
		const policy = improve ? round.next : round.policy;
		const star = finalValues(run.vi);
		return {
			kind: improve ? 'improve' : 'evaluate',
			index: round.index,
			values: round.values,
			policy,
			reads: round.values,
			changed: improve ? round.changes.map((c) => c.state) : [],
			differs: policyDifferences(policy, optimal),
			below: round.values.flatMap((v, s) => (v < star[s] - 0.0005 ? [s] : []))
		};
	}
	const k = Math.min(step, run.vi.sweeps.length - 1);
	const sweep = run.vi.sweeps[k];
	const prev = run.vi.sweeps[Math.max(0, k - 1)];
	return {
		kind: k === 0 ? 'start' : 'sweep',
		index: k,
		values: sweep.values,
		policy: sweep.policy,
		reads: prev.values,
		changed: k === 0 ? [] : policyDifferences(prev.policy, sweep.policy),
		differs: policyDifferences(sweep.policy, optimal),
		below: []
	};
}

/**
 * The backup to show for a square at a step. Value iteration: how this sweep computed the
 * value from the previous sweep (at sweep 0: what sweep 1 will compute). Policy iteration:
 * every action's Qπ under Vπ.
 */
export function inspectAt(run: MdpRun, view: StepView, state: number): StateBackup {
	return backup(run.mdp, view.reads, state);
}

/** Whether the Bellman equation holds at a square to three decimals (slide 22's check). */
export function bellmanHolds(run: MdpRun, values: readonly number[], state: number): boolean {
	if (isExit(run.mdp, state)) return true;
	const b = backup(run.mdp, values, state);
	return Math.abs(b.value - values[state]) < 0.0005;
}

/** The state named "(c,r)", or the inspected default: (3,3) when it exists, else the start. */
export function stateNamed(mdp: GridMdp, name: string): number {
	const s = mdp.states.indexOf(name);
	if (s >= 0) return s;
	return mdp.start;
}

/**
 * The sweeps to list in the table: the first `head`, a window around the current sweep,
 * and the last; null marks a gap.
 */
export function sweepWindow(
	total: number,
	current: number,
	head = 8,
	around = 3
): (number | null)[] {
	const keep = new Set<number>();
	for (let i = 0; i < Math.min(head, total); i++) keep.add(i);
	for (let i = current - around; i <= current + around; i++) if (i >= 0 && i < total) keep.add(i);
	if (total > 0) keep.add(total - 1);
	const sorted = [...keep].sort((a, b) => a - b);
	const out: (number | null)[] = [];
	sorted.forEach((i, j) => {
		if (j > 0 && i > sorted[j - 1] + 1) out.push(null);
		out.push(i);
	});
	return out;
}

/** The optimal policy (value iteration to convergence) for each of slide 11's step rewards. */
export function variantPolicies(
	world: GridWorld,
	forward: number,
	variants: readonly { stepReward: number; gamma: number }[]
): { mdp: GridMdp; policy: (number | null)[]; values: number[] }[] {
	return variants.map((v) => {
		const mdp = gridMdp(world, { stepReward: v.stepReward, gamma: v.gamma, forward });
		const vi = valueIteration(mdp);
		return { mdp, policy: finalPolicy(vi), values: finalValues(vi) };
	});
}

/** A policy in words, row by row from the top: "Row 3: Right, Right, Right, exit +1; Row 2: …". */
export function policySummary(mdp: GridMdp, policy: readonly (number | null)[]): string {
	const { world } = mdp;
	const rows: string[] = [];
	for (let r = 0; r < world.rows; r++) {
		const cells: string[] = [];
		for (let c = 0; c < world.columns; c++) {
			const s = mdp.stateOf[r * world.columns + c];
			if (s === null) cells.push('wall');
			else if (mdp.exits[s] !== null) cells.push(`exit ${placeName(mdp, s)}`);
			else cells.push(policy[s] === null ? '—' : mdp.actions[policy[s]!]);
		}
		rows.push(`Row ${world.rows - r}: ${cells.join(', ')}`);
	}
	return rows.join('; ');
}
