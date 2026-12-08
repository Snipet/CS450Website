/**
 * Practice drills for the final review's "Decision trees and ensembles" topics
 * (Decision Trees and Ensemble Methods decks): building a decision tree with
 * ID3 from a small data set, and ensemble classification by majority and
 * α-weighted votes with the error of a vote of independent classifiers. Each
 * drill is a component with no required props; the metadata says what it asks.
 */

export interface DrillMeta {
	id: string;
	title: string;
	/** One line: what the drill asks. */
	description: string;
}

export const DECISION_TREE_DRILL: DrillMeta = {
	id: 'trees-id3',
	title: 'Practice: building a decision tree with ID3',
	description:
		'A data set of 6–10 examples with three or four categorical attributes and two classes: the entropy of the set, the information gain of each attribute and the root split, then the same for one branch of the root; the answer writes out every count and logarithm and draws the finished ID3 tree.'
};

export const ENSEMBLE_VOTE_DRILL: DrillMeta = {
	id: 'trees-ensemble-vote',
	title: 'Practice: ensemble votes and the error of a vote',
	description:
		'Predictions of three to seven base classifiers on a few test points: the majority-vote class at each point, the weighted sum Σ αᵢCᵢ(x) and class with the given AdaBoost α, and the probability that a majority of n independent classifiers with error ε is wrong.'
};
