import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'ensembles',
	title: 'Ensemble methods',
	summary:
		'Computes the error of a majority vote of independent base classifiers, steps through bagging and AdaBoost with decision stumps on the slides’ data (bootstrap samples, weights, ε, α, and the vote tables), and sets bootstrap samples beside reweighted examples.',
	topic: 'trees',
	order: 20,
	cites: [
		{ deck: 'ensembles', slide: [2, 16] },
		{ deck: 'ensembles', slide: [17, 24] },
		{ deck: 'ensembles', slide: [25, 38] },
		{ deck: 'ensembles', slide: [45, 46] }
	],
	keywords: [
		'ensemble',
		'base classifier',
		'majority vote',
		'voting',
		'independent classifiers',
		'conditions for success',
		'bagging',
		'bootstrap',
		'bootstrap aggregating',
		'decision stump',
		'boosting',
		'AdaBoost',
		'weights',
		'importance α',
		'weighted error',
		'class labels',
		'out of bag',
		'Table 5.5'
	]
};
