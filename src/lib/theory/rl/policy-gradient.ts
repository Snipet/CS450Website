/**
 * Policy-gradient arithmetic from Reinforcement Learning slides 37–39, 42, 52 and the
 * backups 64–66: baselines and advantages, PPO's clipped objective, and GRPO's group
 * advantages.
 */

/** "Better than usual?": the return minus a baseline, G − b (slide 37). */
export function baselineAdvantage(G: number, b: number): number {
	return G - b;
}

/** The one-step advantage estimate A ≈ r + γV(s′) − V(s): the TD error (slide 37). */
export function tdAdvantage(r: number, gamma: number, vNext: number, v: number): number {
	return r + gamma * vNext - v;
}

/** What a policy-gradient step does to the action's probability for an advantage. */
export function pushDirection(advantage: number): 'up' | 'down' | 'none' {
	return advantage > 0 ? 'up' : advantage < 0 ? 'down' : 'none';
}

export const clip = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

export interface ClipPoint {
	ratio: number;
	/** r · A. */
	unclipped: number;
	/** clip(r, 1 − ε, 1 + ε) · A. */
	clipped: number;
	/** min(r·A, clip(r, 1−ε, 1+ε)·A): PPO's objective for one action (slide 65). */
	objective: number;
	/**
	 * Whether the objective is flat in r here (no gradient, "stop pushing"): the clipped term
	 * is the smaller one and r is outside [1 − ε, 1 + ε].
	 */
	flat: boolean;
}

/**
 * PPO's clipped objective at one ratio r = πnew(a|s) / πold(a|s) (slides 42, 65):
 * min(r·A, clip(r, 1−ε, 1+ε)·A).
 */
export function ppoClip(ratio: number, advantage: number, epsilon: number): ClipPoint {
	const lo = 1 - epsilon;
	const hi = 1 + epsilon;
	const unclipped = ratio * advantage;
	const clipped = clip(ratio, lo, hi) * advantage;
	const objective = Math.min(unclipped, clipped);
	const outside = ratio < lo || ratio > hi;
	const flat = advantage === 0 || (outside && clipped < unclipped);
	return { ratio, unclipped, clipped, objective, flat };
}

/**
 * The objective at evenly spaced ratios, like slide 42's plots (0.4 to 1.8 in steps of
 * 0.05). Ratios are rounded to 10 decimals so the grid is exact.
 */
export function ppoCurve(
	advantage: number,
	epsilon: number,
	from = 0.4,
	to = 1.8,
	step = 0.05
): ClipPoint[] {
	const n = Math.round((to - from) / step);
	return Array.from({ length: n + 1 }, (_, i) =>
		ppoClip(Number((from + i * step).toFixed(10)), advantage, epsilon)
	);
}

export type Spread = 'population' | 'sample';

export interface GroupAdvantages {
	mean: number;
	/** The spread used to divide: population (÷ G) or sample (÷ (G − 1)) standard deviation. */
	std: number;
	/** score − mean, the baseline idea (slide 52: +0.375, −0.625). */
	centered: number[];
	/** (score − mean) / std; all 0 when every score is the same. */
	advantages: number[];
	/** Whether every score is the same: nothing to learn from this problem. */
	allEqual: boolean;
}

/**
 * GRPO's advantage for each answer of a group (slide 66):
 * Âᵢ = (rᵢ − mean(r₁…r_G)) / std(r₁…r_G). The slides do not say which standard deviation;
 * the default is the population one (divide by G).
 */
export function groupAdvantages(
	scores: readonly number[],
	spread: Spread = 'population'
): GroupAdvantages {
	const n = scores.length;
	const mean = n ? scores.reduce((a, b) => a + b, 0) / n : 0;
	const centered = scores.map((x) => x - mean);
	const squares = centered.reduce((a, c) => a + c * c, 0);
	const divisor = spread === 'sample' ? n - 1 : n;
	const std = divisor > 0 ? Math.sqrt(squares / divisor) : 0;
	const allEqual = scores.every((x) => x === scores[0]);
	const advantages = centered.map((c) => (allEqual || std === 0 ? 0 : c / std));
	return { mean, std, centered, advantages, allEqual };
}
