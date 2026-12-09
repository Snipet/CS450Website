/**
 * Presets for the decision tree tool: the data sets and trees of the
 * Decision Trees deck (and the restaurant example of the Machine Learning
 * deck) with the settings that reproduce a slide.
 */
import type { Preset } from '$lib/components/ui/types';
import {
	CAR_DATA,
	FIGURE_4_20_DATA,
	FIGURE_4_20_TREE,
	LOAN_DATA,
	LOAN_MODEL_1,
	LOAN_MODEL_2,
	MAMMAL_DATA,
	MAMMAL_TREE,
	MODEL_M1,
	MODEL_M2,
	RESTAURANT_DATA,
	RESTAURANT_TREE,
	SPAM_DATA,
	TENNIS_DATA,
	TENNIS_TREE,
	parseDataset
} from '$lib/theory/trees';
import { defaultRecord } from './classify';
import {
	type DecisionTreeScenario,
	type DecisionTreeState,
	defaultDecisionTreeState
} from './state';

/** The loan table with an 11th record identical to Tid 1 but with the other class (slide 18). */
export const LOAN_CONFLICT_DATA = `${LOAN_DATA.split('\ntest:')[0].replace(
	'# Loan data (Decision Trees, slide 5)',
	'# Loan data (Decision Trees, slide 5) with a record like Tid 1 that defaulted (slide 18)'
)}
11, Yes, Single, 125K, Yes`;

/** The mammal table with the records of slide 76 as the validation set. */
export const MAMMAL_VALIDATION_DATA = MAMMAL_DATA.replace(
	'# Mammal classification (Decision Trees, slides 49 and 75–76)',
	'# Mammal classification (Decision Trees, slides 75–76); the records of slide 76 as the validation set'
).replace('\ntest:\n', '\nvalidation:\n');

function scenario(patch: Partial<DecisionTreeScenario>): DecisionTreeScenario {
	const full: Partial<DecisionTreeState> = defaultDecisionTreeState();
	delete full.steps;
	const d = full as DecisionTreeScenario;
	const data = patch.data ?? d.data;
	const parsed = parseDataset(data).data;
	return {
		...d,
		...patch,
		data,
		record: patch.record ?? (parsed ? defaultRecord(parsed) : d.record),
		regions: { ...d.regions, ...(patch.regions ?? {}) }
	};
}

const ID3 = 'ID3 and information gain';
const HUNT = 'Hunt’s algorithm and splits';
const CLASSIFY = 'Applying a tree';
const PRUNE = 'Overfitting and pruning';
const REGIONS = 'Decision regions';
const IMPURITY = 'Impurity';

