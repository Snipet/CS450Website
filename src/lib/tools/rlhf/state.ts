/**
 * The RLHF tool's URL state: the inputs of each calculator (reward model, KL penalty,
 * over-optimization, baselines and advantages, PPO clipping, GRPO group, DPO) and the step
 * of the token-by-token episode. A link carrying LinkStates['rlhf'] is accepted: `{ preset }`
 * opens that preset and the other fields override it.
 */
import { MAX_GROUP, MIN_GROUP } from './view';
import type { LinkStates } from '$lib/tools/links';

export type Spread = 'population' | 'sample';
export type Pick = 'A' | 'B';

export const LIMIT = 1000;
export const MAX_BETA = 10;
export const MAX_RATIO = 3;
export const MAX_LOGP = 200;

export interface RlhfState {
	/** Reward model scores of two answers, and the answer the person picked. */
	rA: number;
	rB: number;
	pick: Pick;
	/** RLHF objective: reward-model score, KL to the reference, β. */
	reward: number;
	kl: number;
	beta: number;
	/** Illustrative optimization pressure for slide 47's chart (0–10). */
	pressure: number;
	/** Baseline: return G and baseline b. */
	G: number;
	b: number;
	/** One-step advantage: r, γ, V(s′), V(s). */
	r: number;
	gamma: number;
	vNext: number;
	v: number;
	/** PPO: ratio πnew/πold, advantage A, clip ε. */
	ratio: number;
	advantage: number;
	epsilon: number;
	/** GRPO: one 0/1 score per answer ("10110101"), and the spread used to divide. */
	scores: string;
	spread: Spread;
	/** DPO: β and the log-probabilities of the chosen and rejected answers. */
	dpoBeta: number;
	chosenPolicy: number;
	chosenRef: number;
	rejectedPolicy: number;
	rejectedRef: number;
	/** Step of the token-by-token episode. */
	step: number;
}

export type SavedRlhfState = LinkStates['rlhf'] & Partial<RlhfState>;

export function defaultRlhfState(): RlhfState {
	return {
		rA: 1.5,
		rB: 0.5,
		pick: 'A',
		reward: 2,
		kl: 0.5,
		beta: 0.1,
		pressure: 2,
		G: 7,
		b: 10,
		r: 1,
		gamma: 1,
		vNext: 6,
		v: 5,
		ratio: 1.5,
		advantage: 1,
		epsilon: 0.2,
		scores: '10110101',
		spread: 'population',
		dpoBeta: 0.1,
		chosenPolicy: -12,
		chosenRef: -14,
		rejectedPolicy: -15,
		rejectedRef: -13,
		step: 0
	};
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumberIn = (v: unknown, min: number, max: number): v is number =>
	typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const range = (min: number, max: number) => (v: unknown) => isNumberIn(v, min, max);

/** Whether text is a GRPO group: MIN_GROUP to MAX_GROUP characters, each 0 or 1. */
export const isScores = (v: unknown): v is string =>
	typeof v === 'string' && v.length >= MIN_GROUP && v.length <= MAX_GROUP && /^[01]+$/.test(v);

export function isSavedRlhfState(value: unknown): value is SavedRlhfState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && x.length <= 64],
		['rA', range(-LIMIT, LIMIT)],
		['rB', range(-LIMIT, LIMIT)],
		['pick', (x) => x === 'A' || x === 'B'],
		['reward', range(-LIMIT, LIMIT)],
		['kl', range(0, LIMIT)],
		['beta', range(0, MAX_BETA)],
		['pressure', range(0, 10)],
		['G', range(-LIMIT, LIMIT)],
		['b', range(-LIMIT, LIMIT)],
		['r', range(-LIMIT, LIMIT)],
		['gamma', range(0, 1)],
		['vNext', range(-LIMIT, LIMIT)],
		['v', range(-LIMIT, LIMIT)],
		['ratio', range(0, MAX_RATIO)],
		['advantage', range(-LIMIT, LIMIT)],
		['epsilon', range(0, 1)],
		['scores', isScores],
		['spread', (x) => x === 'population' || x === 'sample'],
		['dpoBeta', range(0, MAX_BETA)],
		['chosenPolicy', range(-MAX_LOGP, 0)],
		['chosenRef', range(-MAX_LOGP, 0)],
		['rejectedPolicy', range(-MAX_LOGP, 0)],
		['rejectedRef', range(-MAX_LOGP, 0)],
		['step', (x) => typeof x === 'number' && Number.isInteger(x) && x >= 0]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

export function completeRlhfState(saved: SavedRlhfState, base = defaultRlhfState()): RlhfState {
	const s: RlhfState = { ...base };
	for (const key of Object.keys(base) as (keyof RlhfState)[]) {
		const v = saved[key];
		if (v !== undefined) (s as unknown as Record<string, unknown>)[key] = v;
	}
	return s;
}
