/**
 * Practice drills for the final review's "Machine learning: general" topics
 * (Decision Trees slides 61–64 and 90–92, Machine Learning slide 24): a
 * confusion matrix with accuracy and error rate, and k-fold cross-validation
 * with the training, validation and test sets. Each drill is a component
 * with no required props; the metadata says what it asks.
 */

export interface DrillMeta {
	id: string;
	title: string;
	/** One line: what the drill asks. */
	description: string;
}

export const CONFUSION_MATRIX_DRILL: DrillMeta = {
	id: 'ml-confusion-matrix',
	title: 'Practice: confusion matrix, accuracy and error rate',
	description:
		'The actual and predicted classes of 10–16 test records (two or three classes), or a confusion matrix given as counts: the matrix f_{11}, f_{10}, f_{01}, f_{00} (or the totals read off it), then accuracy and error rate.'
};

export const CROSS_VALIDATION_DRILL: DrillMeta = {
	id: 'ml-cross-validation',
	title: 'Practice: k-fold cross-validation and the three data sets',
	description:
		'k-fold cross-validation of n numbered training examples: the examples one round holds out and how many it trains on, the models the cross-validation and a grid search train, what is averaged and the cross-validation score, and whether each of four steps uses the training, validation or test set.'
};
