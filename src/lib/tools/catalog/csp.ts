import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'csp',
	title: 'Constraint satisfaction problems',
	summary:
		'Shows map coloring, n-queens, cryptarithmetic, Sudoku, scheduling and a crossword as variables, domains and constraints, checks an assignment you edit against every constraint, and counts the assignment space and the solutions.',
	topic: 'csp',
	order: 10,
	cites: [
		{ deck: 'csp', slide: [3, 12] },
		{ deck: 'csp-pm', slide: [2, 10] },
		{ deck: 'csp-pm', slide: [17, 18] }
	],
	keywords: [
		'CSP',
		'constraint satisfaction',
		'variables',
		'domains',
		'constraints',
		'solution',
		'complete assignment',
		'consistent assignment',
		'map coloring',
		'Australia',
		'n-queens',
		'cryptarithmetic',
		'TWO + TWO = FOUR',
		'Sudoku',
		'Alldiff',
		'scheduling',
		'crossword',
		'constraint graph',
		'constraint network',
		'domain consistent',
		'unary constraint',
		'binary constraint',
		'hard constraints',
		'soft constraints',
		'generate-and-test',
		'assignment space'
	]
};
