/**
 * Learning from preferences (Reinforcement Learning slides 46–48 and the backups 65–66):
 * the reward model's P(A beats B) = σ(r(A) − r(B)) and its loss, the RLHF objective
 * reward − β·KL, the KL divergence, and the DPO loss. Logarithms are natural.
 */

/** σ(x) = 1 / (1 + e^−x). */
export function sigmoid(x: number): number {
	if (x >= 0) return 1 / (1 + Math.exp(-x));
	const e = Math.exp(x);
	return e / (1 + e);
}

/** −log σ(x), computed stably. */
export function negLogSigmoid(x: number): number {
	return x >= 0 ? Math.log1p(Math.exp(-x)) : -x + Math.log1p(Math.exp(x));
}

/** The reward model's P(A beats B) = σ(r(A) − r(B)) (slide 46). */
export function preferenceProbability(rA: number, rB: number): number {
	return sigmoid(rA - rB);
}

/**
 * The reward model's loss on one human pick: cross-entropy −log σ(r(chosen) − r(rejected)).
 * Small when the chosen answer already scores higher.
 */
export function preferenceLoss(rChosen: number, rRejected: number): number {
	return negLogSigmoid(rChosen - rRejected);
}

/** The RLHF objective for one answer: reward − β · KL (slides 46, 65). */
export function rlhfObjective(reward: number, kl: number, beta: number): number {
	return reward - beta * kl;
}

/**
 * KL(p ‖ q) = Σ p log(p / q) over the outcomes (terms with p = 0 add 0; ∞ when q = 0 < p).
 * Both lists are normalized to sum to 1 first.
 */
export function klDivergence(p: readonly number[], q: readonly number[]): number {
	const sp = p.reduce((a, b) => a + b, 0);
	const sq = q.reduce((a, b) => a + b, 0);
	let kl = 0;
	for (let i = 0; i < p.length; i++) {
		const pi = p[i] / sp;
		const qi = q[i] / sq;
		if (pi === 0) continue;
		if (qi === 0) return Infinity;
		kl += pi * Math.log(pi / qi);
	}
	return kl;
}

export interface DpoInput {
	beta: number;
	/** log πθ(y_w|x) and log πref(y_w|x) of the preferred answer. */
	chosen: { policy: number; reference: number };
	/** log πθ(y_l|x) and log πref(y_l|x) of the rejected answer. */
	rejected: { policy: number; reference: number };
}

export interface DpoResult {
	/** β log [πθ(y_w|x) / πref(y_w|x)]: how much more likely the chosen answer became, scaled. */
	chosenReward: number;
	/** β log [πθ(y_l|x) / πref(y_l|x)]. */
	rejectedReward: number;
	/** The difference inside σ. */
	margin: number;
	/** σ(margin). */
	probability: number;
	/** −log σ(margin) (slide 66). */
	loss: number;
}

/** DPO's loss for one preference pair (slide 66). */
export function dpoLoss(input: DpoInput): DpoResult {
	const chosenReward = input.beta * (input.chosen.policy - input.chosen.reference);
	const rejectedReward = input.beta * (input.rejected.policy - input.rejected.reference);
	const margin = chosenReward - rejectedReward;
	return {
		chosenReward,
		rejectedReward,
		margin,
		probability: sigmoid(margin),
		loss: negLogSigmoid(margin)
	};
}

/**
 * The illustrative curves of slide 47 ("illustrative shape", hand-drawn, not data): the
 * reward model's score keeps rising as the policy is optimized harder against it, while
 * true quality rises, peaks, and falls. x runs from 0 to 10 on the slide.
 */
export function overOptimization(x: number): { proxy: number; quality: number } {
	return { proxy: x - 0.012 * x * x, quality: 1.6 * x - 0.28 * x * x };
}

/** Where the illustrative true-quality curve peaks: x = 1.6 / 0.56. */
export const QUALITY_PEAK = 1.6 / 0.56;
