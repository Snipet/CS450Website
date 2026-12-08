/**
 * Presets of the ensemble methods tool: the examples of the Ensemble Methods
 * deck (the 25-classifier vote, the bagging and AdaBoost examples on the
 * slide 19 data) with the settings that reproduce each slide.
 */
import type { Preset } from '$lib/components/ui/types';
import { type EnsemblesScenario, type EnsemblesState, defaultEnsemblesState } from './state';

function scenario(patch: Partial<EnsemblesScenario>): EnsemblesScenario {
	const full: Partial<EnsemblesState> = defaultEnsemblesState();
	delete full.steps;
	return { ...(full as EnsemblesScenario), ...patch };
}

const WHY = 'Why ensembles work';
const CONSTRUCT = 'Constructing an ensemble';
const BAGGING = 'Bagging';
const BOOSTING = 'Boosting (AdaBoost)';
const COMPARE = 'Bagging and boosting compared';

export const ENSEMBLES_PRESETS: readonly Preset<EnsemblesScenario>[] = [
	{
		id: 'vote-25',
		label: '25 classifiers, ε = 0.35',
		group: WHY,
		description:
			'25 binary base classifiers, each with error rate 0.35: identical ones err 0.35, independent ones 0.06.',
		cite: { deck: 'ensembles', slide: [4, 5] },
		value: scenario({ view: 'why', n: 25, eps: 0.35 })
	},
	{
		id: 'vote-half',
		label: 'ε = 0.5',
		group: WHY,
		description: 'At ε = 0.5 the vote of 25 independent classifiers errs 0.5: no better than one.',
		cite: { deck: 'ensembles', slide: 7 },
		value: scenario({ view: 'why', n: 25, eps: 0.5 })
	},
	{
		id: 'vote-worse',
		label: 'ε = 0.6: worse than one classifier',
		group: WHY,
		description:
			'Above ε = 0.5 the ensemble performs worse than a single base classifier: 0.846 for ε = 0.6.',
		cite: { deck: 'ensembles', slide: [6, 7] },
		value: scenario({ view: 'why', n: 25, eps: 0.6 })
	},
	{
		id: 'four-ways',
		label: 'Four ways to construct an ensemble',
		group: CONSTRUCT,
		description:
			'Training set, input features, class labels, learning algorithm; the class-label vote with four classes and three base classifiers.',
		cite: { deck: 'ensembles', slide: [10, 15] },
		value: scenario({ view: 'construct' })
	},
	{
		id: 'bagging-slides',
		label: 'Bagging with stumps: 10 rounds',
		group: BAGGING,
		description:
			'The 10 bootstrap samples of slide 22, a stump per round, and the vote of slide 23: 100% against 70% for the best single stump.',
		cite: { deck: 'ensembles', slide: [19, 23] },
		value: scenario({ view: 'bagging', bagSource: 'slide' })
	},
	{
		id: 'bagging-random',
		label: 'Bagging with random samples',
		group: BAGGING,
		description:
			'25 rounds of bootstrap samples drawn at random (seed 7) from the same data, each instance equally likely.',
		cite: { deck: 'ensembles', slide: [17, 18] },
		value: scenario({ view: 'bagging', bagSource: 'random', bagRounds: 25, bagSeed: 7 })
	},
	{
		id: 'adaboost-slides',
		label: 'AdaBoost: 3 rounds',
		group: BOOSTING,
		description:
			'The samples of slide 33: ε₁ = 0.03, α = 1.738, 2.7784, 4.1195, and the weighted vote of slide 37.',
		cite: { deck: 'ensembles', slide: [32, 37] },
		value: scenario({ view: 'boosting', boostSource: 'slide' })
	},
	{
		id: 'adaboost-standard',
		label: 'AdaBoost without the 1/N factor',
		group: BOOSTING,
		description:
			'The same samples with ε = Σ ωⱼ I(Cᵢ(xⱼ) ≠ yⱼ), the usual definition (not what the slides compute): α = 0.4236, 0.4581, 0.8673.',
		cite: { deck: 'ensembles', slide: 29 },
		value: scenario({ view: 'boosting', boostSource: 'slide', convention: 'standard' })
	},
	{
		id: 'adaboost-random',
		label: 'AdaBoost with samples drawn by weight',
		group: BOOSTING,
		description: '10 rounds, each sample drawn with replacement according to the weights (seed 3).',
		cite: { deck: 'ensembles', slide: [26, 38] },
		value: scenario({ view: 'boosting', boostSource: 'random', boostRounds: 10, boostSeed: 3 })
	},
	{
		id: 'compare-slides',
		label: 'Bootstrap samples vs reweighted examples',
		group: COMPARE,
		description:
			'The bagging samples of slide 22 next to the AdaBoost weights and samples of slide 33, and the chance an instance is left out.',
		cite: { deck: 'ensembles', slide: [17, 27] },
		value: scenario({ view: 'compare', bagSource: 'slide', boostSource: 'slide', draws: 10 })
	}
];

export function presetById(id: string): Preset<EnsemblesScenario> | undefined {
	return ENSEMBLES_PRESETS.find((p) => p.id === id);
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The keys each view shows; a preset matches when they agree. */
const VIEW_KEYS: Record<EnsemblesScenario['view'], (keyof EnsemblesScenario)[]> = {
	why: ['n', 'eps'],
	construct: ['labels'],
	bagging: ['data', 'bagSource', 'bagRounds', 'bagSeed'],
	boosting: ['data', 'boostSource', 'boostRounds', 'boostSeed', 'convention'],
	compare: ['data', 'bagSource', 'boostSource', 'draws']
};

/** Rounds and seeds only matter for random samples. */
function relevant(s: EnsemblesScenario, key: keyof EnsemblesScenario): unknown {
	if ((key === 'bagRounds' || key === 'bagSeed') && s.bagSource === 'slide') return null;
	if ((key === 'boostRounds' || key === 'boostSeed') && s.boostSource === 'slide') return null;
	return s[key];
}

/** The preset the scenario shows, if any. */
export function matchPreset(s: EnsemblesScenario): Preset<EnsemblesScenario> | undefined {
	return ENSEMBLES_PRESETS.find(
		(p) =>
			p.value.view === s.view &&
			VIEW_KEYS[s.view].every((k) => same(relevant(p.value, k), relevant(s, k)))
	);
}
