import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'backtracking',
	title: 'Backtracking search for CSPs',
	summary:
		'Steps through RECURSIVE-BACKTRACKING on a CSP with a choice of variable ordering (MRV, degree), value ordering (least constraining value) and inference (forward checking, arc consistency), showing the search tree, the domains after each assignment, and counts of values tried and backtracks.',
	topic: 'csp',
	order: 20,
	cites: [
		{ deck: 'csp', slide: [12, 33] },
		{ deck: 'csp-pm', slide: [5, 6] }
	],
	keywords: [
		'backtracking search',
		'RECURSIVE-BACKTRACKING',
		'SELECT-UNASSIGNED-VARIABLE',
		'ORDER-DOMAIN-VALUES',
		'minimum remaining values',
		'MRV',
		'most constrained variable',
		'most constraining variable',
		'degree heuristic',
		'least constraining value',
		'LCV',
		'forward checking',
		'inference',
		'maintaining arc consistency',
		'MAC',
		'constraint propagation',
		'map coloring',
		'n-queens',
		'search tree',
		'n! · mⁿ'
	]
};
