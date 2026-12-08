import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'naive-bayes',
	title: 'Naïve Bayes',
	summary:
		'Trains a bag-of-words naïve Bayes classifier on labeled documents (word counts, priors, add-k smoothing) or takes slide 26’s spam parameters, and classifies a message word by word with products and log probabilities.',
	topic: 'bayes',
	order: 30,
	cites: [
		{ deck: 'bayes-inference', slide: [12, 18] },
		{ deck: 'bayes-inference', slide: [25, 30] },
		{ deck: 'bayes-nets', slide: 5 }
	],
	keywords: [
		'naive Bayes',
		'naïve Bayes',
		'bag of words',
		'spam',
		'text classification',
		'document classification',
		'MAP decision',
		'likelihood',
		'prior',
		'maximum likelihood',
		'Laplace smoothing',
		'Laplacian smoothing',
		'add-k smoothing',
		'log probabilities',
		'underflow',
		'vocabulary'
	]
};
