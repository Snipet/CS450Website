/**
 * Definitions and questions from both CSP decks shown under the CSP
 * formulation tool, each with the slide it comes from.
 */
import type { Citation } from '$lib/lectures';

export interface Definition {
	id: string;
	term: string;
	text: string;
	cite: Citation;
}

export const DEFINITIONS: readonly Definition[] = [
	{
		id: 'csp',
		term: 'Constraint satisfaction problem',
		text: 'A state is defined by variables Xᵢ with values from domains Dᵢ; the goal test is a set of constraints specifying allowable combinations of values for subsets of variables.',
		cite: { deck: 'csp', slide: 3 }
	},
	{
		id: 'variables',
		term: 'Variables and domains',
		text: 'A set of variables V_{1}, V_{2}, …, V_{n}; each variable V_{i} has an associated domain D_{V_{i}} of possible values.',
		cite: { deck: 'csp-pm', slide: 2 }
	},
	{
		id: 'constraints',
		term: 'Constraints',
		text: 'Hard constraints on various subsets of the variables specify legal combinations of values for these variables, e.g. WA ≠ NT, or (WA, NT) in {(red, green), (red, blue), (green, red), (green, blue), (blue, red), (blue, green)}.',
		cite: { deck: 'csp', slide: 4 }
	},
	{
		id: 'solution',
		term: 'Solution',
		text: 'A complete, consistent assignment: a value for each variable that satisfies all the constraints.',
		cite: { deck: 'csp', slide: [3, 5] }
	},
	{
		id: 'graph',
		term: 'Constraint graph',
		text: 'A node for each variable and an edge between variables that share a constraint (the map-coloring graph of slide 48). A tree-structured CSP has a constraint graph without loops.',
		cite: { deck: 'csp', slide: [43, 48] }
	},
	{
		id: 'network',
		term: 'Constraint network',
		text: 'An oval node for each variable, with its domain of values; a rectangular node for each constraint; an arc from variable X to each constraint that involves X.',
		cite: { deck: 'csp-pm', slide: 9 }
	},
	{
		id: 'domain-consistent',
		term: 'Domain consistent',
		text: 'A variable is domain consistent if no value of its domain is ruled impossible by any of the constraints.',
		cite: { deck: 'csp-pm', slide: 7 }
	},
	{
		id: 'arc-consistent',
		term: 'Arc consistent',
		text: 'An arc ⟨X, r(X, Ȳ)⟩ is arc consistent if, for each value x ∈ dom(X), there is some value ȳ ∈ dom(Ȳ) such that r(x, ȳ) is satisfied. A network is arc consistent if all its arcs are.',
		cite: { deck: 'csp-pm', slide: 11 }
	},
	{
		id: 'arc-consistent-pair',
		term: 'Arc consistent (X → Y)',
		text: 'X → Y is consistent iff for every value of X there is some allowed value of Y. Arc consistency makes each pair of variables consistent.',
		cite: { deck: 'csp', slide: 34 }
	},
	{
		id: 'hard-soft',
		term: 'Hard and soft constraints',
		text: 'Satisfiability problems: assign values that satisfy some set of constraints (hard constraints). Optimization problems: minimize a cost function over the assignments (soft constraints). Many problems mix the two (constrained optimization problems).',
		cite: { deck: 'csp-pm', slide: 18 }
	},
	{
		id: 'search',
		term: 'Standard search formulation',
		text: 'States: the variables and values assigned so far. Initial state: the empty assignment. Action: choose an unassigned variable and assign it a value that does not violate any constraints (fail if there is none). Goal test: the assignment is complete and satisfies all constraints.',
		cite: { deck: 'csp', slide: 12 }
	},
	{
		id: 'generate-test',
		term: 'Generate-and-test',
		text: 'Generate the assignment space D = D_{V_{1}} × D_{V_{2}} × … × D_{V_{n}} and test each assignment with the constraints.',
		cite: { deck: 'csp-pm', slide: 4 }
	},
	{
		id: 'real-world',
		term: 'Real-world CSPs',
		text: 'Assignment problems (who teaches what class), timetable problems (which class is offered when and where), transportation scheduling, factory scheduling.',
		cite: { deck: 'csp', slide: 11 }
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
		id: 'tree-search',
		question: 'How does this compare to the “generic” tree search formulation?',
		cite: { deck: 'csp', slide: 3 },
		answer:
			'A CSP has a more explicit representation for states and the goal test, which allows for more efficient specialized search algorithms.'
	},
	{
		id: 'assignments',
		question: 'How many assignments need to be tested for n variables each with domain size d?',
		cite: { deck: 'csp-pm', slide: 4 },
		answer:
			'dⁿ, every combination of values (the slide leaves the answer open). For the scheduling example that is 4⁵ = 1,024 assignments, of which one is a solution.',
		preset: { id: 'scheduling', label: 'Scheduling activities' }
	},
	{
		id: 'domain-consistent',
		question: 'Is the scheduling example domain consistent?',
		cite: { deck: 'csp-pm', slide: [7, 8] },
		answer:
			'No: D_{B} = {1, 2, 3, 4} isn’t domain consistent as B = 3 violates the constraint B ≠ 3. (Likewise C = 2 violates C ≠ 2.) Removing those values gives the domains of the slide 10 network.',
		preset: { id: 'scheduling', label: 'Scheduling activities' }
	}
];
