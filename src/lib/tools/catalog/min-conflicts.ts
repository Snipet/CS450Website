import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'min-conflicts',
	title: 'Min-conflicts local search',
	summary:
		'Runs min-conflicts hill climbing on n-queens: shows the conflicts of every square, the conflicted column chosen and its new row, h after each move, and local minima.',
	topic: 'csp',
	order: 50,
	cites: [{ deck: 'csp', slide: [49, 51] }],
	keywords: [
		'min-conflicts',
		'local search',
		'hill climbing',
		'n-queens',
		'8-queens',
		'h',
		'number of conflicts',
		'complete state',
		'local minimum',
		'conflicted variable'
	]
};
