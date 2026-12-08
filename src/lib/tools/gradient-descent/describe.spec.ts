import { describe, expect, it } from 'vitest';
import { gradientDescent1D } from '$lib/theory/neural';
import { behaviorText, describeDescentStep, sgdText, valueText } from './describe';

describe('gradient-descent sentences', () => {
	const pts = gradientDescent1D(-2.5, 0.15, 5);

	it('describes the slide 14 steps', () => {
		expect(describeDescentStep(pts, 0.15, 0)).toBe(
			'Start at w = −2.5: loss = w² = 6.25, gradient 2w = −5.'
		);
		expect(describeDescentStep(pts, 0.15, 1)).toBe(
			'Step 1: the gradient at w = −2.5 is 2w = −5; w ← −2.5 − 0.15×(−5) = −1.75 (moved +0.75). Loss = 3.0625.'
		);
		expect(describeDescentStep(pts, 0.15, 5)).toMatch(
			/= −0\.420175 \(moved \+0\.180075\)\. Loss = 0\.176547\.$/
		);
		expect(describeDescentStep(pts, 0.15, 9)).toBe('');
	});

	it('writes huge values of a diverging run with powers of ten', () => {
		expect(valueText(-0.420175)).toBe('−0.420175');
		expect(valueText(-1.72e48)).toBe('−1.72 × 10⁴⁸');
		expect(valueText(2.66e97)).toBe('2.66 × 10⁹⁷');
		const far = gradientDescent1D(10, 2, 100);
		expect(describeDescentStep(far, 2, 100)).toMatch(/Loss = [\d.]+ × 10⁹⁷\.$/);
	});

	it('says what the learning rate does', () => {
		expect(behaviorText(0.15)).toMatchObject({ kind: 'converges', factor: '0.7' });
		expect(behaviorText(0.01).text).toMatch(/crawls/);
		expect(behaviorText(0.9)).toMatchObject({ kind: 'oscillates', factor: '−0.8' });
		expect(behaviorText(1).kind).toBe('bounces');
		expect(behaviorText(1.1).text).toMatch(/farther/);
		expect(behaviorText(0.5).kind).toBe('one-step');
		expect(behaviorText(0).kind).toBe('stuck');
	});

	it('counts updates per epoch', () => {
		expect(sgdText(1000, 32, 10)).toBe(
			'1,000 examples in batches of 32: 32 updates per epoch (the last batch has 8); 10 epochs: 320 updates, 10,000 examples looked at.'
		);
		expect(sgdText(1000, 1000, 1)).toBe(
			'1,000 examples in batches of 1,000: 1 update per epoch; 1 epoch: 1 update, 1,000 examples looked at.'
		);
		expect(sgdText(10, 50, 2)).toMatch(/^10 examples in batches of 10: 1 update per epoch;/);
	});
});
