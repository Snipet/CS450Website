import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'evaluation',
	title: 'Evaluating classifiers',
	summary:
		'Splits data into training, validation, and test sets and steps through the experimentation cycle, k-fold cross-validation, and grid search on a decision tree or k-NN, and tallies test records into a confusion matrix with its error rate and accuracy.',
	topic: 'ml',
	order: 20,
	cites: [
		{ deck: 'ml-intro', slide: [24, 26] },
		{ deck: 'decision-trees', slide: [61, 65] },
		{ deck: 'decision-trees', slide: [90, 92] }
	],
	keywords: [
		'training set',
		'validation set',
		'test set',
		'held-out data',
		'experimentation cycle',
		'hyperparameters',
		'parameters',
		'k-fold cross-validation',
		'cross_val_score',
		'grid search',
		'GridSearchCV',
		'max_depth',
		'min_samples_leaf',
		'error rate',
		'accuracy',
		'confusion matrix',
		'f11',
		'mean squared error',
		'generalization'
	]
};
