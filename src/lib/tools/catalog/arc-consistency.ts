import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'arc-consistency',
	title: 'Arc consistency',
	summary:
		'Traces arc consistency step by step, on a constraint network with the to-do list of arcs ⟨X, c⟩ and domain splitting, or as AC-3 with its queue of arcs X → Y, showing the values each arc deletes, the arcs added back, and the outcome.',
	topic: 'csp',
	order: 30,
	cites: [
		{ deck: 'csp-pm', slide: [9, 17] },
		{ deck: 'csp', slide: [34, 42] }
	],
	keywords: [
		'arc consistency',
		'arc consistent',
		'generalized arc consistency',
		'GAC',
		'AC-3',
		'REMOVE-INCONSISTENT-VALUES',
		'to-do list',
		'TDA',
		'constraint network',
		'domain consistency',
		'revisit',
		'outcomes',
		'empty domain',
		'unique solution',
		'domain splitting',
		'constraint propagation',
		'scheduling',
		'crossword',
		'map coloring',
		'path consistency'
	]
};
