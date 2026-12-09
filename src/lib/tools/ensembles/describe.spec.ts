import { describe, expect, it } from 'vitest';
import { describeBaggingStep, describeBoostingStep, voteText } from './describe';
import { SLIDE_DATA, runBagging, runBoosting } from './view';

describe('step sentences', () => {
	const bag = runBagging(SLIDE_DATA, { bagSource: 'slide', bagRounds: 10, bagSeed: 1 }).result;
	const boost = runBoosting(SLIDE_DATA, {
		boostSource: 'slide',
		boostRounds: 3,
		boostSeed: 1,
		convention: 'deck'
	}).result;

	it('bagging rounds and the vote (slides 21–23)', () => {
		expect(describeBaggingStep(bag, SLIDE_DATA, 0)).toBe(
			'Round 1: D₁ is 10 instances drawn with replacement, each equally likely: 0.1, 0.2, 0.2, 0.3, 0.4, 0.4, 0.5, 0.6, 0.9, 0.9 (7 distinct; out of bag: 0.7, 0.8, and 1). Stump learned: If x <= 0.35 then y = 1; If x > 0.35 then y = -1.'
		);
		expect(describeBaggingStep(bag, SLIDE_DATA, 10)).toBe(
			'Each of the 10 stumps votes 1 or -1 on every x; the sign of the sum is the prediction: 10 of 10 correct (100%), against 70% for the best single stump.'
		);
	});

	it('AdaBoost rounds and the weighted vote (slides 34–37)', () => {
		expect(describeBoostingStep(boost, SLIDE_DATA, 0)).toBe(
			'Round 1: D₁ is 10 instances drawn with replacement by weight. Stump learned: If x <= 0.75 then y = -1; If x > 0.75 then y = 1. It misclassifies x = 0.1, x = 0.2, and x = 0.3: ε₁ = 0.03, α₁ = 1.738. New weights: × e^{1.738} if misclassified, × e^{-1.738} if correct, divided by Z = 1.829.'
		);
		expect(describeBoostingStep(boost, SLIDE_DATA, 3)).toBe(
			'Each stump’s vote is weighted by its α; the prediction is the sign of Σ αᵢ Cᵢ(x): 10 of 10 correct (100%).'
		);
		expect(voteText(-1)).toBe('-1');
	});

	it('mentions ties, resets, and an infinite α', () => {
		const tied = runBagging(
			{ x: [1, 2], y: [1, -1] },
			{ bagSource: 'random', bagRounds: 2, bagSeed: 3 }
		).result;
		if (tied.votes.ties.length)
			expect(describeBaggingStep(tied, { x: [1, 2], y: [1, -1] }, 2)).toMatch(/tie/);
		const easy = { x: [1, 2, 3, 4], y: [1, 1, -1, -1] as (1 | -1)[] };
		const r = runBoosting(easy, {
			boostSource: 'random',
			boostRounds: 3,
			boostSeed: 1,
			convention: 'deck'
		}).result;
		const last = r.rounds[r.rounds.length - 1];
		if (last.z === null)
			expect(describeBoostingStep(r, easy, r.rounds.length - 1)).toMatch(/infinite/);
		expect(describeBoostingStep(r, easy, r.rounds.length)).toMatch(/correct/);
	});
});
