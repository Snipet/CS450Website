/**
 * What the Q-learning tool shows: the problem (the corridor or a grid world) as an MDP the
 * agent does not read, the run, and per step the Q table, the greedy policy, where the
 * agent is, and the rows of the experience log (slide 32's table).
 */
import type { Diagnostic } from '$lib/theory/diagnostics';
import {
	corridorMdp,
	episodeAt,
	finalPolicy,
	finalValues,
	gridMdp,
	isExit,
	parseGridWorld,
	policyDifferences,
	policyFromQ,
	qTableAt,
	runQLearning,
	valueIteration,
	valuesFromQ,
	type EpisodeInfo,
	type GridMdp,
	type Mdp,
	type QLearningRun,
	type QStep
} from '$lib/theory/rl';
import { formatNumber, formatSigned, inFormula } from './format';
import type { QToolState } from './state';

export interface QSetup {
	mdp: Mdp;
	/** The grid MDP when the problem is a grid world. */
	grid: GridMdp | null;
	run: QLearningRun;
	/** Value iteration on the same MDP (what the agent would find knowing P and R). */
	optimal: { values: number[]; policy: (number | null)[] };
	diagnostics: Diagnostic[];
}

const RIGHT = 1;

/** The MDP of the state's problem; the grid world falls back to null when its text has errors. */
export function problemMdp(s: QToolState): { mdp: Mdp; grid: GridMdp | null } {
	if (s.problem === 'grid') {
		const world = parseGridWorld(s.world).world;
		if (world) {
			const grid = gridMdp(world, { stepReward: s.stepReward, gamma: s.gamma, forward: s.forward });
			return { mdp: grid, grid };
		}
	}
	const mdp = corridorMdp({
		squares: s.corridorSquares,
		goal: s.corridorGoal,
		stepReward: 0,
		gamma: s.corridorGamma
	});
	return { mdp, grid: null };
}

export function buildSetup(s: QToolState): QSetup {
	const { mdp, grid } = problemMdp(s);
	const fixed = s.problem === 'corridor' && s.behavior === 'right' ? RIGHT : null;
	const run = runQLearning(mdp, {
		alpha: s.alpha,
		alphaSchedule: s.schedule,
		epsilon: s.epsilon,
		episodes: s.episodes,
		seed: s.seed,
		rule: s.rule,
		fixedAction: fixed
	});
	const vi = valueIteration(mdp);
	return {
		mdp,
		grid,
		run,
		optimal: { values: finalValues(vi), policy: finalPolicy(vi) },
		diagnostics: [...run.diagnostics, ...vi.diagnostics.filter((d) => d.severity === 'warning')]
	};
}

export interface QView {
	/** 0: before any experience; i: after the i-th. */
	index: number;
	/** The experience just learned from, or null at index 0. */
	step: QStep | null;
	episode: EpisodeInfo | null;
	q: number[][];
	visits: number[][];
	/** maxₐ Q(s, a) (exits: their value). */
	values: number[];
	/** The greedy policy of Q (ties to the first action); null where every Q value is equal. */
	policy: (number | null)[];
	/** Where the agent is after this step (the next episode's start after an exit). */
	agent: number | null;
	/** Ordinary states with a preference where it differs from value iteration's. */
	differs: number[];
}

export function viewAt(setup: QSetup, index: number): QView {
	const { mdp, run } = setup;
	const i = Math.max(0, Math.min(index, run.steps.length));
	const step = i === 0 ? null : run.steps[i - 1];
	const { q, visits } = qTableAt(mdp, run, i - 1);
	// A state whose Q values are all equal has no preference yet (no arrow).
	const policy = policyFromQ(mdp, q).map((a, s) =>
		a !== null && q[s].every((v) => v === q[s][0]) ? null : a
	);
	// Where the next step starts, or where the last one ended.
	const next = run.steps[i];
	const agent = next ? next.state : step && !step.terminal ? step.next : step ? null : mdp.start;
	return {
		index: i,
		step,
		episode: step ? (episodeAt(run, step.index) ?? null) : null,
		q,
		visits,
		values: valuesFromQ(mdp, q),
		policy,
		agent,
		differs: policyDifferences(policy, setup.optimal.policy).filter((s) => policy[s] !== null)
	};
}

/** A state as the slides name it in an experience: "C", "Goal (10)", "(1,2)", "+1". */
export function placeLabel(mdp: Mdp, s: number): string {
	const exit = mdp.exits[s];
	if (exit === null) return mdp.states[s];
	return mdp.states[s].startsWith('(')
		? formatSigned(exit)
		: `${mdp.states[s]} (${formatNumber(exit)})`;
}

/** "C, Right → Goal (10), r = 0"; a slip adds "(slipped Up)". */
export function experienceText(mdp: Mdp, st: QStep): string {
	const slip = st.move !== mdp.actions[st.action] ? ` (slipped ${st.move})` : '';
	return `${placeLabel(mdp, st.state)}, ${mdp.actions[st.action]} → ${placeLabel(mdp, st.next)}${slip}, r = ${formatNumber(st.reward)}`;
}

