/**
 * The MDP tool's URL state: the grid world (grid text), its numbers (step reward, γ, the
 * chance of moving as intended), the algorithm and the starting policy for policy
 * iteration, the step and the inspected square, and the inputs of the corridor, game show
 * and discounting panels. A link carrying LinkStates['mdp'] is accepted: `{ preset }`
 * opens that preset, and the other fields override it.
 */
import { hasErrors } from '$lib/theory/diagnostics';
import {
	FOUR_BY_THREE_SETTINGS,
	FOUR_BY_THREE_TEXT,
	MAX_COLUMNS,
	MAX_CORRIDOR,
	MAX_PRIZE,
	MAX_QUESTIONS,
	MAX_ROWS,
	MIN_CORRIDOR,
	SLIDE_CORRIDOR,
	SLIDE_GAME_SHOW,
	parseGridWorld
} from '$lib/theory/rl';
import type { LinkStates } from '$lib/tools/links';

export type MdpAlgorithm = 'vi' | 'pi';
export const ALGORITHMS: readonly MdpAlgorithm[] = ['vi', 'pi'];

/** The parts of the page a preset or a link opens. */
export type MdpPanel = NonNullable<LinkStates['mdp']['panel']>;
export const PANELS: readonly MdpPanel[] = ['world', 'corridor', 'show', 'discount'];

export const MAX_STEP_REWARD = 10;
export const MAX_GOAL = 100;
export const MAX_DISCOUNT_K = 1000;
/** Longest reward sequence text kept in the hash (longer text is cut when saved). */
export const MAX_TEXT = 600;
/** A step index past every run's end: presets use it to open on the last step. */
export const LAST_STEP = 1_000_000;

/** The 4×3 world's optimal policy (slide 8), as policy text. */
export const OPTIMAL_POLICY = 'RRR.UU.ULLL';
/** Slide 14's "shortcut": along the bottom, up past −1. */
export const SHORTCUT_POLICY = 'RRR.UU.RRUL';
/** Slide 13 notes: "go Up everywhere, Right along the top row". */
export const UP_POLICY = 'RRR.UU.UUUU';

export interface MdpToolState {
	/** Grid text (formatGridWorld). */
	world: string;
	stepReward: number;
	gamma: number;
	/** Chance of moving as intended; each side gets half the rest. */
	forward: number;
	algorithm: MdpAlgorithm;
	/** Policy iteration's starting policy (formatPolicy text); '' for Up everywhere. */
	policy: string;
	step: number;
	/** The inspected square, "(3,3)". */
	square: string;
	corridorSquares: number;
	corridorGoal: number;
	corridorGamma: number;
	corridorReward: number;
	/** Game show prizes and chances of answering correctly (same length). */
	prizes: number[];
	chances: number[];
	discountGamma: number;
	/** Steps away for "worth of a reward k steps away". */
	discountK: number;
	/** A reward sequence for G = r₁ + γ r₂ + …. */
	rewards: string;
}

export type SavedMdpState = LinkStates['mdp'] & Partial<MdpToolState>;

export function defaultMdpState(): MdpToolState {
	return {
		world: FOUR_BY_THREE_TEXT,
		stepReward: FOUR_BY_THREE_SETTINGS.stepReward,
		gamma: FOUR_BY_THREE_SETTINGS.gamma,
		forward: FOUR_BY_THREE_SETTINGS.forward,
		algorithm: 'vi',
		policy: SHORTCUT_POLICY,
		step: 0,
		square: '(3,3)',
		corridorSquares: SLIDE_CORRIDOR.squares,
		corridorGoal: SLIDE_CORRIDOR.goal,
		corridorGamma: SLIDE_CORRIDOR.gamma,
		corridorReward: SLIDE_CORRIDOR.stepReward,
		prizes: SLIDE_GAME_SHOW.map((q) => q.prize),
		chances: SLIDE_GAME_SHOW.map((q) => q.p),
		discountGamma: 0.9,
		discountK: 10,
		rewards: '0, 0, 10'
	};
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumberIn = (v: unknown, min: number, max: number): v is number =>
	typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const isIntIn = (v: unknown, min: number, max: number): v is number =>
	isNumberIn(v, min, max) && Number.isInteger(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.length <= MAX_TEXT;

export const isAlgorithm = (v: unknown): v is MdpAlgorithm =>
	(ALGORITHMS as readonly unknown[]).includes(v);

/** Whether grid text parses without errors (which includes the length cap, MAX_GRID_TEXT). */
export function isValidWorld(v: unknown): v is string {
	return typeof v === 'string' && !hasErrors(parseGridWorld(v).diagnostics);
}

const isPolicyText = (v: unknown): v is string =>
	typeof v === 'string' && v.length <= MAX_COLUMNS * MAX_ROWS && /^[UDLRudlr.]*$/.test(v);
const isSquare = (v: unknown): v is string => typeof v === 'string' && /^\(\d,\d\)$/.test(v);
const isNumberList = (max: number) => (v: unknown) =>
	Array.isArray(v) &&
	v.length >= 1 &&
	v.length <= MAX_QUESTIONS &&
	v.every((x) => isNumberIn(x, 0, max));

/** Accepts saved state whose fields, when present, have the right types and ranges. */
export function isSavedMdpState(value: unknown): value is SavedMdpState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && x.length <= 64],
		['panel', (x) => (PANELS as readonly unknown[]).includes(x)],
		['world', isValidWorld],
		['stepReward', (x) => isNumberIn(x, -MAX_STEP_REWARD, MAX_STEP_REWARD)],
		['gamma', (x) => isNumberIn(x, 0, 1)],
		['forward', (x) => isNumberIn(x, 0, 1)],
		['algorithm', isAlgorithm],
		['policy', isPolicyText],
		['step', (x) => isIntIn(x, 0, Number.MAX_SAFE_INTEGER)],
		['square', isSquare],
		['corridorSquares', (x) => isIntIn(x, MIN_CORRIDOR, MAX_CORRIDOR)],
		['corridorGoal', (x) => isNumberIn(x, -MAX_GOAL, MAX_GOAL)],
		['corridorGamma', (x) => isNumberIn(x, 0, 1)],
		['corridorReward', (x) => isNumberIn(x, -MAX_STEP_REWARD, MAX_STEP_REWARD)],
		['prizes', isNumberList(MAX_PRIZE)],
		['chances', isNumberList(1)],
		['discountGamma', (x) => isNumberIn(x, 0, 1)],
		['discountK', (x) => isIntIn(x, 0, MAX_DISCOUNT_K)],
		['rewards', isText]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

/**
 * Saved state with defaults for missing fields. `base` is the state a `preset` link
 * opens (the preset applied to the defaults); the saved fields override it. Game show
 * lists of different lengths are cut to the shorter one.
 */
export function completeMdpState(saved: SavedMdpState, base = defaultMdpState()): MdpToolState {
	const s: MdpToolState = { ...base };
	for (const key of Object.keys(base) as (keyof MdpToolState)[]) {
		const v = saved[key];
		if (v !== undefined) (s as unknown as Record<string, unknown>)[key] = v;
	}
	const n = Math.min(s.prizes.length, s.chances.length);
	s.prizes = s.prizes.slice(0, n);
	s.chances = s.chances.slice(0, n);
	return s;
}
