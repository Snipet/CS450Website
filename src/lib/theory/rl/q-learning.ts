/**
 * Q-learning (Reinforcement Learning slides 31–32, 62): the agent does not know P or R; it
 * acts, sees the one next state that happened and the reward, and nudges its estimate:
 *
 *   Q(s,a) ← Q(s,a) + α [ r + γ maxₐ′ Q(s′,a′) − Q(s,a) ]
 *
 * SARSA (slide 62) uses the action a′ actually taken next instead of the max. The
 * environment samples outcomes from the MDP's transition model, which the agent never
 * reads. Conventions as in the slides' corridor (slide 32): r is the step reward of the
 * move, and an exit enters the target with its value ("C, Right → Goal (10), r = 0: target
 * 0 + 0.9 × 10"); the episode then ends.
 *
 * Behavior: ε-greedy (slide 30: with probability ε a random action, otherwise the best
 * Q value; ties among the best are broken at random, as the slide 32 notes say), or a fixed
 * action (slide 32's episodes walk Right). Every random draw comes from a seeded generator,
 * so a run is reproducible.
 */
import type { Diagnostic } from '../diagnostics';
import { argmaxAll, isExit, type Mdp } from './mdp';
import { pick, seededRandom } from './random';

export type UpdateRule = 'q-learning' | 'sarsa';
export type AlphaSchedule = 'constant' | 'visits';
export type ActionChoice = 'explore' | 'greedy' | 'tie' | 'fixed';

export const MAX_EPISODES = 2000;
export const MAX_EPISODE_STEPS = 500;
export const DEFAULT_EPISODE_STEPS = 100;
export const MAX_STEPS = 20_000;

export interface QLearningOptions {
	/** Learning rate α in (0, 1] (the starting α under the 'visits' schedule is 1). */
	alpha: number;
	/** 'constant' (default) or 'visits': α = 1 / N(s, a), the number of times a was taken in s. */
	alphaSchedule?: AlphaSchedule;
	/** Exploration rate ε in [0, 1]. */
	epsilon: number;
	episodes: number;
	seed: number;
	/** Default 'q-learning'. */
	rule?: UpdateRule;
	/** Take this action every step instead of acting ε-greedily (slide 32 walks Right). */
	fixedAction?: number | null;
	/** Steps after which an episode is cut off (default 100). */
	maxEpisodeSteps?: number;
	/** Total steps over all episodes (default and cap MAX_STEPS). */
	maxSteps?: number;
	/** Every Q value before learning (default 0, slide 32: "all Q start at 0"). */
	initialQ?: number;
}

export interface QStep {
	/** 0-based index in the run. */
	index: number;
	/** 1-based episode number. */
	episode: number;
	/** 1-based step within the episode. */
	t: number;
	state: number;
	action: number;
	choice: ActionChoice;
	/** The move actually made (the intended one or a slip). */
	move: string;
	next: number;
	reward: number;
	/** Whether s′ is an exit (the episode ends). */
	terminal: boolean;
	/** SARSA: the next action a′ (null at an exit). Q-learning: null. */
	nextAction: number | null;
	/** Q(s, a) before the update. */
	old: number;
	/** maxₐ′ Q(s′, a′) (Q-learning), Q(s′, a′) (SARSA), or the exit value of s′. */
	nextValue: number;
	/** r + γ · nextValue. */
	target: number;
	/** target − old: the temporal-difference error. */
	tdError: number;
	alpha: number;
	/** Q(s, a) after the update. */
	value: number;
}

export interface EpisodeInfo {
	/** 1-based. */
	index: number;
	/** Indices of its first and last steps. */
	first: number;
	last: number;
	/** The exit it ended in, or null when it was cut off. */
	exit: number | null;
	/** Sum of the rewards collected plus the exit value reached (undiscounted). */
	total: number;
}

export interface QLearningRun {
	steps: QStep[];
	episodes: EpisodeInfo[];
	/** Q after the last step ([state][action]; exits have empty rows). */
	final: number[][];
	/** Whether the run stopped at MAX_STEPS before finishing its episodes. */
	truncated: boolean;
	options: Required<Omit<QLearningOptions, 'fixedAction'>> & { fixedAction: number | null };
	diagnostics: Diagnostic[];
}

/** A Q table with every value `q0` (exits have empty rows). */
export function initialQ(mdp: Mdp, q0 = 0): number[][] {
	return mdp.states.map((_, s) => (isExit(mdp, s) ? [] : mdp.actions.map(() => q0)));
}

/** maxₐ Q(s, a), or the exit value of an exit. */
export function stateValue(mdp: Mdp, q: readonly (readonly number[])[], s: number): number {
	const exit = mdp.exits[s];
	return exit !== null ? exit : Math.max(...q[s]);
}

/** V(s) = maxₐ Q(s, a) for every state. */
export function valuesFromQ(mdp: Mdp, q: readonly (readonly number[])[]): number[] {
	return mdp.states.map((_, s) => stateValue(mdp, q, s));
}

