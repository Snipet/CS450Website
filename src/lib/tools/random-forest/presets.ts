/**
 * Presets of the random forest tool. The Ensemble Methods deck has no data
 * set for random forests, so the forests are grown on the Decision Trees
 * deck's tables (and the Machine Learning deck's restaurant table); the
 * curves and the comparison with a single tree use points generated from
 * the true boundaries of Decision Trees slides 93–94, seeded.
 */
import type { Preset } from '$lib/components/ui/types';
import { LOAN_DATA, MAMMAL_DATA, RESTAURANT_DATA, parseDataset } from '$lib/theory/trees';
import { defaultRecord } from '$lib/tools/decision-tree/classify';
import {
	type RandomForestScenario,
	type RandomForestState,
	defaultRandomForestState
} from './state';

function scenario(patch: Partial<RandomForestScenario>): RandomForestScenario {
	const full: Partial<RandomForestState> = defaultRandomForestState();
	delete full.steps;
	const d = full as RandomForestScenario;
	const data = patch.data ?? d.data;
	const parsed = parseDataset(data).data;
	return {
		...d,
		...patch,
		data,
		record: patch.record ?? (patch.data && parsed ? defaultRecord(parsed) : d.record),
		curves: { ...d.curves, ...(patch.curves ?? {}) },
		compare: { ...d.compare, ...(patch.compare ?? {}) }
	};
}

const BUILD = 'Growing a forest';
const USE = 'Using a forest';
const CURVES = 'Number of trees and m';
const COMPARE = 'Forest against one tree';

export const RANDOM_FOREST_PRESETS: readonly Preset<RandomForestScenario>[] = [
	{
		id: 'tennis-forest',
		label: 'Play Tennis: 5 trees, m = ⌊√4⌋ = 2',
		group: BUILD,
		description:
			'Each tree on a bootstrap sample of the 14 Play Tennis records (Decision Trees, slide 46), with 2 of the 4 features drawn at each split.',
		cite: { deck: 'ensembles', slide: [40, 41] },
		value: scenario({ view: 'build' })
	},
	{
		id: 'tennis-bagged',
		label: 'Play Tennis: bagged trees (m = d)',
		group: BUILD,
		description:
			'Every feature at every split: bagging with decision trees, a special case of random forests.',
		cite: { deck: 'ensembles', slide: 39 },
		value: scenario({ view: 'build', subset: 'all' })
	},
	{
		id: 'tennis-top-k',
		label: 'Play Tennis: one of the top 2 splits',
		group: BUILD,
		description:
			'No bootstrap sample and every feature, but each node splits on one of its 2 best attributes at random: manipulating the learning algorithm.',
		cite: { deck: 'ensembles', slide: 15 },
		value: scenario({ view: 'build', randomize: 'top-k', topK: 2, bootstrap: false })
	},
	{
		id: 'restaurant-forest',
		label: 'Restaurant: 10 features, m = ⌊log₂ 10 + 1⌋ = 4',
		group: BUILD,
		description:
			'The 12 restaurant records (Machine Learning, slide 14) with 10 attributes; a subset of log₂d + 1 features at each split.',
		cite: { deck: 'ensembles', slide: 41 },
		value: scenario({ view: 'build', data: RESTAURANT_DATA, subset: 'log2', trees: 7 })
	},
	{
		id: 'loan-forest',
		label: 'Loan data: a numeric attribute',
		group: BUILD,
		description:
			'The 10 loan records (Decision Trees, slide 5); Annual Income is split at a threshold whenever it is drawn.',
		cite: { deck: 'ensembles', slide: 41 },
		value: scenario({ view: 'build', data: LOAN_DATA, trees: 5, seed: 3 })
	},
	{
		id: 'mammal-vote',
		label: 'Mammals: the vote, out-of-bag error, importance',
		group: USE,
		description:
			'15 trees on the 10 mammal records (Decision Trees, slides 49 and 75), voting on the 10 test records of slide 76.',
		cite: { deck: 'ensembles', slide: [41, 44] },
		value: scenario({ view: 'vote', data: MAMMAL_DATA, trees: 15, seed: 2 })
	},
	{
		id: 'tennis-vote',
		label: 'Play Tennis: the vote and out-of-bag error',
		group: USE,
		description:
			'11 trees on Play Tennis; each record is also predicted by the trees that never saw it.',
		cite: { deck: 'ensembles', slide: 43 },
		value: scenario({ view: 'vote', trees: 11 })
	},
	{
		id: 'curves-box',
		label: 'Box boundary with 2 noise features',
		group: CURVES,
		description:
			'150 points from the box boundary of Decision Trees slide 94 with 10% of labels flipped, plus 2 features of pure noise: error against the number of trees and against m.',
		cite: { deck: 'ensembles', slide: [41, 42] },
		value: scenario({ view: 'curves' })
	},
	{
		id: 'curves-linear',
		label: 'Straight boundary with 4 noise features',
		group: CURVES,
		description:
			'Points from the straight boundary of Decision Trees slide 93, plus 4 features of pure noise.',
		cite: { deck: 'ensembles', slide: [41, 42] },
		value: scenario({
			view: 'curves',
			curves: { source: 'linear', n: 150, noise: 0.1, extra: 4, seed: 1, trees: 60 }
		})
	},
	{
		id: 'compare-box',
		label: 'Box boundary: 25 trees against one',
		group: COMPARE,
		description:
			'Decision regions of one unpruned tree and of a forest, and how much each changes from one training set to another.',
		cite: { deck: 'ensembles', slide: [16, 24] },
		value: scenario({ view: 'compare' })
	},
	{
		id: 'compare-linear',
		label: 'Straight boundary: 25 trees against one',
		group: COMPARE,
		description:
			'A boundary no axis-parallel box follows: the single tree’s staircase against the forest’s vote.',
		cite: { deck: 'ensembles', slide: [16, 24] },
		value: scenario({
			view: 'compare',
			compare: { source: 'linear', n: 120, noise: 0.05, seed: 1, trees: 25, m: 1 }
		})
	}
];

export function presetById(id: string): Preset<RandomForestScenario> | undefined {
	return RANDOM_FOREST_PRESETS.find((p) => p.id === id);
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const FOREST_KEYS: (keyof RandomForestScenario)[] = [
	'data',
	'trees',
	'randomize',
	'subset',
	'bootstrap',
	'seed',
	'measure',
	'algorithm'
];

/** The preset the scenario shows, if any. */
export function matchPreset(s: RandomForestScenario): Preset<RandomForestScenario> | undefined {
	return RANDOM_FOREST_PRESETS.find((p) => {
		const v = p.value;
		if (v.view !== s.view) return false;
		if (s.view === 'curves') return same(v.curves, s.curves);
		if (s.view === 'compare') return same(v.compare, s.compare);
		if (!FOREST_KEYS.every((k) => same(v[k], s[k]))) return false;
		if (s.randomize === 'top-k') return v.topK === s.topK;
		return s.subset !== 'custom' || v.m === s.m;
	});
}
