/**
 * Return and discounting (Reinforcement Learning slide 12):
 *
 *   G = r₁ + γ r₂ + γ² r₃ + …
 *
 * A reward k steps away counts γᵏ as much; +1 every step forever totals 1/(1 − γ)
 * (S − γS = 1), which is also the rough planning horizon in steps.
 */
import type { Diagnostic } from '../diagnostics';

/** γᵏ: the worth of a reward k steps away (0⁰ = 1). */
export function discountWeight(gamma: number, k: number): number {
	return k === 0 ? 1 : gamma ** k;
}

/** 1 + γ + γ² + … = 1/(1 − γ): the total of +1 every step forever (∞ for γ = 1). */
export function foreverTotal(gamma: number): number {
	return gamma >= 1 ? Infinity : 1 / (1 - gamma);
}

export interface ReturnTerm {
	/** The step's reward is r_{k+1}; it is multiplied by γᵏ. */
	k: number;
	reward: number;
	weight: number;
	value: number;
}

/** G = Σₖ γᵏ r_{k+1}, term by term. */
export function discountedReturn(
	rewards: readonly number[],
	gamma: number
): { terms: ReturnTerm[]; total: number } {
	const terms = rewards.map((reward, k) => {
		const weight = discountWeight(gamma, k);
		return { k, reward, weight, value: weight * reward };
	});
	return { terms, total: terms.reduce((sum, t) => sum + t.value, 0) };
}

export const MAX_REWARDS = 50;

/**
 * Reads a reward sequence: numbers separated by spaces or commas ("0, 0, 10"); `−` is read
 * as a minus sign. At most MAX_REWARDS numbers.
 */
export function parseRewards(text: string): {
	rewards: number[] | null;
	diagnostics: Diagnostic[];
} {
	const diagnostics: Diagnostic[] = [];
	const rewards: number[] = [];
	for (const m of text.matchAll(/[^\s,;]+/g)) {
		const span = { start: m.index, end: m.index + m[0].length, source: null };
		const value = Number(m[0].replace('−', '-'));
		if (!/^[+\-−]?(\d+(\.\d*)?|\.\d+)$/.test(m[0]) || !Number.isFinite(value)) {
			diagnostics.push({ severity: 'error', message: `“${m[0]}” is not a number.`, span });
			continue;
		}
		if (Math.abs(value) > 1e6) {
			diagnostics.push({
				severity: 'error',
				message: 'Rewards must be between −1,000,000 and 1,000,000.',
				span
			});
			continue;
		}
		rewards.push(value);
	}
	if (rewards.length > MAX_REWARDS)
		diagnostics.push({ severity: 'error', message: `At most ${MAX_REWARDS} rewards.` });
	if (!rewards.length && !diagnostics.length)
		diagnostics.push({
			severity: 'error',
			message: 'Type the rewards, separated by spaces or commas.'
		});
	return { rewards: diagnostics.some((d) => d.severity === 'error') ? null : rewards, diagnostics };
}
