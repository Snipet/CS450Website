import { describe, expect, it } from 'vitest';
import {
	ACTIVATIONS,
	ACTIVATION_IDS,
	activate,
	isActivationId,
	maxSlope,
	relu,
	sgn,
	sigmoid,
	slope,
	slopeProduct
} from './activation';

describe('activation functions', () => {
	it('sgn fires +1 only above 0 (slide 3)', () => {
		expect(sgn(2.2)).toBe(1);
		expect(sgn(0.001)).toBe(1);
		expect(sgn(0)).toBe(-1);
		expect(sgn(-0.5)).toBe(-1);
	});

	it('sigmoid matches the slide 9 values', () => {
		expect(sigmoid(0)).toBe(0.5);
		expect(sigmoid(2.2)).toBeCloseTo(0.90025, 5);
		expect(sigmoid(-1.6)).toBeCloseTo(0.167982, 6);
		expect(sigmoid(1.17)).toBeCloseTo(0.7631, 4);
		expect(sigmoid(-6)).toBeCloseTo(0.0024726, 7);
		expect(sigmoid(6)).toBeCloseTo(0.9975274, 7);
		expect(sigmoid(-1000)).toBe(0);
		expect(sigmoid(1000)).toBe(1);
	});

	it('ReLU is max(0, z)', () => {
		expect(relu(-3)).toBe(0);
		expect(relu(3)).toBe(3);
		expect(relu(0)).toBe(0);
	});

	it('activate dispatches on the id', () => {
		expect(activate('sgn', 0)).toBe(-1);
		expect(activate('sigmoid', 0)).toBe(0.5);
		expect(activate('relu', -2)).toBe(0);
		expect(activate('linear', -2)).toBe(-2);
	});

	it('slopes as on slide 8', () => {
		expect(slope('sgn', 1)).toBe(0);
		expect(slope('sgn', 0)).toBe(0);
		expect(slope('sigmoid', 0)).toBe(0.25);
		expect(slope('sigmoid', 6)).toBeCloseTo(0.0024665, 6);
		expect(slope('relu', 2)).toBe(1);
		expect(slope('relu', 0)).toBe(0);
		expect(slope('relu', -2)).toBe(0);
		expect(slope('linear', 5)).toBe(1);
		expect(ACTIVATION_IDS.map(maxSlope)).toEqual([0, 0.25, 1, 1]);
	});

	it('0.25 to the 10th is about one in a million (vanishing gradient, slide 8 notes)', () => {
		expect(slopeProduct('sigmoid', 10)).toBe(9.5367431640625e-7);
		expect(slopeProduct('sigmoid', 10)).toBe(1 / 1_048_576);
		expect(slopeProduct('relu', 10)).toBe(1);
		expect(slopeProduct('sgn', 3)).toBe(0);
		expect(slopeProduct('sigmoid', 0)).toBe(1);
		expect(slopeProduct('sigmoid', 2.7)).toBe(0.0625);
	});

	it('describes every activation', () => {
		for (const id of ACTIVATION_IDS) {
			expect(isActivationId(id)).toBe(true);
			expect(ACTIVATIONS[id].id).toBe(id);
			expect(ACTIVATIONS[id].cite.deck).toBe('neural-nets');
		}
		expect(isActivationId('tanh')).toBe(false);
		expect(ACTIVATIONS.relu.formula).toBe('ReLU(z) = max(0, z)');
	});

	it('writes the sigmoid exponent as a mark in the formula and in Unicode in the label', () => {
		expect(ACTIVATIONS.sigmoid.formula).toBe('sigmoid(z) = 1 / (1 + e^{−z})');
		expect(ACTIVATIONS.sigmoid.formulaLabel).toBe('sigmoid(z) = 1 / (1 + e⁻ᶻ)');
		for (const id of ACTIVATION_IDS) {
			const { formula, formulaLabel } = ACTIVATIONS[id];
			expect(formulaLabel, id).not.toMatch(/[\^_{}]/);
			if (id !== 'sigmoid') expect(formulaLabel, id).toBe(formula);
		}
	});
});
