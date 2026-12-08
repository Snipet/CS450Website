import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'csp-structure',
	title: 'CSP structure',
	summary:
		'Runs the tree-structured CSP algorithm step by step (root, linear order, backward removal, forward assignment) and cutset conditioning on the map, with the running times of both.',
	topic: 'csp',
	order: 40,
	cites: [
		{ deck: 'csp', slide: [43, 48] },
		{ deck: 'csp', slide: 55 }
	],
	keywords: [
		'tree-structured CSP',
		'constraint graph',
		'no loops',
		'backward removal',
		'forward assignment',
		'arc consistency',
		'O(nm²)',
		'cutset conditioning',
		'cutset',
		'nearly tree-structured',
		'map coloring',
		'complexity'
	]
};
