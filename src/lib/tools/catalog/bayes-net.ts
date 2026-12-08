import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'bayes-net',
	title: 'Bayesian networks',
	summary:
		'Draws a Bayesian network with its CPTs, answers whether two variables are independent given others by marking active and blocked paths, counts the numbers each node needs, multiplies out a full assignment, runs inference by enumeration step by step, and builds a network from a variable ordering.',
	topic: 'bayes',
	order: 40,
	cites: [
		{ deck: 'bayes-nets', slide: [6, 16] },
		{ deck: 'bayes-nets', slide: [17, 23] },
		{ deck: 'bayes-nets', slide: [24, 34] }
	],
	keywords: [
		'Bayesian network',
		'Bayes net',
		'graphical model',
		'CPT',
		'conditional probability table',
		'burglar alarm',
		'burglary',
		'earthquake',
		'JohnCalls',
		'MaryCalls',
		'conditional independence',
		'causal chain',
		'common cause',
		'common effect',
		'non-descendants',
		'parents',
		'active path',
		'blocked path',
		'parameter count',
		'compactness',
		'chain rule',
		'inference by enumeration',
		'variable ordering',
		'car diagnosis'
	]
};
