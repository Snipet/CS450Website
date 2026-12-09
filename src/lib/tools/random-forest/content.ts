/**
 * Statements and questions from the Ensemble Methods deck about random
 * forests, shown under the random forest tool with their slides. The text
 * uses the inline markup (rich-text.ts): X_{i} subscripts, identifiers in
 * backticks.
 */
import type { Citation } from '$lib/lectures';

export interface NoteSection {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
	preset?: { id: string; label: string };
}

export const NOTES: readonly NoteSection[] = [
	{
		id: 'idea',
		title: 'The idea',
		cite: { deck: 'ensembles', slide: [39, 40] },
		points: [
			'Random forests are designed for decision tree classifiers (bagging and boosting can be applied to other learning algorithms).',
			'An example of manipulating the input features: the forest combines the predictions of multiple decision trees, each induced from an independent set of random vectors.',
			'Random forests are generated from a fixed probability distribution, unlike boosting.',
			'Bagging using decision trees is a special case of random forests.',
			'Step 1: create random vectors D_{1} … D_{t} from the original training data D; Step 2: use each random vector to build a decision tree T_{1} … T_{t}; Step 3: combine the trees into T*.'
		],
		preset: { id: 'tennis-bagged', label: 'Play Tennis: bagged trees (m = d)' }
	},
	{
		id: 'algorithm',
		title: 'The algorithm',
		cite: { deck: 'ensembles', slide: 41 },
		points: [
			'“Normal” decision tree induction uses the full set of features to determine each split.',
			'Forest-RI injects randomness: a random subset of features is selected to determine each split.',
			'A subset of size log₂d + 1 for d features is commonly used; scikit-learn’s default for classification is sqrt(d).',
			'Each tree is grown to full size, without pruning.',
			'The overall prediction is the majority vote of all individually trained trees. Different variations of random forests exist.'
		],
		preset: { id: 'tennis-forest', label: 'Play Tennis: 5 trees, m = ⌊√4⌋ = 2' }
	},
	{
		id: 'sklearn',
		title: 'Random forests in scikit-learn',
		cite: { deck: 'ensembles', slide: 42 },
		points: [
			'`RandomForestClassifier` has the same hyperparameters as a single tree, plus these.',
			'`n_estimators`: how many trees to grow; more rarely hurts, but costs time.',
			'`max_features`: how many randomly chosen features each split may consider; the default for classification is sqrt(d).',
			'`bootstrap`: True by default: each tree trains on a bootstrap sample (bagging).'
		],
		preset: { id: 'curves-box', label: 'Box boundary with 2 noise features' }
	},
	{
		id: 'oob',
		title: 'Out-of-bag error',
		cite: { deck: 'ensembles', slide: 43 },
		points: [
			'Each bootstrap sample leaves out about 37% of the training examples.',
			'Predict each example using only the trees that never saw it: those predictions are honest, since the example was not used to train those trees.',
			'`oob_score=True` makes the forest report this as `oob_score_`: a validation estimate with no separate split and no extra training, similar in spirit to cross-validation.'
		],
		preset: { id: 'tennis-vote', label: 'Play Tennis: the vote and out-of-bag error' }
	},
	{
		id: 'importance',
		title: 'Feature importance',
		cite: { deck: 'ensembles', slide: 44 },
		points: [
			'`feature_importances_`: how much each feature’s splits reduce impurity, averaged over all trees; the scores sum to 1, and higher means the forest relied on the feature more.',
			'Read it with care: correlated features share the credit, so each looks less important; features with many possible split points tend to score higher; it is computed from the training data, not from held-out data.',
			'Permutation importance (`sklearn.inspection`) measures the drop in held-out accuracy instead.'
		],
		preset: { id: 'mammal-vote', label: 'Mammals: the vote, out-of-bag error, importance' }
	},
	{
		id: 'trees',
		title: 'Forests and single trees',
		cite: { deck: 'ensembles', slide: [16, 24] },
		points: [
			'Ensemble methods work best with unstable classifiers such as decision trees, which are sensitive to minor perturbations in the training set and have high variability.',
			'Bagging helps to reduce variance, and is robust to minor perturbations in the training set.',
			'In Table 5.5 (slide 45) random forests average 85.36% accuracy over 24 data sets against 81.65% for a single decision tree.'
		],
		preset: { id: 'compare-box', label: 'Box boundary: 25 trees against one' }
	}
];

export interface SlideQuestion {
	id: string;
	question: string;
	answer: string;
	cite: Citation;
	preset?: { id: string; label: string };
}

export const QUESTIONS: readonly SlideQuestion[] = [
	{
		id: 'subset-size',
		question: 'How large should the subset of features be?',
		answer:
			'A subset of size log₂d + 1 for d features is commonly used; scikit-learn’s default for classification is sqrt(d). For the 10 restaurant attributes: ⌊log₂ 10 + 1⌋ = 4, or ⌊√10⌋ = 3.',
		cite: { deck: 'ensembles', slide: 41 },
		preset: { id: 'restaurant-forest', label: 'Restaurant: 10 features, m = ⌊log₂ 10 + 1⌋ = 4' }
	},
	{
		id: 'randomness',
		question: 'How to introduce randomness into decision tree induction?',
		answer:
			'Instead of choosing the best splitting attribute at each node, randomly choose one of the top k attributes for splitting. Random forests instead draw a random subset of features at each split.',
		cite: { deck: 'ensembles', slide: 15 },
		preset: { id: 'tennis-top-k', label: 'Play Tennis: one of the top 2 splits' }
	}
];