/** Q(s, a) as the slides write it: "Q(C, Right)", "Q((1,1), Up)". */
export function qName(mdp: Mdp, s: number, a: number): string {
	return `Q(${mdp.states[s]}, ${mdp.actions[a]})`;
}

/** The update as on slide 32: "0 + 0.5 [0 + 0.9 × 10 − 0]". */
export function updateText(mdp: Mdp, st: QStep): string {
	return `${formatNumber(st.old)} + ${formatNumber(st.alpha)} [${formatNumber(st.reward)} + ${formatNumber(mdp.gamma)} × ${inFormula(st.nextValue)} − ${inFormula(st.old)}]`;
}

/** "Q(C, Right) = 4.5", or "Q(A, Right) stays 0" when nothing changed. */
export function newValueText(mdp: Mdp, st: QStep): string {
	const name = qName(mdp, st.state, st.action);
	return st.value === st.old
		? `${name} stays ${formatNumber(st.value)}`
		: `${name} = ${formatNumber(st.value)}`;
}

export interface LogRow {
	step: QStep;
	experience: string;
	update: string;
	result: string;
	/** Nothing changed (gray on slide 32). */
	unchanged: boolean;
	current: boolean;
}

/**
 * The log up to step `index`: from the start of the previous episode to the current step,
 * at most `max` rows (the latest). `hidden` counts the earlier rows of that span left out.
 */
export function logRows(
	setup: QSetup,
	index: number,
	max = 24
): { rows: LogRow[]; hidden: number } {
	const { mdp, run } = setup;
	const i = Math.max(0, Math.min(index, run.steps.length));
	if (i === 0) return { rows: [], hidden: 0 };
	const current = run.steps[i - 1];
	const firstEpisode = Math.max(1, current.episode - 1);
	const from = run.episodes.find((e) => e.index === firstEpisode)?.first ?? 0;
	const span = run.steps.slice(from, i);
	const shown = span.slice(-max);
	return {
		rows: shown.map((st) => ({
			step: st,
			experience: experienceText(mdp, st),
			update: updateText(mdp, st),
			result: newValueText(mdp, st),
			unchanged: st.value === st.old,
			current: st.index === i - 1
		})),
		hidden: span.length - shown.length
	};
}

/** The ordinary states in order (the rows of the Q table). */
export function ordinary(mdp: Mdp): number[] {
	return mdp.states.flatMap((_, s) => (isExit(mdp, s) ? [] : [s]));
}

/**
 * Where the episode buttons go from step `index`: forward to the end of the current
 * episode (or of the next one when already there), back to the end of the previous one
 * (or to the start).
 */
export function episodeJump(run: QLearningRun, index: number, dir: 1 | -1): number {
	const ends = run.episodes.map((e) => e.last + 1);
	if (dir === 1) return ends.find((end) => end > index) ?? run.steps.length;
	for (let k = ends.length - 1; k >= 0; k--) if (ends[k] < index) return ends[k];
	return 0;
}

/** A policy in words: row by row for a grid world, square by square for the corridor. */
export function policyWords(
	mdp: Mdp,
	grid: GridMdp | null,
	policy: readonly (number | null)[]
): string {
	const word = (s: number) =>
		mdp.exits[s] !== null
			? `exit ${placeLabel(mdp, s)}`
			: policy[s] === null
				? '—'
				: mdp.actions[policy[s]!];
	if (!grid)
		return ordinary(mdp)
			.map((s) => `${mdp.states[s]}: ${word(s)}`)
			.join(', ');
	const { world } = grid;
	const rows: string[] = [];
	for (let r = 0; r < world.rows; r++) {
		const cells: string[] = [];
		for (let c = 0; c < world.columns; c++) {
			const s = grid.stateOf[r * world.columns + c];
			cells.push(s === null ? 'wall' : word(s));
		}
		rows.push(`Row ${world.rows - r}: ${cells.join(', ')}`);
	}
	return rows.join('; ');
}

/**
 * The sentence under the learned policy and value iteration's: where they differ, and how
 * many squares have no preference yet (every Q value equal, so no arrow).
 */
export function compareSummary(
	mdp: Mdp,
	learned: readonly (number | null)[],
	differs: readonly number[]
): string {
	const states = ordinary(mdp);
	const total = states.length;
	const undecided = states.filter((s) => learned[s] === null).length;
	if (total && undecided === total)
		return 'No square has a preference yet: all Q values are equal.';
	const parts: string[] = [];
	if (differs.length)
		parts.push(
			`The learned policy differs from value iteration’s at ${differs.map((s) => mdp.states[s]).join(', ')}`
		);
	else if (!undecided) parts.push('The learned policy matches value iteration’s in every square');
	else parts.push('Where the learned policy has an arrow, it matches value iteration’s');
	if (undecided)
		parts.push(
			`${undecided} of ${total} squares ${undecided === 1 ? 'has' : 'have'} no preference yet (all ${undecided === 1 ? 'its' : 'their'} Q values are equal)`
		);
	return `${parts.join('; ')}.`;
}
