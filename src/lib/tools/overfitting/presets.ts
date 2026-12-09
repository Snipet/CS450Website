/**
 * Presets for the overfitting tool: complexity against training and held-out
 * error for each model family (Decision Trees, slides 65–67, 72–74, 79), bias
 * and variance (slides 68–71), and the mammal example M1 vs. M2 (slides
 * 75–78).
 */
import type { Preset } from '$lib/components/ui/types';
import type { BoundaryShape, ModelFamily } from '$lib/theory/learning';

export type OverfittingTab = 'complexity' | 'bias-variance' | 'mammals';
export const OVERFITTING_TABS: readonly OverfittingTab[] = [
	'complexity',
	'bias-variance',
	'mammals'
];

export type MammalSet = 'training' | 'test';

export interface OverfittingScenario {
	tab: OverfittingTab;
	family: ModelFamily;
	shape: BoundaryShape;
	nTrain: number;
	nHeld: number;
	/** Label flips (classification, 0–0.5) or the standard deviation of ε (regression, 0–1). */
	noise: number;
	seed: number;
	showTest: boolean;
	/** Bias and variance: boundary, first sample size, points added, noise, seed. */
	bvShape: BoundaryShape;
	bvN: number;
	bvAdded: number;
	bvNoise: number;
	bvSeed: number;
	/** Mammal records stepped through. */
	set: MammalSet;
}

export function baseOverfittingScenario(): OverfittingScenario {
	return {
		tab: 'complexity',
		family: 'tree',
		shape: 'circle',
		nTrain: 200,
		nHeld: 300,
		noise: 0.1,
		seed: 1,
		showTest: false,
		bvShape: 'wave',
		bvN: 20,
		bvAdded: 30,
		bvNoise: 0.05,
		bvSeed: 3,
		set: 'test'
	};
}

const scenario = (patch: Partial<OverfittingScenario>): OverfittingScenario => ({
	...baseOverfittingScenario(),
	...patch
});

const COMPLEXITY = 'Model complexity';
const ERRORS = 'Sources of error';
const BV = 'Bias and variance';
const MAMMALS = 'Overfitting example';

export const OVERFITTING_PRESETS: readonly Preset<OverfittingScenario>[] = [
	{
		id: 'tree-depth',
		group: COMPLEXITY,
		label: 'Tree depth',
		description:
			'Deeper trees have more nodes: the training error falls to 0 while the validation error falls, then rises. The validation minimum picks `max_depth`.',
		cite: { deck: 'decision-trees', slide: [72, 73] },
		value: scenario({ family: 'tree' })
	},
	{
		id: 'knn-k',
		group: COMPLEXITY,
		label: 'k in k-NN',
		description:
			'k-NN grows more complex as k shrinks: 1-NN fits every training point (training error 0), large k underfits.',
		cite: { deck: 'decision-trees', slide: 67 },
		value: scenario({ family: 'knn' })
	},
	{
		id: 'polynomial',
		group: COMPLEXITY,
		label: 'Polynomial degree',
		description:
			'Regression on y = sin(2πx) + ε with 15 training points: low degrees underfit, high degrees pass close to every training point and miss the curve. Errors are mean squared errors.',
		cite: { deck: 'decision-trees', slide: [65, 67] },
		value: scenario({ family: 'polynomial', nTrain: 15, noise: 0.3 })
	},
	{
		id: 'noise',
		group: ERRORS,
		label: 'Presence of noise',
		description:
			'Each label flipped with probability 0.25: deep trees memorize the mislabeled points, and the gap between training and validation error grows.',
		cite: { deck: 'decision-trees', slide: 74 },
		value: scenario({ family: 'tree', noise: 0.25 })
	},
	{
		id: 'small-sample',
		group: ERRORS,
		label: 'Lack of representative samples',
		description:
			'Only 30 training points: the tree fits them perfectly but they do not show the whole boundary, so the validation error stays high.',
		cite: { deck: 'decision-trees', slide: 74 },
		value: scenario({ family: 'tree', nTrain: 30 })
	},
	{
		id: 'bias-variance',
		group: BV,
		label: 'A simple and a complex model',
		description:
			'A straight line (some errors: bias) and a curvy 1-NN boundary (no training errors), then more data: the line barely moves, the curvy boundary changes a lot (variance).',
		cite: { deck: 'decision-trees', slide: [68, 71] },
		value: scenario({ tab: 'bias-variance' })
	},
	{
		id: 'mammals-test',
		group: MAMMALS,
		label: 'M1 and M2 on the test set',
		description:
			'M1 fits the training set perfectly but misclassifies Human, Dolphin and Spiny Anteater (30%); M2 misses only Spiny Anteater (10%).',
		cite: { deck: 'decision-trees', slide: [76, 78] },
		value: scenario({ tab: 'mammals', set: 'test' })
	},
	{
		id: 'mammals-training',
		group: MAMMALS,
		label: 'M1 and M2 on the training set',
		description:
			'Two training records are mislabeled (Bat and Whale): M1 fits them (0% training error), M2 does not (20%).',
		cite: { deck: 'decision-trees', slide: 75 },
		value: scenario({ tab: 'mammals', set: 'training' })
	}
];

export function presetById(id: string): Preset<OverfittingScenario> | undefined {
	return OVERFITTING_PRESETS.find((p) => p.id === id);
}

/** The preset matching what the open tab shows. */
export function matchPreset(s: OverfittingScenario): Preset<OverfittingScenario> | undefined {
	return OVERFITTING_PRESETS.find((p) => {
		const v = p.value;
		if (v.tab !== s.tab) return false;
		if (s.tab === 'mammals') return v.set === s.set;
		if (s.tab === 'bias-variance')
			return (
				v.bvShape === s.bvShape &&
				v.bvN === s.bvN &&
				v.bvAdded === s.bvAdded &&
				v.bvNoise === s.bvNoise &&
				v.bvSeed === s.bvSeed
			);
		return (
			v.family === s.family &&
			(s.family === 'polynomial' || v.shape === s.shape) &&
			v.nTrain === s.nTrain &&
			v.nHeld === s.nHeld &&
			v.noise === s.noise &&
			v.seed === s.seed
		);
	});
}
