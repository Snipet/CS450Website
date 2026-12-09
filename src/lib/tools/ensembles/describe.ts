/**
 * One sentence per step of the bagging and AdaBoost traces, in the slides'
 * words (announced by the step controls). The AdaBoost sentences write the
 * update factors in the inline markup (rich-text.ts): e^{1.738}.
 */
import {
	type BaggingResult,
	type BoostResult,
	type Data1D,
	numberText,
	stumpText
} from '$lib/theory/trees';
import { labelText, listText, num, pct, sub } from './format';

const xs = (data: Data1D, idx: readonly number[]) => idx.map((j) => numberText(data.x[j]));

/** "Round 3: …" or the final vote. */
export function describeBaggingStep(result: BaggingResult, data: Data1D, step: number): string {
	const n = data.x.length;
	const round = result.rounds[step];
	if (round) {
		const oob = round.outOfBag.length
			? `out of bag: ${listText(xs(data, round.outOfBag))}`
			: 'none out of bag';
		const [a, b] = stumpText(round.stump);
		return `Round ${round.round}: D${sub(round.round)} is ${n} instances drawn with replacement, each equally likely: ${xs(data, round.sample).join(', ')} (${round.distinct} distinct; ${oob}). Stump learned: ${a}; ${b}.`;
	}
	const t = result.rounds.length;
	const correct = result.votes.correct.filter(Boolean).length;
	const ties = result.votes.ties.length
		? ` The vote is tied at ${listText(xs(data, result.votes.ties).map((x) => `x = ${x}`))}; a tie goes to 1.`
		: '';
	return `Each of the ${t} stumps votes 1 or -1 on every x; the sign of the sum is the prediction: ${correct} of ${n} correct (${pct(result.votes.accuracy)}), against ${pct(result.best.accuracy)} for the best single stump.${ties}`;
}

/** "Round 1: …" or the weighted vote. */
export function describeBoostingStep(result: BoostResult, data: Data1D, step: number): string {
	const n = data.x.length;
	const round = result.rounds[step];
	if (round) {
		const i = sub(round.round);
		const [a, b] = stumpText(round.stump);
		const wrong = round.wrong.map((w, j) => (w ? j : -1)).filter((j) => j >= 0);
		const resets = round.resets.length
			? `ε was above 0.5 ${round.resets.length === 1 ? 'once' : `${round.resets.length} times`}, so the weights were reset to 1/${n} and D${i} drawn again. `
			: '';
		const miss = wrong.length
			? `It misclassifies ${listText(xs(data, wrong).map((x) => `x = ${x}`))}`
			: 'It classifies every instance correctly';
		const eps = `ε${i} = ${num(round.error)}`;
		const alpha = `α${i} = ${num(round.alpha)}`;
		const update = round.z
			? ` New weights: × e^{${num(round.alpha)}} if misclassified, × e^{-${num(round.alpha)}} if correct, divided by Z = ${num(round.z)}.`
			: ' Boosting stops: α is infinite.';
		return `Round ${round.round}: ${resets}D${i} is ${n} instances drawn with replacement by weight. Stump learned: ${a}; ${b}. ${miss}: ${eps}, ${alpha}.${update}`;
	}
	const correct = result.votes.correct.filter(Boolean).length;
	const ties = result.votes.ties.length
		? ` The sum is 0 at ${listText(xs(data, result.votes.ties).map((x) => `x = ${x}`))}; a tie goes to 1.`
		: '';
	return `Each stump’s vote is weighted by its α; the prediction is the sign of Σ αᵢ Cᵢ(x): ${correct} of ${n} correct (${pct(result.votes.accuracy)}).${ties}`;
}

/** The label a stump gives, as in the vote tables. */
export const voteText = (v: number): string => labelText(v);