/** The greedy policy of a Q table (ties to the first action in order). */
export function policyFromQ(mdp: Mdp, q: readonly (readonly number[])[]): (number | null)[] {
	return mdp.states.map((_, s) => (isExit(mdp, s) ? null : argmaxAll(q[s])[0]));
}

/**
 * One update, the slide 31 rule: returns the target, the TD error and the new value.
 * `nextValue` is maxₐ′ Q(s′,a′) (or Q(s′,a′) for SARSA, or the exit value).
 */
export function qUpdate(
	old: number,
	reward: number,
	nextValue: number,
	alpha: number,
	gamma: number
): { target: number; tdError: number; value: number } {
	const target = reward + gamma * nextValue;
	const tdError = target - old;
	return { target, tdError, value: old + alpha * tdError };
}

const clamp = (x: number, lo: number, hi: number) =>
	Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : lo;

export function runQLearning(mdp: Mdp, options: QLearningOptions): QLearningRun {
	const diagnostics: Diagnostic[] = [];
	const opts = {
		alpha: clamp(options.alpha, 0, 1),
		alphaSchedule: options.alphaSchedule ?? 'constant',
		epsilon: clamp(options.epsilon, 0, 1),
		episodes: Math.round(clamp(options.episodes, 1, MAX_EPISODES)),
		seed: Math.round(clamp(options.seed, 0, 2 ** 31)),
		rule: options.rule ?? 'q-learning',
		fixedAction: options.fixedAction ?? null,
		maxEpisodeSteps: Math.round(
			clamp(options.maxEpisodeSteps ?? DEFAULT_EPISODE_STEPS, 1, MAX_EPISODE_STEPS)
		),
		maxSteps: Math.round(clamp(options.maxSteps ?? MAX_STEPS, 1, MAX_STEPS)),
		initialQ: clamp(options.initialQ ?? 0, -1e6, 1e6)
	} satisfies QLearningRun['options'];
	if (opts.alpha === 0 && opts.alphaSchedule === 'constant')
		diagnostics.push({ severity: 'warning', message: 'With α = 0 nothing is learned.' });
	const random = seededRandom(opts.seed);
	const q = initialQ(mdp, opts.initialQ);
	const visits = mdp.states.map((_, s) => (isExit(mdp, s) ? [] : mdp.actions.map(() => 0)));
	const steps: QStep[] = [];
	const episodes: EpisodeInfo[] = [];
	let truncated = false;
	/** The episode the step limit stopped part-way (it was not cut off by its own limit). */
	let interrupted: EpisodeInfo | null = null;

	const choose = (s: number): { action: number; choice: ActionChoice } => {
		if (opts.fixedAction !== null) return { action: opts.fixedAction, choice: 'fixed' };
		if (random() < opts.epsilon)
			return { action: Math.floor(random() * mdp.actions.length), choice: 'explore' };
		const best = argmaxAll(q[s], 0);
		if (best.length === 1) return { action: best[0], choice: 'greedy' };
		return { action: best[Math.floor(random() * best.length)], choice: 'tie' };
	};

	for (let e = 1; e <= opts.episodes && !truncated; e++) {
		let s = mdp.start;
		if (isExit(mdp, s)) break;
		let chosen = choose(s);
		let total = 0;
		const first = steps.length;
		let exit: number | null = null;
		for (let t = 1; t <= opts.maxEpisodeSteps; t++) {
			if (steps.length >= opts.maxSteps) {
				truncated = true;
				break;
			}
			const { action, choice } = chosen;
			const outcomes = mdp.outcomes[s][action];
			const o =
				outcomes[
					pick(
						outcomes.map((x) => x.probability),
						random()
					)
				];
			const next = o.to;
			const reward = mdp.stepReward;
			const terminal = isExit(mdp, next);
			let nextAction: number | null = null;
			let nextValue: number;
			if (terminal) nextValue = mdp.exits[next]!;
			else if (opts.rule === 'sarsa') {
				chosen = choose(next);
				nextAction = chosen.action;
				nextValue = q[next][nextAction];
			} else nextValue = Math.max(...q[next]);
			visits[s][action]++;
			const alpha = opts.alphaSchedule === 'visits' ? 1 / visits[s][action] : opts.alpha;
			const old = q[s][action];
			const u = qUpdate(old, reward, nextValue, alpha, mdp.gamma);
			q[s][action] = u.value;
			steps.push({
				index: steps.length,
				episode: e,
				t,
				state: s,
				action,
				choice,
				move: o.move,
				next,
				reward,
				terminal,
				nextAction,
				old,
				nextValue,
				target: u.target,
				tdError: u.tdError,
				alpha,
				value: u.value
			});
			total += reward;
			if (terminal) {
				exit = next;
				total += mdp.exits[next]!;
				break;
			}
			s = next;
			if (opts.rule === 'q-learning') chosen = choose(s);
		}
		if (steps.length > first) {
			const info = { index: e, first, last: steps.length - 1, exit, total };
			episodes.push(info);
			if (truncated) interrupted = info;
		}
	}
	if (truncated)
		diagnostics.push({
			severity: 'warning',
			message: interrupted
				? `Stopped after ${opts.maxSteps.toLocaleString('en-US')} steps (the limit for a run), in episode ${interrupted.index} of ${opts.episodes}.`
				: `Stopped after ${opts.maxSteps.toLocaleString('en-US')} steps (the limit for a run), after episode ${episodes.length} of ${opts.episodes}.`
		});
	const cut = episodes.filter((x) => x.exit === null && x !== interrupted).length;
	if (cut)
		diagnostics.push({
			severity: 'info',
			message: `${cut} episode${cut === 1 ? ' was' : 's were'} cut off after ${opts.maxEpisodeSteps} steps without reaching an exit.`
		});
	return { steps, episodes, final: q, truncated, options: opts, diagnostics };
}

