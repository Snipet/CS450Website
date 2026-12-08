import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'random-forest',
	title: 'Random forests',
	summary:
		'Grows a random forest tree by tree, each on a bootstrap sample with a random subset of m features at every split, votes on records, reports out-of-bag error and feature importance, plots error against the number of trees and m, and sets a forest’s decision regions beside a single tree’s.',
	topic: 'trees',
	order: 30,
	cites: [
		{ deck: 'ensembles', slide: [39, 44] },
		{ deck: 'ensembles', slide: 15 },
		{ deck: 'ensembles', slide: [16, 24] }
	],
	keywords: [
		'random forest',
		'Forest-RI',
		'bootstrap sample',
		'bagging',
		'random subset of features',
		'max_features',
		'n_estimators',
		'sqrt(d)',
		'log2 d + 1',
		'majority vote',
		'out-of-bag error',
		'OOB',
		'feature importance',
		'variance',
		'decision regions',
		'top k'
	]
};
