import { describe, expect, it } from 'vitest';
import { booleanExamples, neuronOutput, trainPerceptron, type Neuron } from '$lib/theory/neural';
import {
	compareText,
	describePerceptronRun,
	describePerceptronStep,
	neuronFormula,
	neuronVerdict,
	nudgeText,
	outputText,
	predictSum,
	predictText,
	sumText,
	totalText
} from './describe';

const formula = (n: Neuron, x: number[]) => neuronFormula(n, x, neuronOutput(n, x));

describe('neuron formulas as on slide 9', () => {
	it('writes Hidden 1, Hidden 2, and the output exactly as the slide', () => {
		expect(formula({ w: [3.7, 3.7], b: -1.5, activation: 'sigmoid' }, [1, 0])).toBe(
			'sigmoid(1.0×3.7 + 0.0×3.7 + 1×(−1.5)) = sigmoid(2.2) = 0.90'
		);
		expect(formula({ w: [2.9, 2.9], b: -4.5, activation: 'sigmoid' }, [1, 0])).toBe(
			'sigmoid(1.0×2.9 + 0.0×2.9 + 1×(−4.5)) = sigmoid(−1.6) = 0.17'
		);
		expect(formula({ w: [4.5, -5.2], b: -2, activation: 'sigmoid' }, [0.9, 0.17])).toBe(
			'sigmoid(0.9×4.5 + 0.17×(−5.2) + 1×(−2.0)) = sigmoid(1.17) = 0.76'
		);
	});

	it('writes sgn and ReLU', () => {
		expect(formula({ w: [1, 3, 0.5], b: -2, activation: 'sgn' }, [0, 1, 0])).toBe(
			'sgn(0.0×1.0 + 1.0×3.0 + 0.0×0.5 + 1×(−2.0)) = sgn(1.0) = +1'
		);
		expect(formula({ w: [2.9, 2.9], b: -4.5, activation: 'relu' }, [1, 0])).toBe(
			'ReLU(1.0×2.9 + 0.0×2.9 + 1×(−4.5)) = ReLU(−1.6) = max(0, −1.6) = 0.0'
		);
		expect(sumText([1], [2], 0)).toBe('1.0×2.0 + 1×0.0');
	});

	it('keeps tiny totals visible and prints outputs per activation', () => {
		expect(totalText(0.001)).toBe('0.001');
		expect(totalText(0)).toBe('0.0');
		expect(totalText(1.166)).toBe('1.17');
		expect(outputText('sgn', -1)).toBe('−1');
		expect(outputText('sigmoid', 0.90025)).toBe('0.90');
		expect(outputText('relu', 2.2)).toBe('2.2');
	});

	it('says what the output means', () => {
		const v = (n: Neuron, x: number[]) => neuronVerdict(n, neuronOutput(n, x));
		expect(v({ w: [3.7], b: -1.5, activation: 'sigmoid' }, [1])).toMatch(/above 0.5 means “yes”/);
		expect(v({ w: [1], b: -2, activation: 'sigmoid' }, [1])).toMatch(/“no”/);
		expect(v({ w: [1], b: 0, activation: 'sgn' }, [0])).toMatch(/not above 0: the output is −1/);
		expect(v({ w: [1], b: 0, activation: 'sgn' }, [1])).toMatch(/fires/);
		expect(v({ w: [1], b: 0, activation: 'relu' }, [2])).toMatch(/unchanged/);
		expect(v({ w: [1], b: 0, activation: 'relu' }, [-2])).toMatch(/into 0/);
	});
});

describe('perceptron sentences', () => {
	const and = trainPerceptron({ examples: booleanExamples('0001'), w: [0, 0], b: 0, alpha: 0.5 });
	const xor = trainPerceptron({ examples: booleanExamples('0110'), w: [0, 0], b: 0, alpha: 0.5 });

	it('starts with the settings and the order', () => {
		expect(describePerceptronStep(and, 0)).toBe(
			'Start: w = (0, 0), b = 0, learning rate α = 0.5. Each epoch visits the examples in the order (0, 0), (0, 1), (1, 0), (1, 1).'
		);
	});

	it('describes right and wrong examples', () => {
		expect(describePerceptronStep(and, 1)).toBe(
			'Epoch 1, example (0, 0) with label y = −1: w·x + b = 0, so y′ = −1. Right: no nudge.'
		);
		expect(describePerceptronStep(and, 4)).toBe(
			'Epoch 1, example (1, 1) with label y = +1: w·x + b = 0, so y′ = −1. Wrong: w ← (0, 0) + 0.5×2×(1, 1) = (1, 1); b ← 0 + 0.5×2 = 1. End of epoch 1: 1 mistake.'
		);
	});

	it('ends with convergence or a repeat', () => {
		expect(describePerceptronStep(and, 24)).toMatch(
			/End of epoch 6: no mistakes, so every example is right: stop with w = \(2, 1\), b = −2\.$/
		);
		expect(describePerceptronStep(xor, 12)).toMatch(
			/End of epoch 3: 4 mistakes, and w = \(−1, 0\), b = 1 are the weights at the end of epoch 2/
		);
		expect(describePerceptronRun(and, 'AND')).toBe(
			'Learned AND in 6 epochs (mistakes per epoch: 1, 3, 3, 2, 1, 0): w = (2, 1), b = −2.'
		);
		expect(describePerceptronRun(xor, 'XOR')).toBe(
			'Never learns XOR: the epochs repeat from epoch 3 on (mistakes per epoch: 2, 3, 4).'
		);
		const capped = trainPerceptron({
			examples: booleanExamples('0001'),
			w: [0, 0],
			b: 0,
			alpha: 0.5,
			maxEpochs: 2
		});
		expect(describePerceptronStep(capped, 8)).toMatch(/epoch limit/);
		expect(describePerceptronRun(capped, 'AND')).toMatch(/Not learned within 2 epochs/);
		expect(describePerceptronStep(and, 99)).toBe('');
	});

	it('writes the three boxes of slide 6', () => {
		const s = and.steps[3];
		expect(predictSum(s)).toBe('0×1 + 0×1 + 0 = 0');
		expect(predictText(s)).toBe('y′ = sgn(0) = −1');
		expect(compareText(s)).toBe('y′ = −1 vs. y = +1: wrong');
		expect(nudgeText(s, 0.5)).toEqual({
			w: 'w ← (0, 0) + 0.5×2×(1, 1) = (1, 1)',
			b: 'b ← 0 + 0.5×2 = 1'
		});
		expect(nudgeText(and.steps[0], 0.5)).toBeNull();
		expect(predictSum(and.steps[5])).toBe('1×0 + 1×1 + 0 = 1');
		expect(nudgeText(and.steps[4], 0.5)!.w).toBe('w ← (1, 1) + 0.5×(−2)×(0, 0) = (1, 1)');
	});

	it('passes diagnostics through', () => {
		const bad = trainPerceptron({ examples: booleanExamples('0001'), w: [0, 0], b: 0, alpha: 0 });
		expect(describePerceptronStep(bad, 0)).toMatch(/learning rate/);
		expect(describePerceptronRun(bad, 'AND')).toMatch(/learning rate/);
	});
});
