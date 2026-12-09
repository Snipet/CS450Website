/**
 * Activation functions of Neural Networks: sgn (the perceptron's step, slide
 * 3), sigmoid (slides 8–9), ReLU (slide 8), and "none" (a plain weighted sum,
 * for the collapse of stacked linear layers, slide 8).
 *
 * Conventions where the slides are silent:
 * - sgn(z) = +1 if z > 0, else −1 ("Fire (+1) if the total is above 0, else
 *   (−1)", slide 3), so sgn(0) = −1.
 * - Slopes at the corners: sgn's slope is 0 everywhere ("slope is 0
 *   everywhere", slide 8), 0 also at z = 0 where the jump has none; ReLU's
 *   slope is 1 for z > 0 and 0 for z ≤ 0.
 */
import type { Citation } from '$lib/lectures';

export type ActivationId = 'sgn' | 'sigmoid' | 'relu' | 'linear';

export const ACTIVATION_IDS: readonly ActivationId[] = ['sgn', 'sigmoid', 'relu', 'linear'];

export interface ActivationInfo {
	id: ActivationId;
	/** Name as on the slides ("sgn", "sigmoid", "ReLU"). */
	name: string;
	/** Short label for menus. */
	label: string;
	/** Formula in the inline markup of the site's prose (`e^{−z}`), for `RichText`. */
	formula: string;
	/** The formula where markup cannot go (a title attribute): scripts in Unicode (e⁻ᶻ). */
	formulaLabel: string;
	/** Output range in words. */
	range: string;
	/** The slope in words (slide 8). */
	slopeText: string;
	cite: Citation;
}

export const ACTIVATIONS: Readonly<Record<ActivationId, ActivationInfo>> = {
	sgn: {
		id: 'sgn',
		name: 'sgn',
		label: 'Step (sgn)',
		formula: 'sgn(z) = +1 if z > 0, else −1',
		formulaLabel: 'sgn(z) = +1 if z > 0, else −1',
		range: '−1 or +1',
		slopeText: 'Slope 0 everywhere, so nothing to learn from',
		cite: { deck: 'neural-nets', slide: 3 }
	},
	sigmoid: {
		id: 'sigmoid',
		name: 'sigmoid',
		label: 'Sigmoid',
		formula: 'sigmoid(z) = 1 / (1 + e^{−z})',
		formulaLabel: 'sigmoid(z) = 1 / (1 + e⁻ᶻ)',
		range: 'between 0 and 1',
		slopeText: 'Smooth, but the slope fades: at most 0.25 (at z = 0), near 0 at both ends',
		cite: { deck: 'neural-nets', slide: 8 }
	},
	relu: {
		id: 'relu',
		name: 'ReLU',
		label: 'ReLU',
		formula: 'ReLU(z) = max(0, z)',
		formulaLabel: 'ReLU(z) = max(0, z)',
		range: '0 or more',
		slopeText: 'Slope 1 for positive inputs, so the signal survives; 0 for negative inputs',
		cite: { deck: 'neural-nets', slide: 8 }
	},
	linear: {
		id: 'linear',
		name: 'none',
		label: 'None (linear)',
		formula: 'z (the weighted sum itself)',
		formulaLabel: 'z (the weighted sum itself)',
		range: 'any number',
		slopeText: 'Slope 1 everywhere; stacked layers collapse into one weighted sum',
		cite: { deck: 'neural-nets', slide: 8 }
	}
};

export const isActivationId = (v: unknown): v is ActivationId =>
	(ACTIVATION_IDS as readonly unknown[]).includes(v);

/** sgn as on slide 3: +1 if z is above 0, else −1. */
export function sgn(z: number): 1 | -1 {
	return z > 0 ? 1 : -1;
}

/** 1 / (1 + e^−z), computed without overflow for large |z|. */
export function sigmoid(z: number): number {
	if (z >= 0) return 1 / (1 + Math.exp(-z));
	const e = Math.exp(z);
	return e / (1 + e);
}

/** max(0, z). */
export function relu(z: number): number {
	return z > 0 ? z : 0;
}

/** The activation of a total z. */
export function activate(id: ActivationId, z: number): number {
	switch (id) {
		case 'sgn':
			return sgn(z);
		case 'sigmoid':
			return sigmoid(z);
		case 'relu':
			return relu(z);
		case 'linear':
			return z;
	}
}

/** The slope (derivative) of the activation at z; see the module comment for the corners. */
export function slope(id: ActivationId, z: number): number {
	switch (id) {
		case 'sgn':
			return 0;
		case 'sigmoid': {
			const s = sigmoid(z);
			return s * (1 - s);
		}
		case 'relu':
			return z > 0 ? 1 : 0;
		case 'linear':
			return 1;
	}
}

/** The steepest slope anywhere: sgn 0, sigmoid 0.25, ReLU 1, none 1. */
export function maxSlope(id: ActivationId): number {
	return id === 'sgn' ? 0 : id === 'sigmoid' ? 0.25 : 1;
}

/**
 * The best case of the product of slopes over `layers` layers (backprop
 * multiplies slopes layer by layer, slide 8 notes): sigmoid 0.25ⁿ (0.25¹⁰ ≈
 * one in a million), ReLU 1 for positive inputs, sgn 0.
 */
export function slopeProduct(id: ActivationId, layers: number): number {
	const n = Math.max(0, Math.floor(layers));
	return maxSlope(id) ** n;
}