export const DECISION_TREE_PRESETS: readonly Preset<DecisionTreeScenario>[] = [
	{
		id: 'tennis-id3',
		group: ID3,
		label: 'Play Tennis: ID3',
		description:
			'Outlook has the highest gain at the root (0.247); Humidity at Sunny and Wind at Rain (0.971). Every leaf is pure, so the recursion stops.',
		cite: { deck: 'decision-trees', slide: [46, 48] },
		value: scenario({ view: 'build', data: TENNIS_DATA })
	},
	{
		id: 'spam-gain',
		group: ID3,
		label: 'Spam: information gain of each feature',
		description:
			'IG_{SW} = 1 − 0 = 1, IG_{US} = 1 − .9183 = .0817, IG_{CI} = 1 − 1 = 0: Suspicious Words is the best split.',
		cite: { deck: 'decision-trees', slide: [32, 33] },
		value: scenario({ view: 'build', data: SPAM_DATA, decimals: 4 })
	},
	{
		id: 'mammals-gini',
		group: ID3,
		label: 'Mammals: the complete example with Gini',
		description:
			'Root Gini .32; gains Gives Birth .08, 4-legged .12, Hibernates .0033 (the slide prints .0032 from Gini .278 rounded), Body Temp .08. Below 4-legged, Gives Birth and Body Temp tie at .5; Gives Birth, evaluated first, is chosen.',
		cite: { deck: 'decision-trees', slide: [49, 59] },
		value: scenario({ view: 'build', data: MAMMAL_DATA, measure: 'gini', decimals: 4 })
	},
	{
		id: 'restaurant-id3',
		group: ID3,
		label: 'Restaurant: ties and an empty branch',
		description:
			'Patrons has the highest gain (0.541). Under Patrons = Full five attributes tie at 0.252 and Hungry, listed first, is chosen; under Type no example is French, so ID3 makes no French branch.',
		cite: { deck: 'ml-intro', slide: [13, 14] },
		value: scenario({ view: 'build', data: RESTAURANT_DATA })
	},
	{
		id: 'car-gain-ratio',
		group: ID3,
		label: 'Gain ratio against many values',
		description:
			'Student ID has the largest gain (1.0) and pure children; gain ratio divides by Split_{Info} (log₂ 20 = 4.32) and picks Car Type (0.408 against 0.231).',
		cite: { deck: 'decision-trees', slide: [42, 43] },
		value: scenario({ view: 'build', data: CAR_DATA, criterion: 'gain-ratio', decimals: 4 })
	},
	{
		id: 'loan-hunt',
		group: HUNT,
		label: 'Hunt’s algorithm: growing a tree',
		description:
			'Home Owner chosen by hand at the root, then the best split by Gini: Marital Status {Single, Divorced} | {Married}, then Annual Income at 77.5K (slide 17 writes 80K, the midpoint of 75K and 85K over all ten records; same partition).',
		cite: { deck: 'decision-trees', slide: [16, 17] },
		value: scenario({
			view: 'build',
			data: LOAN_DATA,
			algorithm: 'hunt',
			measure: 'gini',
			nominal: 'binary',
			choices: { '': 'Home Owner in Yes' }
		})
	},
	{
		id: 'loan-income',
		group: HUNT,
		label: 'Splitting Annual Income',
		description:
			'The sorted incomes, every split position with the class counts on each side, and the weighted Gini: 97.5 is best (0.300). Only the class-change positions 80 and 97.5 need checking.',
		cite: { deck: 'decision-trees', slide: [39, 41] },
		value: scenario({
			view: 'build',
			data: LOAN_DATA,
			algorithm: 'hunt',
			measure: 'gini',
			open: ['Annual Income']
		})
	},
	{
		id: 'loan-identical',
		group: HUNT,
		label: 'Identical records, different classes',
		description:
			'Record 11 matches Tid 1 on every attribute but defaulted. No test separates them, so Hunt’s algorithm makes a leaf with their majority class (a 1–1 tie: Yes, listed first).',
		cite: { deck: 'decision-trees', slide: [18, 19] },
		value: scenario({ view: 'build', data: LOAN_CONFLICT_DATA, algorithm: 'hunt', measure: 'gini' })
	},
	{
		id: 'restaurant-depth',
		group: HUNT,
		label: 'Pre-pruning: depth limit 2',
		description:
			'The same data as the restaurant preset with the tree stopped at depth 2: the nodes at depth 2 become leaves with their majority class.',
		cite: { deck: 'decision-trees', slide: [81, 82] },
		value: scenario({ view: 'build', data: RESTAURANT_DATA, maxDepth: 2 })
	},
	{
		id: 'model-1',
		group: CLASSIFY,
		label: 'Model #1 and the slide 8 record',
		description:
			'Start from the root: Home Owner = No, then Marital Status = Married, reaching the leaf No: predict that this person will not default.',
		cite: { deck: 'decision-trees', slide: [8, 13] },
		value: scenario({ view: 'classify', data: LOAN_DATA, source: 'text', tree: LOAN_MODEL_1 })
	},
	{
		id: 'model-2',
		group: CLASSIFY,
		label: 'Model #2',
		description:
			'A different tree that is also consistent with the training data: there can be more than one tree that fits the same data.',
		cite: { deck: 'decision-trees', slide: 6 },
		value: scenario({ view: 'classify', data: LOAN_DATA, source: 'text', tree: LOAN_MODEL_2 })
	},
	{
		id: 'tennis-tree',
		group: CLASSIFY,
		label: 'The Play Tennis tree',
		description: 'The finished ID3 tree of slide 48 applied to a day of the table.',
		cite: { deck: 'decision-trees', slide: 48 },
		value: scenario({ view: 'classify', data: TENNIS_DATA, source: 'text', tree: TENNIS_TREE })
	},
	{
		id: 'mammal-rules',
		group: CLASSIFY,
		label: 'Mammal tree and its rules',
		description:
			'If 4-legged And GivesBirth Then Yes; If 4-legged And Not GivesBirth Then No; If Not 4-legged Then No.',
		cite: { deck: 'decision-trees', slide: [58, 59] },
		value: scenario({
			view: 'classify',
			data: MAMMAL_DATA,
			source: 'text',
			tree: MAMMAL_TREE,
			record: ['Warm', 'Yes', 'Yes', 'No']
		})
	},
	{
		id: 'restaurant-tree',
		group: CLASSIFY,
		label: 'Restaurant tree and example X4',
		description:
			'The slide 15 tree agrees with 11 of the 12 examples; X4 (Full, 10–30, hungry, alternative, not raining) reaches F, but its Wait is T.',
		cite: { deck: 'ml-intro', slide: [13, 15] },
		value: scenario({
			view: 'classify',
			data: RESTAURANT_DATA,
			source: 'text',
			tree: RESTAURANT_TREE,
			record: ['T', 'F', 'T', 'T', 'Full', '$', 'F', 'F', 'Thai', '10–30']
		})
	},
	{
		id: 'm1-test',
		group: PRUNE,
		label: 'Model M1 on the test set',
		description:
			'M1 fits the training data perfectly (0% training error, including the two mislabeled records Bat and Whale) but errs on Human, Dolphin and Spiny Anteater: 30% test error. Overfitting.',
		cite: { deck: 'decision-trees', slide: [75, 78] },
		value: scenario({ view: 'classify', data: MAMMAL_DATA, source: 'text', tree: MODEL_M1 })
	},
	{
		id: 'm2-test',
		group: PRUNE,
		label: 'Model M2 on the test set',
		description:
			'M2 misclassifies Bat and Whale (20% training error) and only Spiny Anteater, an exceptional case, on the test set (10%).',
		cite: { deck: 'decision-trees', slide: [75, 78] },
		value: scenario({ view: 'classify', data: MAMMAL_DATA, source: 'text', tree: MODEL_M2 })
	},
	{
		id: 'm1-prune',
		group: PRUNE,
		label: 'Reduced-error pruning of M1',
		description:
			'With the records of slide 76 as the validation set, replacing the 4 legged node by its most popular class (Yes, a 2–2 tie) raises validation accuracy from 7 to 9 of 10: the pruned tree is M2.',
		cite: { deck: 'decision-trees', slide: [75, 85] },
		value: scenario({ view: 'prune', data: MAMMAL_VALIDATION_DATA, source: 'text', tree: MODEL_M1 })
	},
	{
		id: 'noisy-overfit',
		group: PRUNE,
		label: 'Overfitting with noisy data',
		description:
			'Points from the box-shaped boundary with 15% of the labels flipped. Growing the tree drives training error to 0 while test error rises again.',
		cite: { deck: 'decision-trees', slide: [73, 74] },
		value: scenario({
			view: 'regions',
			regions: {
				source: 'box',
				n: 150,
				seed: 4,
				noise: 0.15,
				x: 'X1',
				y: 'X2',
				depth: null,
				line: false
			}
		})
	},
	{
		id: 'figure-4-20',
		group: REGIONS,
		label: 'Figure 4.20: nonlinear regions',
		description:
			'x < 0.43, then y < 0.47 on the left and y < 0.33 on the right: four axis-parallel boxes separate the circles from the triangles.',
		cite: { deck: 'decision-trees', slide: 95 },
		value: scenario({
			view: 'regions',
			data: FIGURE_4_20_DATA,
			source: 'text',
			tree: FIGURE_4_20_TREE,
			regions: {
				source: 'data',
				n: 120,
				seed: 1,
				noise: 0,
				x: 'x',
				y: 'y',
				depth: null,
				line: true
			}
		})
	},
	{
		id: 'linear-boundary',
		group: REGIONS,
		label: 'A straight boundary',
		description:
			'A linear model separates the two regions; a tree approximates the diagonal with a staircase of axis-parallel boxes.',
		cite: { deck: 'decision-trees', slide: 93 },
		value: scenario({
			view: 'regions',
			regions: {
				source: 'linear',
				n: 150,
				seed: 2,
				noise: 0,
				x: 'X1',
				y: 'X2',
				depth: 3,
				line: true
			}
		})
	},
	{
		id: 'box-boundary',
		group: REGIONS,
		label: 'A box-shaped boundary',
		description:
			'No straight line separates the regions; a tree with two splits (X1 < −1, then X2 ≥ 1) does.',
		cite: { deck: 'decision-trees', slide: 94 },
		value: scenario({
			view: 'regions',
			regions: {
				source: 'box',
				n: 150,
				seed: 3,
				noise: 0,
				x: 'X1',
				y: 'X2',
				depth: null,
				line: true
			}
		})
	},
	{
		id: 'n1',
		group: IMPURITY,
		label: 'N1: 0 and 6',
		description: 'A pure node: Gini, entropy and misclassification error are all 0.',
		cite: { deck: 'decision-trees', slide: 35 },
		value: scenario({ view: 'impurity', counts: [0, 6] })
	},
	{
		id: 'n2',
		group: IMPURITY,
		label: 'N2: 1 and 5',
		description: 'Gini 0.278, entropy 0.650, misclassification error 0.167.',
		cite: { deck: 'decision-trees', slide: 35 },
		value: scenario({ view: 'impurity', counts: [1, 5] })
	},
	{
		id: 'n3',
		group: IMPURITY,
		label: 'N3: 3 and 3',
		description:
			'Completely impure for two classes: Gini 0.5, entropy 1, misclassification error 0.5.',
		cite: { deck: 'decision-trees', slide: [35, 36] },
		value: scenario({ view: 'impurity', counts: [3, 3] })
	},
	{
		id: 'cards',
		group: IMPURITY,
		label: '52 playing cards',
		description:
			'Each card has probability 1/52: entropy log₂ 52 = 5.70. The slide rounds 1/52 to 0.019 and gets 5.65.',
		cite: { deck: 'decision-trees', slide: 29 },
		value: scenario({ view: 'impurity', uniform: 52 })
	},
	{
		id: 'suits',
		group: IMPURITY,
		label: 'Four suits',
		description: 'Each suit has probability ¼: entropy 2.',
		cite: { deck: 'decision-trees', slide: 29 },
		value: scenario({ view: 'impurity', uniform: 4, counts: [13, 13, 13, 13] })
	}
];

