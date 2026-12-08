import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'bayes-rule',
	title: 'Bayes’ rule',
	summary:
		'Computes a posterior from a prior and two likelihoods with Bayes’ rule, step by step as on the slides, with the evidence from the law of total probability, a probability tree, and natural frequencies out of a population.',
	topic: 'bayes',
	order: 20,
	cites: [
		{ deck: 'bayes-inference', slide: [2, 8] },
		{ deck: 'bayes-inference', slide: 11 }
	],
	keywords: [
		'Bayes rule',
		'Bayes’ rule',
		'Bayes theorem',
		'prior',
		'posterior',
		'likelihood',
		'evidence',
		'law of total probability',
		'diagnostic probability',
		'causal probability',
		'Marie’s wedding',
		'wedding',
		'rain forecast',
		'screening test',
		'mammography',
		'false positive',
		'natural frequencies',
		'probability tree',
		'neutrino detector'
	]
};
