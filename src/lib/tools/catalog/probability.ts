import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'probability',
	title: 'Probability distributions',
	summary:
		'Computes marginals, conditional distributions (select and renormalize), event probabilities, the chain rule, and independence checks from a joint distribution table.',
	topic: 'bayes',
	order: 10,
	cites: [
		{ deck: 'probability', slide: [10, 16] },
		{ deck: 'probability', slide: [17, 25] },
		{ deck: 'probability', slide: [26, 29] }
	],
	keywords: [
		'probability',
		'joint distribution',
		'atomic event',
		'random variable',
		'event',
		'axioms',
		'marginal',
		'marginalization',
		'summing out',
		'conditional probability',
		'conditional distribution',
		'normalization',
		'normalization constant',
		'product rule',
		'chain rule',
		'independence',
		'conditional independence',
		'mutually exclusive',
		'Cavity',
		'Toothache',
		'Catch',
		'dice'
	]
};
