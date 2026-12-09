/**
 * Statements and questions from the Decision Trees deck shown under the
 * decision tree tool, each with the slides it comes from. The text uses the
 * inline markup (rich-text.ts): X_{i} subscripts, identifiers in backticks.
 */
import type { Citation } from '$lib/lectures';

export interface NoteSection {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
	/** A preset that shows the section. */
	preset?: { id: string; label: string };
}

export const NOTES: readonly NoteSection[] = [
	{
		id: 'structure',
		title: 'Tree structure',
		cite: { deck: 'decision-trees', slide: 14 },
		points: [
			'A root node has no incoming edges and zero or more outgoing edges.',
			'Internal nodes each have exactly one incoming edge and two or more outgoing edges.',
			'Leaf (terminal) nodes each have exactly one incoming edge and no outgoing edges; each leaf is assigned a class label.',
			'Non-terminal nodes contain attribute test conditions to separate records that have different characteristics.',
			'Classifying a record takes O(d) tests, d the depth of the tree (slide 97).'
		],
		preset: { id: 'model-1', label: 'Model #1 and the slide 8 record' }
	},
	{
		id: 'hunt',
		title: 'Hunt’s algorithm',
		cite: { deck: 'decision-trees', slide: [16, 20] },
		points: [
			'D_{t} is the set of training records that reach a node t.',
			'If all records in D_{t} belong to the same class y_{t}, t is a leaf node labelled y_{t}.',
			'If D_{t} is empty, t is a leaf node whose class is the majority class of the records in its parent.',
			'If D_{t} contains records of more than one class, use an attribute test to split the data into smaller subsets, and apply the procedure to each subset.',
			'If all records in D_{t} have identical attributes except for the class label, declare a leaf with the majority class of D_{t}.',
			'The split is chosen greedily (the immediate best option); for now, splitting goes on until it cannot.'
		],
		preset: { id: 'loan-hunt', label: 'Hunt’s algorithm: growing a tree' }
	},
	{
		id: 'id3',
		title: 'ID3',
		cite: { deck: 'decision-trees', slide: [44, 45] },
		points: [
			'ID3(examples, attributes): all examples in one class → a leaf with that class; no attributes left → a leaf with the majority class.',
			'Otherwise choose the attribute with the highest information gain; if even the best gain is 0, return a leaf with the majority class.',
			'Make one branch for each value of that attribute seen in the examples (values with no examples get no branch), and recurse on each branch with that attribute removed.',
			'Greedy: a split, once chosen, is never revisited. Each attribute is used at most once on any path. Gain is recomputed from scratch at each node.',
			'Ties: pick one rule (for example, the first attribute listed) and use it every time. Predicting an unseen attribute value: return the majority class at that node.',
			'ID3 handles categorical attributes only; continuous attributes must be split at a threshold (C4.5) or binned first.'
		],
		preset: { id: 'tennis-id3', label: 'Play Tennis: ID3' }
	},
	{
		id: 'impurity',
		title: 'Impurity and gain',
		cite: { deck: 'decision-trees', slide: [28, 38] },
		points: [
			'Entropy(n) = −Σ p_{i} log₂ p_{i}; Gini(n) = 1 − Σ [p_{i}]²; MisclassificationError(n) = 1 − max p_{i}, with p_{i} the fraction of records in class i and 0 log 0 = 0.',
			'Each measure scores how mixed a node is: lower means purer. The higher the impurity, the higher the entropy.',
			'Δ(gain) = I(parent) − Σ_{j} (N(v_{j})/N) I(v_{j}): the impurity of the parent minus the weighted impurity of the children. Larger gain means a better split.',
			'Information gain is the gain with entropy as the impurity measure: Entropy(S) − Σ_{i} (|S_{i}|/|S|) E(S_{i}).',
			'The measures are consistent, but the attribute chosen as the test condition may vary with the measure.'
		],
		preset: { id: 'spam-gain', label: 'Spam: information gain of each feature' }
	},
	{
		id: 'splits',
		title: 'Splitting attributes',
		cite: { deck: 'decision-trees', slide: [22, 25] },
		points: [
			'Nominal attributes: a multiway split (as many partitions as distinct values) or a binary split grouping the values. CART only creates binary splits.',
			'Ordinal attributes: groupings must not violate the order (Shirt Size {Small, Large} | {Medium, Extra Large} is not allowed).',
			'Continuous attributes: a binary comparison test (A ≤ v) or (A > v) over all candidate positions v, or a multiway split into ranges v_{i} ≤ A < v_{i+1}.',
			'Brute force tries every value as v: O(n) candidates, each needing a pass over the records, O(n²). Sorting first makes it O(n log n); the candidates are the midpoints between adjacent records (slides 39–41).'
		],
		preset: { id: 'loan-income', label: 'Splitting Annual Income' }
	},
	{
		id: 'gain-ratio',
		title: 'Gain ratio',
		cite: { deck: 'decision-trees', slide: [42, 43] },
		points: [
			'Entropy and Gini favor attributes with a large number of distinct values: a Student ID split gives perfectly pure children and the greatest gain, but should have been removed as a predictor.',
			'Fixes: restrict tests to binary splits (CART), or use the gain ratio.',
			'GainRatio = Δ_{info} / Split_{Info}, Split_{Info} = −Σ P(v_{i}) log₂ P(v_{i}) over the k partitions. Many partitions make Split_{Info} larger and reduce the gain ratio. C4.5 uses the gain ratio.'
		],
		preset: { id: 'car-gain-ratio', label: 'Gain ratio against many values' }
	},
	{
		id: 'overfitting',
		title: 'Overfitting',
		cite: { deck: 'decision-trees', slide: [66, 79] },
		points: [
			'Overfitting: the model memorizes the training set: a very low error rate on training data, a high error rate on test data.',
			'Training errors are misclassifications of training records; generalization (test) errors are made on previously unseen records.',
			'A small tree underfits: large training and test error. A tree that grows too large overfits: training error falls while test error rises.',
			'Reasons: noise (for example mislabeled records) and a lack of representative samples. The deeper the tree, the smaller the subsets its splits are based on.'
		],
		preset: { id: 'noisy-overfit', label: 'Overfitting with noisy data' }
	},
	{
		id: 'pruning',
		title: 'Pruning',
		cite: { deck: 'decision-trees', slide: [80, 89] },
		points: [
			'Pruning removes subtrees that are likely due to noise and sample variance; the pruned tree is no longer consistent with the training set.',
			'Pre-pruning (early stopping): stop when a partition has fewer records than a threshold, when the gain is not worth the split, or when the tree reaches a depth limit (scikit-learn: `max_depth`, `min_samples_leaf`, `min_samples_split`, `min_impurity_decrease`). Computationally efficient, but stopping too early fails to create the most effective trees.',
			'Post-pruning grows the tree to its maximum size, then prunes the branches likely due to overfitting. It tends to give better results, but costs more because the entire tree is grown.',
			'Reduced error pruning: starting at the leaves, each node is replaced with its most popular class; if the accuracy on a validation set (set aside from the training set) is not affected, the change is kept.',
			'Cost complexity pruning compares pruned subtrees on a validation sample using a penalty α for tree size (scikit-learn: `ccp_alpha`).',
			'Smaller trees are easier to interpret and generalize better.'
		],
		preset: { id: 'm1-prune', label: 'Reduced-error pruning of M1' }
	},
	{
		id: 'occam',
		title: 'Occam’s Razor',
		cite: { deck: 'decision-trees', slide: 88 },
		points: [
			'Given two models with the same generalization (test) error, the simpler model is preferred over the more complex one.',
			'Additional components in a more complex model have a greater chance of being fitted purely by chance.'
		],
		preset: { id: 'm2-test', label: 'Model M2 on the test set' }
	},
	{
		id: 'regions',
		title: 'Trees and linear models',
		cite: { deck: 'decision-trees', slide: [93, 95] },
		points: [
			'A tree’s tests on numeric attributes cut the space with axis-parallel lines, so its decision regions are boxes.',
			'When the true boundary is a straight diagonal line, a linear model separates the regions; a tree only approximates it with a staircase.',
			'When the true regions are boxes, a linear model cannot separate them, and a tree can.'
		],
		preset: { id: 'box-boundary', label: 'A box-shaped boundary' }
	},
	{
		id: 'strengths',
		title: 'Strengths and weaknesses',
		cite: { deck: 'decision-trees', slide: [96, 97] },
		points: [
			'Trees are easy to explain, can be displayed graphically and read by a non-expert, may mirror human decision-making, and handle qualitative predictors without dummy variables.',
			'Inexpensive to construct and extremely fast at classifying unknown records: O(d), d the depth.',
			'Redundant attributes do not hurt accuracy: once one of two redundant attributes is used, the other is not chosen. Trees are nonparametric: no assumptions about probability distributions.',
			'Trees usually do not have the predictive accuracy of other methods; aggregating many trees (bagging, boosting, random forests) improves it.'
		]
	}
];

