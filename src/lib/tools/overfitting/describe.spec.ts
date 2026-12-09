import { describe, expect, it } from 'vitest';
import { M1, M2, MAMMAL_TEST, MAMMAL_TRAINING, type ComplexitySweep } from '$lib/theory/learning';
import {
	BV_STEPS,
	describeBiasVariance,
	describeLevel,
	describeMammal,
	pathText,
	sizeText
} from './describe';
import { runBiasVariance } from './run';

const level = (value: number, trainError: number, validationError: number, size: number) => ({
	value,
	trainError,
	validationError,
	testError: 0.25,
	size
});
const sweep: ComplexitySweep = {
	family: 'tree',
	levels: [level(0, 0.4, 0.42, 1), level(3, 0.1, 0.2, 15), level(8, 0, 0.3, 61)],
	best: 1
};

describe('describeLevel', () => {
	it('describes each regime', () => {
		expect(describeLevel(sweep, 0)).toBe(
			'`max_depth` = 0 (1 node): training error rate 0.4, validation error rate 0.42. Underfitting side: simpler than `max_depth` = 3, the level validation picks (validation error rate 0.2).'
		);
		expect(describeLevel(sweep, 1)).toBe(
			'`max_depth` = 3 (15 nodes): training error rate 0.1, validation error rate 0.2. The lowest validation error rate: validation picks `max_depth` = 3; its test error rate is 0.25.'
		);
		expect(describeLevel(sweep, 2)).toBe(
			'`max_depth` = 8 (61 nodes): training error rate 0, validation error rate 0.3. Overfitting side: more complex than `max_depth` = 3, the level validation picks (validation error rate 0.2).'
		);
		expect(describeLevel({ ...sweep, levels: [] }, 0)).toBe('No complexity levels.');
	});
	it('names sizes', () => {
		expect(sizeText('knn', 1)).toBe('1 neighbor vote');
		expect(sizeText('polynomial', 4)).toBe('4 coefficients');
	});
});

describe('describeBiasVariance', () => {
	it('has three steps', () => {
		const run = runBiasVariance({ shape: 'wave', n: 20, added: 30, noise: 0.05, seed: 3 }, 20, 20);
		expect(BV_STEPS).toBe(3);
		expect(describeBiasVariance(run, 0)).toMatch(
			/^A simple, linear model \(least squares\): \d+ of 20 training points are misclassified/
		);
		expect(describeBiasVariance(run, 1)).toBe(
			'A more complex model, 1-NN (a curvy boundary): 0 of 20 training points misclassified.'
		);
		expect(describeBiasVariance(run, 2)).toMatch(
			/^More data: 30 points added \(50 in all\), both models retrained\..*: higher variance\.$/
		);
	});
	it('does not claim bias for a straight true boundary, or variance the numbers do not show', () => {
		const run = runBiasVariance({ shape: 'line', n: 20, added: 30, noise: 0.05, seed: 3 }, 20, 20);
		expect(describeBiasVariance(run, 0)).toMatch(/the errors come from label noise\.$/);
		expect(describeBiasVariance(run, 0)).not.toMatch(/bias/);
		const same = { ...run, lineChange: 0.2, nnChange: 0.1 };
		expect(describeBiasVariance(same, 2)).not.toMatch(/higher variance/);
	});
});

describe('describeMammal', () => {
	it('follows each record through M1 and M2', () => {
		expect(pathText(M1, MAMMAL_TEST[0])).toBe(
			'Body Temperature = Warm-blooded → Gives Birth = Yes → Four-legged = No → Non-mammals'
		);
		expect(describeMammal(MAMMAL_TEST, 0, M1, M2)).toBe(
			'Human (Class (Mammal?) = Yes): M1 Body Temperature = Warm-blooded → Gives Birth = Yes → Four-legged = No → Non-mammals, wrong; M2 Body Temperature = Warm-blooded → Gives Birth = Yes → Mammals, right.'
		);
		expect(describeMammal(MAMMAL_TRAINING, 2, M1, M2)).toMatch(
			/^Bat \(Class \(Mammal\?\) = No, mislabeled\)/
		);
		expect(describeMammal([], 0, M1, M2)).toBe('No records.');
	});
});
