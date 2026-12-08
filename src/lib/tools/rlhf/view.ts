/**
 * Pure helpers of the RLHF tool: the token-by-token episode of slide 44, GRPO groups as
 * text, and chart geometry (scales, ticks, paths) for the PPO and over-optimization plots.
 */

export const MAX_GROUP = 16;
export const MIN_GROUP = 2;

/** GRPO scores from text "10110101". */
export function parseScores(text: string): number[] {
	return [...text].map((c) => (c === '1' ? 1 : 0));
}

export function formatScores(scores: readonly number[]): string {
	return scores.map((x) => (x ? '1' : '0')).join('');
}

/** One answer's score flipped (1 ↔ 0). */
export function toggleScore(text: string, i: number): string {
	return [...text].map((c, j) => (j === i ? (c === '1' ? '0' : '1') : c)).join('');
}

/** The group with one answer more (scored 0) or less, kept within MIN_GROUP–MAX_GROUP. */
export function resizeGroup(text: string, delta: 1 | -1): string {
	if (delta === 1) return text.length >= MAX_GROUP ? text : `${text}0`;
	return text.length <= MIN_GROUP ? text : text.slice(0, -1);
}

// ------------------------------------------------------------------
// The episode of slide 44: an LLM writing one answer, token by token
// ------------------------------------------------------------------

/** Slide 52's problem and a correct answer, as words (each word stands for a token here). */
export const EPISODE_PROMPT = 'Solve: 3x + 5 = 20';
export const EPISODE_TOKENS = ['3x', '=', '15', ',', 'so', 'x', '=', '5'] as const;
export const EPISODE_KEY = '5';

export interface EpisodeStep {
	/** 0-based; the last step is the end of the episode. */
	index: number;
	/** The prompt plus the text written so far. */
	state: string;
	/** The token chosen next, or null at the end. */
	action: string | null;
	/** 0 until the answer is finished; then the checker's score. */
	reward: number;
	done: boolean;
}

/**
 * The episode: one step per token, then the end, where the checker compares the final
 * answer with the key and gives 1 or 0 (slide 51). Reward comes only at the end.
 */
export function episodeSteps(
	tokens: readonly string[] = EPISODE_TOKENS,
	key = EPISODE_KEY
): EpisodeStep[] {
	const steps: EpisodeStep[] = tokens.map((token, i) => ({
		index: i,
		state: [EPISODE_PROMPT, ...tokens.slice(0, i)].join(' '),
		action: token,
		reward: 0,
		done: false
	}));
	const answer = tokens[tokens.length - 1];
	steps.push({
		index: tokens.length,
		state: [EPISODE_PROMPT, ...tokens].join(' '),
		action: null,
		reward: answer === key ? 1 : 0,
		done: true
	});
	return steps;
}

export function describeEpisodeStep(steps: readonly EpisodeStep[], i: number): string {
	const st = steps[Math.max(0, Math.min(i, steps.length - 1))];
	if (st.done)
		return `End of the episode: the answer is finished. The checker compares the final answer with the key (${EPISODE_KEY}) and gives reward ${st.reward}: one score for the whole answer, so every token shares the credit.`;
	return `Step ${st.index + 1}: state = “${st.state}”. The policy (the LLM) gives a probability to every next token; the action is the token “${st.action}”. Reward so far: 0 (it comes only at the end).`;
}

// ------------------------------------------------------------------
// Charts
// ------------------------------------------------------------------

export interface Scale {
	(v: number): number;
	domain: [number, number];
	range: [number, number];
}

/** A linear map from [d0, d1] to [r0, r1]. */
export function linear(domain: [number, number], range: [number, number]): Scale {
	const [d0, d1] = domain;
	const [r0, r1] = range;
	const k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0);
	const f = ((v: number) => r0 + (v - d0) * k) as Scale;
	f.domain = domain;
	f.range = range;
	return f;
}

/** Ticks from `from` to `to` every `step` (rounded to 10 decimals). */
export function ticks(from: number, to: number, step: number): number[] {
	const n = Math.floor((to - from) / step + 1e-9);
	return Array.from({ length: n + 1 }, (_, i) => Number((from + i * step).toFixed(10)));
}

/** An SVG path through points: "M x y L x y …" with coordinates rounded to 0.1. */
export function linePath(points: readonly [number, number][]): string {
	return points
		.map(([x, y], i) => `${i ? 'L' : 'M'}${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`)
		.join(' ');
}

/** A tick step giving about `count` ticks over [lo, hi]: 1, 2 or 5 × 10ᵏ. */
export function niceStep(lo: number, hi: number, count = 5): number {
	const span = Math.abs(hi - lo) || 1;
	const raw = span / count;
	const p = 10 ** Math.floor(Math.log10(raw));
	const m = raw / p;
	return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

/** [lo, hi] widened to multiples of `step`. */
export function niceDomain(lo: number, hi: number, step: number): [number, number] {
	const a = Math.floor(lo / step + 1e-9) * step;
	const b = Math.ceil(hi / step - 1e-9) * step;
	return a === b ? [a - step, b + step] : [Number(a.toFixed(10)), Number(b.toFixed(10))];
}