const BUILD_KEYS = [
	'data',
	'algorithm',
	'measure',
	'criterion',
	'nominal',
	'thresholds',
	'maxDepth',
	'minSplit',
	'minLeaf',
	'minGain'
] as const;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Whether the tree the view shows comes from the same inputs. */
function sameTree(p: DecisionTreeScenario, s: DecisionTreeScenario): boolean {
	if (p.data !== s.data || p.source !== s.source) return false;
	if (s.source === 'text') return p.tree === s.tree;
	return BUILD_KEYS.every((k) => p[k] === s[k]) && same(p.choices, s.choices);
}

/** The preset whose inputs for the current view equal `s`. */
export function matchPreset(s: DecisionTreeScenario): Preset<DecisionTreeScenario> | undefined {
	return DECISION_TREE_PRESETS.find((preset) => {
		const p = preset.value;
		if (p.view !== s.view) return false;
		switch (s.view) {
			case 'build':
				return BUILD_KEYS.every((k) => p[k] === s[k]) && same(p.choices, s.choices);
			case 'classify':
			case 'prune':
				return sameTree(p, s);
			case 'regions': {
				const a = p.regions;
				const b = s.regions;
				if (a.source !== b.source || a.depth !== b.depth) return false;
				if (b.source === 'data') return sameTree(p, s) && a.x === b.x && a.y === b.y;
				return a.n === b.n && a.seed === b.seed && a.noise === b.noise;
			}
			case 'impurity':
				return same(p.counts, s.counts) && p.uniform === s.uniform;
		}
	});
}

/** The preset with this id. */
export const presetById = (id: string): Preset<DecisionTreeScenario> | undefined =>
	DECISION_TREE_PRESETS.find((p) => p.id === id);
