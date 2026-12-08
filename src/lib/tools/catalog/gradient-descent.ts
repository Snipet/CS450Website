import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'gradient-descent',
	title: 'Gradient descent',
	summary:
		'Steps through gradient descent on the one-weight loss w² from slide 14 for any learning rate, from crawling to overshooting and diverging, and counts the weight updates per epoch for a batch size.',
	topic: 'neural',
	order: 30,
	cites: [
		{ deck: 'neural-nets', slide: 14 },
		{ deck: 'neural-nets', slide: 16 }
	],
	keywords: [
		'gradient descent',
		'gradient',
		'learning rate',
		'alpha',
		'loss',
		'overshoot',
		'diverge',
		'stochastic gradient descent',
		'SGD',
		'batch',
		'mini-batch',
		'epoch',
		'hyperparameter'
	]
};
