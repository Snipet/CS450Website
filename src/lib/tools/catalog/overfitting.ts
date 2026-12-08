import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'overfitting',
	title: 'Overfitting and underfitting',
	summary:
		'Fits a decision tree, k-NN, or a polynomial at every level of complexity on generated data and plots training and validation error with the level validation picks, compares a straight line with a curvy 1-NN boundary before and after more data (bias and variance), and classifies the mammal records with the trees M1 and M2.',
	topic: 'ml',
	order: 30,
	cites: [
		{ deck: 'decision-trees', slide: [66, 79] },
		{ deck: 'decision-trees', slide: 88 },
		{ deck: 'ml-intro', slide: 24 }
	],
	keywords: [
		'overfitting',
		'underfitting',
		'model complexity',
		'training error',
		'validation error',
		'test error',
		'generalization error',
		'bias',
		'variance',
		'noise',
		'mislabeled records',
		'representative samples',
		'tree depth',
		'number of nodes',
		'k-NN',
		'polynomial degree',
		'mean squared error',
		'M1',
		'M2',
		'mammal',
		'Occam’s razor'
	]
};