export interface Question {
	id: string;
	question: string;
	cite: Citation;
	answer: string;
	preset?: { id: string; label: string };
}

export const QUESTIONS: readonly Question[] = [
	{
		id: 'which-tree',
		question:
			'Exponentially many decision trees can be built. Which is best, and how is the tree constructed?',
		cite: { deck: 'decision-trees', slide: [7, 15] },
		answer:
			'Some trees will be more accurate than others, and trying every possible tree is computationally infeasible. Tree induction algorithms (Hunt’s algorithm, CART, ID3, C4.5) use a greedy strategy: at each node, the split that is best right now.'
	},
	{
		id: 'combinations',
		question:
			'Hunt’s algorithm works if every combination of attribute values is present. Realistic or unrealistic?',
		cite: { deck: 'decision-trees', slide: 18 },
		answer:
			'Unrealistic: n binary attributes already need at least 2ⁿ records. In the loan data no record has Home Owner = Yes, Marital Status = Single, Annual Income = 60K; such a node is empty, and Hunt’s algorithm labels it with its parent’s majority class.'
	},
	{
		id: 'unique',
		question:
			'It also needs each combination of attribute values to have a unique class label. Realistic or unrealistic?',
		cite: { deck: 'decision-trees', slide: [18, 19] },
		answer:
			'Unrealistic: two people can both have Home Owner = Yes, Single, 125K, and one defaulted while the other did not. No test separates them, so the node becomes a leaf with their majority class.',
		preset: { id: 'loan-identical', label: 'Identical records, different classes' }
	},
	{
		id: 'what-to-split',
		question:
			'What to split on: Home Owner, Marital Status (multiway or binary?), or Annual Income (multiway or binary?)',
		cite: { deck: 'decision-trees', slide: [26, 41] },
		answer:
			'Compare the gains. With Gini, Marital Status (multiway, or {Single, Divorced} | {Married}) and Annual Income ≤ 97.5K both gain 0.12, and Home Owner 0.077. Ties go to the attribute listed first, here Marital Status.',
		preset: { id: 'loan-income', label: 'Splitting Annual Income' }
	},
	{
		id: 'pure-child',
		question: 'How “impure” is the node a split would create with Class0: 0 and Class1: 6?',
		cite: { deck: 'decision-trees', slide: 35 },
		answer: 'Not at all: it is node N1, with Gini, entropy and misclassification error all 0.',
		preset: { id: 'n1', label: 'N1: 0 and 6' }
	},
	{
		id: 'next-day',
		question: 'Is the next day a good day to play?',
		cite: { deck: 'decision-trees', slide: [46, 48] },
		answer:
			'Apply the finished tree to the day: look at Outlook; if Sunny, at Humidity (High: No, Normal: Yes); if Overcast, Yes; if Rain, at Wind (Weak: Yes, Strong: No).',
		preset: { id: 'tennis-tree', label: 'The Play Tennis tree' }
	},
	{
		id: 'better-model',
		question: 'Which model is better: the simple one or the complex one?',
		cite: { deck: 'decision-trees', slide: [71, 88] },
		answer:
			'The one with the lower generalization error, not the lower training error. M1 fits every training record but has 30% test error; M2 has 20% training error and 10% test error. Between two models with the same test error, Occam’s Razor prefers the simpler.',
		preset: { id: 'm1-test', label: 'Model M1 on the test set' }
	},
	{
		id: 'faster',
		question: 'Which is faster, pre-pruning or post-pruning?',
		cite: { deck: 'decision-trees', slide: [81, 83] },
		answer:
			'Pre-pruning. Post-pruning is more computationally expensive because the entire tree is grown first, though it tends to give better results.'
	},
	{
		id: 'linear',
		question:
			'A linear model can perfectly separate two regions split by a straight line. What about a decision tree?',
		cite: { deck: 'decision-trees', slide: 93 },
		answer:
			'A decision tree cannot separate them exactly: its boundaries are axis-parallel, so it approximates the diagonal with a staircase of boxes.',
		preset: { id: 'linear-boundary', label: 'A straight boundary' }
	},
	{
		id: 'nonlinear',
		question: 'A linear model cannot separate box-shaped regions. What about a decision tree?',
		cite: { deck: 'decision-trees', slide: 94 },
		answer: 'A decision tree can: X1 < −1 on one side, then X2 ≥ 1, gives exactly the boxes.',
		preset: { id: 'box-boundary', label: 'A box-shaped boundary' }
	}
];