/**
 * The Q table and the visit counts N(s, a) after the steps up to and including `upTo`
 * (−1: before the first step), replayed from the run.
 */
export function qTableAt(
	mdp: Mdp,
	run: QLearningRun,
	upTo: number
): { q: number[][]; visits: number[][] } {
	const q = initialQ(mdp, run.options.initialQ);
	const visits = mdp.states.map((_, s) => (isExit(mdp, s) ? [] : mdp.actions.map(() => 0)));
	const last = Math.min(upTo, run.steps.length - 1);
	for (let i = 0; i <= last; i++) {
		const st = run.steps[i];
		q[st.state][st.action] = st.value;
		visits[st.state][st.action]++;
	}
	return { q, visits };
}

/** The episode that contains step `index`. */
export function episodeAt(run: QLearningRun, index: number): EpisodeInfo | undefined {
	return run.episodes.find((e) => index >= e.first && index <= e.last);
}

/** One experience (s, a, r, s′) given in advance rather than sampled (slide 32's rows). */
export interface GivenExperience {
	state: number;
	action: number;
	next: number;
	/** The direction actually moved (a slip); default: the action's name. */
	move?: string;
	/** r; default: the MDP's step reward. */
	reward?: number;
}

/**
 * Q-learning updates (slide 31) for a given list of experiences, in order, as slide 32
 * works them by hand: each experience reads the table as the earlier ones left it. An
 * experience whose s′ is an exit uses the exit's value in the target and ends its episode;
 * the next experience starts a new episode. `initial` is the table before the first
 * experience (default: every Q at 0). Experiences that do not fit the MDP (an exit or an
 * index out of range as s, an action out of range) are programming errors and throw.
 */
export function replayExperiences(
	mdp: Mdp,
	experiences: readonly GivenExperience[],
	options: { alpha: number; initial?: readonly (readonly number[])[] }
): { steps: QStep[]; final: number[][] } {
	const q = options.initial ? options.initial.map((row) => [...row]) : initialQ(mdp);
	const n = mdp.states.length;
	const steps: QStep[] = [];
	let episode = 1;
	let t = 0;
	for (const x of experiences) {
		if (x.state < 0 || x.state >= n || isExit(mdp, x.state))
			throw new RangeError(`Experience from ${x.state}: not an ordinary state.`);
		if (x.action < 0 || x.action >= mdp.actions.length)
			throw new RangeError(`Action ${x.action} out of range.`);
		if (x.next < 0 || x.next >= n) throw new RangeError(`Next state ${x.next} out of range.`);
		t++;
		const reward = x.reward ?? mdp.stepReward;
		const terminal = isExit(mdp, x.next);
		const nextValue = stateValue(mdp, q, x.next);
		const old = q[x.state][x.action];
		const u = qUpdate(old, reward, nextValue, options.alpha, mdp.gamma);
		q[x.state][x.action] = u.value;
		steps.push({
			index: steps.length,
			episode,
			t,
			state: x.state,
			action: x.action,
			choice: 'fixed',
			move: x.move ?? mdp.actions[x.action],
			next: x.next,
			reward,
			terminal,
			nextAction: null,
			old,
			nextValue,
			target: u.target,
			tdError: u.tdError,
			alpha: options.alpha,
			value: u.value
		});
		if (terminal) {
			episode++;
			t = 0;
		}
	}
	return { steps, final: q };
}

/**
 * P(each action) when acting ε-greedily on one state's Q values (slide 30): a random action
 * (each of the n actions, the best included) with probability ε, otherwise the best one;
 * the best actions (exact ties) share 1 − ε equally. So the best action gets 1 − ε + ε/n.
 */
export function epsilonGreedyActionProbabilities(
	values: readonly number[],
	epsilon: number
): number[] {
	const n = values.length;
	if (!n) return [];
	const best = argmaxAll(values, 0);
	return values.map((_, a) => epsilon / n + (best.includes(a) ? (1 - epsilon) / best.length : 0));
}
