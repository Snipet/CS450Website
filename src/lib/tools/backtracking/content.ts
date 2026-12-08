/**
 * Statements and questions from the slides shown under the backtracking tool.
 */
import type { Citation } from '$lib/lectures';

export interface NoteSection {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
	preset?: { id: string; label: string };
}

export const NOTES: readonly NoteSection[] = [
	{
		id: 'formulation',
		title: 'Backtracking search',
		cite: { deck: 'csp', slide: [12, 14] },
		points: [
			'Standard search formulation: states are the variables and values assigned so far; the initial state is the empty assignment; an action assigns an unassigned variable a value that does not violate any constraint.',
			'Variable assignments are commutative: [WA = red then NT = green] is the same as [NT = green then WA = red]. Only assignments to a single variable are considered at each level, so there are only mⁿ leaves.',
			'Depth-first search for CSPs with single-variable assignments is called backtracking search.'
		],
		preset: { id: 'backtracking', label: 'Backtracking search' }
	},
	{
		id: 'variable',
		title: 'Which variable should be assigned next?',
		cite: { deck: 'csp', slide: [20, 23] },
		points: [
			'Most constrained variable: choose the variable with the fewest legal values, a.k.a. the minimum remaining values (MRV) heuristic.',
			'Most constraining variable (the degree heuristic): choose the variable that imposes the most constraints on the remaining variables; a tie-breaker among most constrained variables.'
		],
		preset: { id: 'degree', label: 'Most constraining variable' }
	},
	{
		id: 'value',
		title: 'In which order should its values be tried?',
		cite: { deck: 'csp', slide: 24 },
		points: [
			'Choose the least constraining value: the value that rules out the fewest values in the remaining variables.'
		],
		preset: { id: 'lcv', label: 'Least constraining value' }
	},
	{
		id: 'inference',
		title: 'Early detection of failure',
		cite: { deck: 'csp', slide: [26, 33] },
		points: [
			'Apply inference after each assignment to reduce the space of possible assignments and detect failure early.',
			'Forward checking: keep track of remaining legal values for unassigned variables; terminate search when any variable has no legal values.',
			'Forward checking propagates information from assigned to unassigned variables, but doesn’t provide early detection for all failures. Constraint propagation (arc consistency) repeatedly enforces constraints locally.'
		],
		preset: { id: 'forward-checking', label: 'Forward checking' }
	},
	{
		id: 'pm',
		title: 'Backtracking algorithms',
		cite: { deck: 'csp-pm', slide: [5, 6] },
		points: [
			'Systematically explore D by instantiating the variables one at a time; evaluate each constraint predicate as soon as all its variables are bound; any partial assignment that doesn’t satisfy the constraint can be pruned.',
			'A CSP can be solved by graph searching: a node is an assignment of values to some of the variables; its neighbours assign one more variable consistently; the start node is the empty assignment and a goal node is a total assignment that satisfies the constraints.'
		],
		preset: { id: 'scheduling', label: 'Scheduling activities, all solutions' }
	}
];

export interface Question {
	id: string;
	question: string;
	cite: Citation;
	answer: string;
	preset?: { id: string; label: string };
}

export const QUESTIONS: readonly Question[] = [
	{
		id: 'depth',
		question: 'What is the depth of any solution (assuming n variables)?',
		cite: { deck: 'csp', slide: 13 },
		answer: 'n: a solution assigns every variable, one per level (this is good).'
	},
	{
		id: 'paths',
		question:
			'Given that there are m possible values for any variable, how many paths are there in the search tree?',
		cite: { deck: 'csp', slide: 13 },
		answer:
			'n! · mⁿ (this is bad): any of the n variables can be assigned first, any of the n − 1 others next, and so on, each with m values. For the map (n = 7, m = 3) that is 5,040 · 2,187 = 11,022,480 paths.'
	},
	{
		id: 'branching',
		question: 'How can we reduce the branching factor?',
		cite: { deck: 'csp', slide: [13, 14] },
		answer:
			'Assignments are commutative, so fix the order of the variables and assign a single variable at each level: then there are only mⁿ leaves (2,187 for the map).',
		preset: { id: 'backtracking', label: 'Backtracking search' }
	},
	{
		id: 'lcv',
		question: 'Which assignment for Q should we choose?',
		cite: { deck: 'csp', slide: 25 },
		answer:
			'Q = red: with WA = red and NT = green it allows 1 value for SA (blue), while Q = blue allows 0. The least constraining value keeps the most options open.',
		preset: { id: 'lcv', label: 'Least constraining value' }
	},
	{
		id: 'early-failure',
		question: 'Can we detect inevitable failure early?',
		cite: { deck: 'csp', slide: 19 },
		answer:
			'Yes, by applying inference after each assignment. Forward checking terminates the search when a variable has no legal values left (slides 28–32), but it does not detect every failure: after WA = red and Q = green it leaves NT = {blue} and SA = {blue}, and NT and SA cannot both be blue (slide 33). Arc consistency checks pairs of unassigned variables too and detects this at once (slides 34–40).',
		preset: { id: 'mac', label: 'Maintaining arc consistency' }
	}
];
