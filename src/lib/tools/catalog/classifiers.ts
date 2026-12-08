import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'classifiers',
	title: 'Nearest neighbors and linear classifiers',
	summary:
		'Classifies a query point with k-nearest neighbors step by step (ranked neighbors, the vote, decision regions), draws a linear classifier sgn(w · x + b) with the points on its wrong side, computes class scores W x + b, and lists the supervised and unsupervised learning problems of the slides.',
	topic: 'ml',
	order: 10,
	cites: [
		{ deck: 'ml-intro', slide: [2, 11] },
		{ deck: 'ml-intro', slide: [16, 22] },
		{ deck: 'ml-intro', slide: [27, 47] }
	],
	keywords: [
		'supervised learning',
		'unsupervised learning',
		'classification',
		'regression',
		'training set',
		'test example',
		'learning',
		'inference',
		'pipeline',
		'nearest neighbor',
		'k-nearest neighbors',
		'k-NN',
		'distance',
		'vote',
		'decision regions',
		'outliers',
		'linear classifier',
		'sgn',
		'weights',
		'bias',
		'class scores',
		'linearly separable',
		'seismic data'
	]
};
