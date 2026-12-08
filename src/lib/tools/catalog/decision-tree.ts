import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'decision-tree',
	title: 'Decision trees',
	summary:
		'Builds decision trees with ID3 and Hunt’s algorithm step by step with entropy, Gini and gain tables, classifies records along a highlighted path, lists a tree’s rules, prunes with a validation set, and draws decision regions against a linear boundary.',
	topic: 'trees',
	order: 10,
	cites: [
		{ deck: 'decision-trees', slide: [5, 20] },
		{ deck: 'decision-trees', slide: [27, 60] },
		{ deck: 'decision-trees', slide: [66, 89] },
		{ deck: 'decision-trees', slide: [93, 97] },
		{ deck: 'ml-intro', slide: [13, 15] }
	],
	keywords: [
		'decision tree',
		'ID3',
		'Hunt’s algorithm',
		'entropy',
		'information gain',
		'Gini',
		'misclassification error',
		'gain ratio',
		'split',
		'threshold',
		'root node',
		'internal node',
		'leaf',
		'rules',
		'classify',
		'overfitting',
		'pre-pruning',
		'post-pruning',
		'reduced error pruning',
		'Occam’s razor',
		'decision regions',
		'Play Tennis',
		'restaurant'
	]
};
