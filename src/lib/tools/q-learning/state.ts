/**
 * The Q-learning tool's URL state: the problem (the corridor of slide 32 or a grid world),
 * its numbers, the learner's settings (rule, α and its schedule, ε, how actions are chosen,
 * episodes, seed), the step and the inspected square, and the slot machines of slide 30.
 * A link carrying LinkStates['q-learning'] is accepted: `{ preset }` opens that preset and
 * the other fields override it.
 */
import { hasErrors } from '$lib/theory/diagnostics';
import {
	FOUR_BY_THREE_TEXT,
	MAX_BANDIT_PLAYS,
	MAX_CORRIDOR,
	MAX_EPISODES,
	MIN_CORRIDOR,
	SLIDE_CORRIDOR,
	SLIDE_MACHINES,
	parseGridWorld,
	type AlphaSchedule,
	type UpdateRule
} from '$lib/theory/rl';
import type { LinkStates } from '$lib/tools/links';

export type Problem = 'corridor' | 'grid';
/** How actions are chosen: ε-greedy, or always Right (slide 32's episodes). */
export type Behavior = 'epsilon-greedy' | 'right';

export const PROBLEMS: readonly Problem[] = ['corridor', 'grid'];
export const BEHAVIORS: readonly Behavior[] = ['epsilon-greedy', 'right'];
export const RULES: readonly UpdateRule[] = ['q-learning', 'sarsa'];
export const SCHEDULES: readonly AlphaSchedule[] = ['constant', 'visits'];

export const MAX_STEP_REWARD = 10;
export const MAX_GOAL = 100;
export const MAX_SEED = 99_999;
export const MACHINES = 3;

export interface QToolState {
	problem: Problem;
	/** Grid text for the grid world. */
	world: string;
	stepReward: number;
	gamma: number;
	forward: number;
	corridorSquares: number;
	corridorGoal: number;
	corridorGamma: number;
	rule: UpdateRule;
	behavior: Behavior;
	alpha: number;
	schedule: AlphaSchedule;
	epsilon: number;
	episodes: number;
	seed: number;
	/** Index into the run: 0 before the first experience, i after the i-th. */
	step: number;
	/** The square whose Q values are detailed, e.g. "(1,1)" or "A". */
	square: string;
	/** Slot machines: average so far and plays (slide 30), and their true chances to pay 1. */
	averages: number[];
	plays: number[];
	chances: number[];
	banditEpsilon: number;
	banditPlays: number;
	banditSeed: number;
}

export type SavedQState = LinkStates['q-learning'] & Partial<QToolState>;

export function defaultQState(): QToolState {
	return {
		problem: 'corridor',
		world: FOUR_BY_THREE_TEXT,
		stepReward: -0.04,
		gamma: 1,
		forward: 0.8,
		corridorSquares: SLIDE_CORRIDOR.squares,
		corridorGoal: SLIDE_CORRIDOR.goal,
		corridorGamma: SLIDE_CORRIDOR.gamma,
		rule: 'q-learning',
		behavior: 'right',
		alpha: 0.5,
		schedule: 'constant',
		epsilon: 0.1,
		episodes: 3,
		seed: 1,
		step: 0,
		square: 'C',
		averages: SLIDE_MACHINES.map((m) => m.average),
		plays: SLIDE_MACHINES.map((m) => m.plays),
		chances: SLIDE_MACHINES.map((m) => m.average),
		banditEpsilon: 0.1,
		banditPlays: 100,
		banditSeed: 1
	};
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumberIn = (v: unknown, min: number, max: number): v is number =>
	typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const isIntIn = (v: unknown, min: number, max: number): v is number =>
	isNumberIn(v, min, max) && Number.isInteger(v);
const oneOf =
	<T>(list: readonly T[]) =>
	(v: unknown): v is T =>
		(list as readonly unknown[]).includes(v);
const triple = (ok: (x: unknown) => boolean) => (v: unknown) =>
	Array.isArray(v) && v.length === MACHINES && v.every(ok);

/** Whether grid text parses without errors (which includes the length cap, MAX_GRID_TEXT). */
export function isValidWorld(v: unknown): v is string {
	return typeof v === 'string' && !hasErrors(parseGridWorld(v).diagnostics);
}

export function isSavedQState(value: unknown): value is SavedQState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && x.length <= 64],
		['problem', oneOf(PROBLEMS)],
		['world', isValidWorld],
		['stepReward', (x) => isNumberIn(x, -MAX_STEP_REWARD, MAX_STEP_REWARD)],
		['gamma', (x) => isNumberIn(x, 0, 1)],
		['forward', (x) => isNumberIn(x, 0, 1)],
		['corridorSquares', (x) => isIntIn(x, MIN_CORRIDOR, MAX_CORRIDOR)],
		['corridorGoal', (x) => isNumberIn(x, -MAX_GOAL, MAX_GOAL)],
		['corridorGamma', (x) => isNumberIn(x, 0, 1)],
		['rule', oneOf(RULES)],
		['behavior', oneOf(BEHAVIORS)],
		['alpha', (x) => isNumberIn(x, 0, 1)],
		['schedule', oneOf(SCHEDULES)],
		['epsilon', (x) => isNumberIn(x, 0, 1)],
		['episodes', (x) => isIntIn(x, 1, MAX_EPISODES)],
		['seed', (x) => isIntIn(x, 0, MAX_SEED)],
		['step', (x) => isIntIn(x, 0, Number.MAX_SAFE_INTEGER)],
		['square', (x) => typeof x === 'string' && x.length <= 8],
		['averages', triple((x) => isNumberIn(x, 0, 1))],
		['plays', triple((x) => isIntIn(x, 0, 1000))],
		['chances', triple((x) => isNumberIn(x, 0, 1))],
		['banditEpsilon', (x) => isNumberIn(x, 0, 1)],
		['banditPlays', (x) => isIntIn(x, 1, MAX_BANDIT_PLAYS)],
		['banditSeed', (x) => isIntIn(x, 0, MAX_SEED)]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

/** Saved state over `base` (the defaults, or the preset a link names). */
export function completeQState(saved: SavedQState, base = defaultQState()): QToolState {
	const s: QToolState = { ...base };
	for (const key of Object.keys(base) as (keyof QToolState)[]) {
		const v = saved[key];
		if (v !== undefined) (s as unknown as Record<string, unknown>)[key] = v;
	}
	return s;
}
