import { describe, expect, it } from 'vitest';
import { SPAM_PARAMETERS, trainNaiveBayes } from '$lib/theory/probability';
import { describeStep } from './describe';
import { classifyMessage } from './view';

describe('describeStep', () => {
	it('narrates priors, each word, and the decision', () => {
		const v = classifyMessage(SPAM_PARAMETERS, 'the to and');
		expect(describeStep(SPAM_PARAMETERS, v, 0)).toBe(
			'Start with the priors: P(spam) = 0.33 (log −1.109), P(¬spam) = 0.67 (log −0.400).'
		);
		expect(describeStep(SPAM_PARAMETERS, v, 2)).toBe(
			'Word 2 of 3, “to”: multiply by P(to | spam) = 0.0153 and P(to | ¬spam) = 0.0133. Scores: spam 7.88 × 10⁻⁵ (log −9.449), ¬spam 0.000187 (log −8.584).'
		);
		expect(describeStep(SPAM_PARAMETERS, v, 4)).toBe(
			'Decision: ¬spam has the largest score (L = −13.140 against −13.914), P(¬spam | message) = 0.684.'
		);
	});

	it('explains ties', () => {
		const even = trainNaiveBayes([
			{ label: 'a', words: ['x'] },
			{ label: 'b', words: ['x'] }
		]);
		const v = classifyMessage(even, 'x');
		expect(describeStep(even, v, 2)).toBe(
			'Decision: the scores of a and b tie (L = −0.693); the tie goes to a, the class listed first.'
		);
		const skew = trainNaiveBayes(
			[
				{ label: 'a', words: ['x'] },
				{ label: 'b', words: ['y'] },
				{ label: 'b', words: ['y'] }
			],
			{ k: 0 }
		);
		const z = classifyMessage(skew, 'x y');
		expect(describeStep(skew, z, 3)).toMatch(
			/tie \(L = −∞\); the tie goes to b, the class with the larger prior/
		);
	});
});
