/**
 * Statements and questions from Constraint Satisfaction Problems, slides
 * 43–48 and 55, shown under the CSP structure tool.
 */
import type { Citation } from '$lib/lectures';

export interface NoteSection {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
}

export const NOTES: readonly NoteSection[] = [
	{
		id: 'tree',
		title: 'Tree-structured CSPs',
		cite: { deck: 'csp', slide: [43, 46] },
		points: [
			'Certain kinds of CSPs can be solved without resorting to backtracking search.',
			'Tree-structured CSP: the constraint graph does not have any loops.',
			'Choose one variable as root, order variables from root to leaves such that every node’s parent precedes it in the ordering.',
			'Backward removal phase: check arc consistency starting from the rightmost node and going backwards.',
			'Forward assignment phase: select an element from the domain of each variable going left to right. A valid assignment is guaranteed because each arc is consistent.'
		]
	},
	{
		id: 'cutset',
		title: 'Nearly tree-structured CSPs',
		cite: { deck: 'csp', slide: 48 },
		points: [
			'Cutset conditioning: find a subset of variables whose removal makes the graph a tree, instantiate that set in all possible ways, prune the domains of the remaining variables and try to solve the resulting tree-structured CSP.',
			'Cutset size c gives runtime O(mᶜ (n − c) m²).'
		]
	},
	{
		id: 'complexity',
		title: 'Computational complexity of CSPs',
		cite: { deck: 'csp', slide: 55 },
		points: [
			'Tree-structured CSPs can be solved in O(nm²) time (n is the number of variables and m is the domain size).',
			'Backtracking search for general CSPs has worst-case complexity O(mⁿ): equivalent to brute-force search.'
		]
	}
];

export interface Question {
	id: string;
	question: string;
	cite: Citation;
	answer: string;
}

export const QUESTIONS: readonly Question[] = [
	{
		id: 'running-time',
		question:
			'If n is the number of variables and m is the domain size, what is the running time of this algorithm?',
		cite: { deck: 'csp', slide: 47 },
		answer:
			'O(nm²): arc consistency is checked once for every node in the graph (every node has one parent), which involves looking at pairs of domain values.'
	},
	{
		id: 'backtracking',
		question: 'What about backtracking search for general CSPs?',
		cite: { deck: 'csp', slide: 47 },
		answer: 'Worst case O(mⁿ).'
	}
];
