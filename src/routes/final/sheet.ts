/**
 * The final review sheet in its order: eight sections, their items, and for
 * each item the facts from the lecture decks (with slides), slide and exam
 * questions with answers, glossaries, tables and worked computations, links
 * that open the tools on the slide examples, and the practice drill that goes
 * with it. Generated from the review sheet and fact-checked against the
 * slides; edit it like any other source file.
 */
import type {
	PointGroup,
	ReviewItem,
	ReviewSection,
	TableRow,
	Term
} from '$lib/components/review/types';
import type { DrillId } from './practice';

export interface FinalTable {
	caption?: string;
	columns: string[];
	rows: TableRow[];
}

/** The practice drills of an item, shown together in its practice disclosure. */
export type FinalPractice = { drills: DrillId[] };

export type FinalItem = ReviewItem<FinalPractice, 'content'> & {
	terms?: Term[];
	table?: FinalTable;
	code?: { label: string; text: string };
};

export type FinalSection = ReviewSection<FinalItem>;

/** The sheet's tentative point breakdown (100 points). */
export const POINT_GROUPS: readonly PointGroup[] = [
	{ label: 'Constraint satisfaction', weight: '10–15%', sections: ['csp'] },
	{ label: 'Probability and Bayesian networks', weight: '10–15%', sections: ['bayes'] },
	{ label: 'Machine learning: general', weight: '5–15%', sections: ['ml'] },
	{ label: 'Decision trees', weight: '15–20%', sections: ['trees'] },
	{ label: 'Ensemble methods', weight: '10–15%', sections: ['ensembles'] },
	{ label: 'Neural networks', weight: '5–15%', sections: ['neural'] },
	{ label: 'Large language models', weight: '10–15%', sections: ['llm'] },
	{ label: 'Reinforcement learning', weight: '10–15%', sections: ['rl'] }
];

/** The kinds of questions the sheet lists, and its examples of problem solving. */
export const QUESTION_TYPES = {
	kinds: [
		'short answer',
		'multiple choice (circle one)',
		'true/false',
		'fill-in-the-blank',
		'short essay',
		'problem solving'
	],
	problems: [
		'tracing arc consistency',
		'Bayes’ rule problems',
		'identifying independence in a Bayesian network',
		'building a decision tree',
		'neuron computation',
		'ensemble classification/voting',
		'RL value iteration'
	]
} as const;

export const SHEET: FinalSection[] = [
	{
		id: 'csp',
		number: 1,
		title: 'Constraint satisfaction',
		items: [
			{
				id: 'csp-formulation',
				letter: 'a',
				title: 'Formulating a problem as a CSP (map coloring, N-queens, Sudoku, scheduling)',
				short: 'Formulating CSPs',
				facts: [
					{
						text: 'Two classes of search problems: in search for planning the path to the goal is the important thing; in search for assignment, values are assigned to variables while respecting certain constraints, and the goal (a complete, consistent assignment) is the important thing.',
						cite: { deck: 'csp', slide: 2 }
					},
					{
						text: 'Map coloring: Variables WA, NT, Q, NSW, V, SA, T; Domains {red, green, blue}; Constraints: adjacent regions must have different colors, written WA ≠ NT, or as the allowed pairs (WA, NT) in {(red, green), (red, blue), (green, red), (green, blue), (blue, red), (blue, green)}.',
						cite: { deck: 'csp', slide: 4 }
					},
					{
						text: 'Solutions are complete and consistent assignments, e.g., WA = red, NT = green, Q = red, NSW = green, V = red, SA = blue, T = green.',
						cite: { deck: 'csp', slide: 5 }
					},
					{
						text: 'n-queens: put n queens on an n × n board with no two queens on the same row, column, or diagonal. One formulation has a 0/1 variable X_ij per square; the alternative has one variable Qᵢ per row with domain {1, …, N} and the constraint non-threatening(Qᵢ, Qⱼ) for all i, j, so one queen per row needs no constraint.',
						cite: { deck: 'csp', slide: [6, 8] }
					},
					{
						text: 'Sudoku: Variables X_ij (one per cell); Domains {1, 2, …, 9}; Constraints Alldiff(X_ij in the same unit), where a unit is a row, a column, or a 3 × 3 box.',
						cite: { deck: 'csp', slide: 10 }
					},
					{
						text: 'Scheduling activities: Variables A, B, C, D, E represent the starting times of various activities; every domain is {1, 2, 3, 4}; the constraints are one conjunction: (B ≠ 3) ∧ (C ≠ 2) ∧ (A ≠ B) ∧ (B ≠ C) ∧ (C < D) ∧ (A = D) ∧ (E < A) ∧ (E < B) ∧ (E < C) ∧ (E < D) ∧ (B ≠ D).',
						cite: { deck: 'csp-pm', slide: 3 }
					},
					{
						text: 'Real-world CSPs: assignment problems (who teaches what class), timetable problems (which class is offered when and where), transportation scheduling, factory scheduling.',
						cite: { deck: 'csp', slide: 11 }
					}
				],
				table: {
					caption: 'The formulations on the slides',
					columns: ['Problem', 'Variables', 'Domains', 'Constraints'],
					rows: [
						{
							cells: [
								'Map coloring (Australia)',
								'WA, NT, Q, NSW, V, SA, T',
								'{red, green, blue}',
								'Adjacent regions must have different colors: WA ≠ NT, …'
							],
							cite: { deck: 'csp', slide: 4 }
						},
						{
							cells: [
								'N-queens',
								'X_ij, one per square',
								'{0, 1}',
								'Σ_(i,j) X_ij = N; (X_ij, X_ik), (X_ij, X_kj), (X_ij, X_(i+k, j+k)), (X_ij, X_(i+k, j−k)) ∈ {(0, 0), (0, 1), (1, 0)}'
							],
							cite: { deck: 'csp', slide: 7 }
						},
						{
							cells: [
								'N-queens, alternative',
								'Qᵢ, the queen in row i',
								'{1, …, N}',
								'∀ i, j non-threatening(Qᵢ, Qⱼ)'
							],
							cite: { deck: 'csp', slide: 8 }
						},
						{
							cells: [
								'Cryptarithmetic: TWO + TWO = FOUR',
								'T, W, O, F, U, R; carries X₁, X₂',
								'{0, 1, 2, …, 9}',
								'O + O = R + 10 * X₁; W + W + X₁ = U + 10 * X₂; T + T + X₂ = O + 10 * F; Alldiff(T, W, O, F, U, R); T ≠ 0, F ≠ 0'
							],
							cite: { deck: 'csp', slide: 9 }
						},
						{
							cells: [
								'Sudoku',
								'X_ij, one per cell',
								'{1, 2, …, 9}',
								'Alldiff(X_ij in the same unit)'
							],
							cite: { deck: 'csp', slide: 10 }
						},
						{
							cells: [
								'Scheduling activities',
								'A, B, C, D, E (starting times)',
								'{1, 2, 3, 4} each',
								'B ≠ 3, C ≠ 2, A ≠ B, B ≠ C, C < D, A = D, E < A, E < B, E < C, E < D, B ≠ D'
							],
							cite: { deck: 'csp-pm', slide: 3 }
						}
					]
				},
				extra: 'content',
				examples: [
					{
						slug: 'csp',
						state: { preset: 'australia' },
						label: 'Map coloring',
						note: 'seven regions, domains {red, green, blue}, and a ≠ constraint for each pair of neighbors'
					},
					{
						slug: 'csp',
						state: { preset: 'queens' },
						label: '4-queens: a solution',
						note: 'one variable per column (the row of its queen) and the solution checked constraint by constraint'
					},
					{
						slug: 'csp',
						state: { preset: 'sudoku' },
						label: 'Sudoku',
						note: 'a variable per cell and the row, column and box constraints'
					},
					{
						slug: 'csp',
						state: { preset: 'crypt' },
						label: 'TWO + TWO = FOUR',
						note: 'letter variables, carry variables and the column constraints'
					},
					{
						slug: 'csp',
						state: { preset: 'scheduling' },
						label: 'Scheduling activities',
						note: 'A–E with domains {1, 2, 3, 4} and the handout’s constraints'
					}
				],
				questions: [
					{
						question: 'Formulate 4-queens with one variable per row.',
						answer:
							'Variables Q₁, Q₂, Q₃, Q₄ (Qᵢ is the column of the queen in row i); domains {1, 2, 3, 4}; constraints: non-threatening(Qᵢ, Qⱼ) for every pair i ≠ j, that is, Qᵢ ≠ Qⱼ (different columns) and |Qᵢ − Qⱼ| ≠ |i − j| (different diagonals). The board on the slide is the solution Q₁ = 2, Q₂ = 4, Q₃ = 1, Q₄ = 3.',
						cite: { deck: 'csp', slide: 8 }
					},
					{
						question:
							'Is WA = red, NT = green, Q = red, NSW = green, V = red, SA = blue, T = green a solution?',
						answer:
							'Yes. It is complete (all seven variables have a value) and consistent (every pair of adjacent regions has different colors).',
						cite: { deck: 'csp', slide: 5 }
					},
					{
						question: 'How many allowed pairs does the constraint between WA and NT list?',
						answer: 'Six: every ordered pair of different colors from {red, green, blue}.',
						cite: { deck: 'csp', slide: 4 }
					},
					{
						question:
							'True or false: in the Qᵢ formulation of N-queens, a constraint is needed to keep two queens out of the same row.',
						answer:
							'False. Each row has exactly one variable, so there is one queen per row by construction; the constraints only rule out shared columns and diagonals.',
						cite: { deck: 'csp', slide: 8 }
					},
					{
						question:
							'Fill in the blank: in the Sudoku formulation the constraint is Alldiff(X_ij in the same ____).',
						answer: 'unit (a row, a column, or a 3 × 3 box).',
						cite: { deck: 'csp', slide: 10 }
					},
					{
						question: 'Which constraints of the scheduling example are unary?',
						answer: 'B ≠ 3 and C ≠ 2: each involves one variable. The other nine are binary.',
						cite: { deck: 'csp-pm', slide: 3 }
					}
				]
			},
			{
				id: 'csp-definitions',
				letter: 'b',
				title:
					'Definitions: variables, domains, constraints, solutions; constraint networks/graphs; domain consistent; arc consistent',
				short: 'Definitions',
				facts: [
					{
						text: 'Definition: the state is defined by variables Xᵢ with values from domain Dᵢ; the goal test is a set of constraints specifying allowable combinations of values for subsets of variables; a solution is a complete, consistent assignment.',
						cite: { deck: 'csp', slide: 3 }
					},
					{
						text: 'A CSP is characterized by a set of variables V₁, V₂, …, Vₙ; each variable Vᵢ has an associated domain D_Vᵢ of possible values; hard constraints on various subsets of the variables specify legal combinations of values; a solution is an assignment of a value to each variable that satisfies all the constraints.',
						cite: { deck: 'csp-pm', slide: 2 }
					},
					{
						text: 'Constraint network: an oval-shaped node for each variable, a rectangular node for each constraint, a domain of values with each variable node, and an arc from variable X to each constraint that involves X. The scheduling network has 5 variable nodes, 9 constraint nodes, and 18 arcs; its unary constraints are already applied to the domains, B {1, 2, 4} and C {1, 3, 4}.',
						cite: { deck: 'csp-pm', slide: [9, 10] }
					},
					{
						text: 'Constraint graph: the Australia constraint graph has a node for each variable and an edge between two variables that share a constraint. It has 9 edges (SA has 5 of them); T has none.',
						cite: { deck: 'csp', slide: 48 }
					},
					{
						text: 'A variable is domain consistent if no value of the domain of the node is ruled impossible by any of the constraints. The scheduling example is not: D_B = {1, 2, 3, 4} isn’t domain consistent as B = 3 violates the constraint B ≠ 3.',
						cite: { deck: 'csp-pm', slide: [7, 8] }
					},
					{
						text: 'An arc ⟨X, r(X, Ȳ)⟩ is arc consistent if, for each value x ∈ dom(X), there is some value ȳ ∈ dom(Ȳ) such that r(x, ȳ) is satisfied. A network is arc consistent if all its arcs are arc consistent.',
						cite: { deck: 'csp-pm', slide: 11 }
					},
					{
						text: 'With arcs between two variables: X → Y is consistent iff for every value of X there is some allowed value of Y. Arc consistency is the simplest form of constraint propagation: it makes each pair of variables consistent.',
						cite: { deck: 'csp', slide: 34 }
					}
				],
				terms: [
					{
						term: 'Variable',
						meaning: 'An unknown of the problem, Xᵢ (or Vᵢ), that takes a value from its domain.',
						cite: { deck: 'csp', slide: 3 }
					},
					{
						term: 'Domain',
						meaning: 'The set of possible values of a variable: Dᵢ, D_Vᵢ, or dom(X).',
						cite: { deck: 'csp-pm', slide: 2 }
					},
					{
						term: 'Constraint',
						meaning:
							'A restriction on a subset of the variables that specifies the allowable combinations of their values.',
						cite: { deck: 'csp', slide: 3 }
					},
					{
						term: 'Unary, binary constraint',
						meaning: 'A constraint on one variable (B ≠ 3) or on two variables (A ≠ B).',
						cite: { deck: 'csp-pm', slide: 3 }
					},
					{
						term: 'Hard, soft constraints',
						meaning:
							'Hard constraints must be satisfied (satisfiability problems); soft constraints give each assignment a cost to minimize (optimization problems). A mix of both is a constrained optimization problem.',
						cite: { deck: 'csp-pm', slide: 18 }
					},
					{
						term: 'Complete, consistent assignment',
						meaning: 'Complete: every variable has a value. Consistent: no constraint is violated.',
						cite: { deck: 'csp', slide: 3 }
					},
					{
						term: 'Solution',
						meaning:
							'A complete, consistent assignment: a value for each variable that satisfies all the constraints.',
						cite: { deck: 'csp', slide: 3 }
					},
					{
						term: 'Assignment space D',
						meaning:
							'D_V₁ × D_V₂ × … × D_Vₙ, every total assignment; generate-and-test checks each one against the constraints.',
						cite: { deck: 'csp-pm', slide: 4 }
					},
					{
						term: 'Constraint network',
						meaning:
							'Variable nodes (ovals) with their domains, constraint nodes (rectangles), and an arc from each variable to each constraint that involves it.',
						cite: { deck: 'csp-pm', slide: 9 }
					},
					{
						term: 'Constraint graph',
						meaning:
							'Variables as nodes, with an edge between two variables that share a constraint.',
						cite: { deck: 'csp', slide: 48 }
					},
					{
						term: 'Domain consistent',
						meaning:
							'No value of the variable’s domain is ruled impossible by any of the constraints (in practice: the unary constraints hold for every value).',
						cite: { deck: 'csp-pm', slide: 7 }
					},
					{
						term: 'Arc',
						meaning:
							'⟨X, r(X, Ȳ)⟩: a variable X and a constraint r on X and the other variables Ȳ. In Constraint Satisfaction Problems (slide 34), X → Y: an ordered pair of variables that share a constraint.',
						cite: { deck: 'csp-pm', slide: 11 }
					},
					{
						term: 'Arc consistent',
						meaning:
							'For each value x ∈ dom(X) there is some ȳ ∈ dom(Ȳ) such that r(x, ȳ) is satisfied; a network is arc consistent if all its arcs are.',
						cite: { deck: 'csp-pm', slide: 11 }
					}
				],
				table: {
					caption: 'The definitions in the two decks',
					columns: ['Term', 'Constraint Satisfaction Problems', 'CSPs and Arc Consistency'],
					rows: [
						{
							cells: [
								'Variables and domains',
								'Xᵢ with values from domain Dᵢ',
								'V₁, …, Vₙ with domain D_Vᵢ, also written dom(X)'
							]
						},
						{
							cells: [
								'Constraints',
								'Specify allowable combinations of values for subsets of variables',
								'Hard constraints on subsets of the variables specify legal combinations of values'
							]
						},
						{
							cells: [
								'Solution',
								'A complete, consistent assignment',
								'An assignment of a value to each variable that satisfies all the constraints'
							]
						},
						{
							cells: [
								'Drawing',
								'Constraint graph: variables joined by edges',
								'Constraint network: variable nodes, constraint nodes, arcs between them'
							]
						},
						{
							cells: [
								'Arc',
								'X → Y: a pair of variables',
								'⟨X, r(X, Ȳ)⟩: a variable and a constraint on it'
							]
						},
						{
							cells: [
								'Arc consistent',
								'For every value of X there is some allowed value of Y',
								'For each x ∈ dom(X) there is some ȳ ∈ dom(Ȳ) such that r(x, ȳ) is satisfied'
							]
						}
					]
				},
				extra: 'content',
				examples: [
					{
						slug: 'arc-consistency',
						state: { preset: 'scheduling' },
						label: 'Scheduling: the constraint network',
						note: 'variable nodes with their domains, constraint nodes, and the arcs between them'
					},
					{
						slug: 'csp',
						state: { preset: 'scheduling-solution' },
						label: 'Scheduling: the solution',
						note: 'a complete assignment that satisfies every constraint'
					},
					{
						slug: 'csp',
						state: { preset: 'australia-solution' },
						label: 'Map coloring: a solution',
						note: 'the constraint graph of Australia and a consistent, complete assignment'
					}
				],
				questions: [
					{
						question: 'How does this compare to the “generic” tree search formulation?',
						answer:
							'A more explicit representation for states and goal test, which allows for more efficient specialized search algorithms.',
						cite: { deck: 'csp', slide: 3 }
					},
					{
						question: 'Is the scheduling example domain consistent?',
						answer:
							'No. D_B = {1, 2, 3, 4} isn’t domain consistent as B = 3 violates the constraint B ≠ 3; C = 2 likewise violates C ≠ 2. Deleting those values gives B {1, 2, 4} and C {1, 3, 4}, the domains drawn in the example constraint network.',
						cite: { deck: 'csp-pm', slide: [8, 10] }
					},
					{
						question:
							'How many assignments need to be tested for n variables each with domain size d?',
						answer:
							'dⁿ: generate-and-test checks every assignment in D_V₁ × … × D_Vₙ. The scheduling example has 4⁵ = 1024 (computed; the slide asks the question without answering it).',
						cite: { deck: 'csp-pm', slide: 4 }
					},
					{
						question:
							'How many variable nodes, constraint nodes and arcs does the scheduling constraint network have?',
						answer:
							'5 variable nodes, 9 constraint nodes (the binary constraints) and 18 arcs, two per constraint.',
						cite: { deck: 'csp-pm', slide: 10 }
					},
					{
						question:
							'True or false: a network is arc consistent if one of its arcs is arc consistent.',
						answer: 'False. All its arcs must be arc consistent.',
						cite: { deck: 'csp-pm', slide: 11 }
					},
					{
						question: 'Fill in the blanks: a solution is a ____, ____ assignment.',
						answer: 'complete, consistent',
						cite: { deck: 'csp', slide: 3 }
					}
				]
			},
			{
				id: 'csp-arc-consistency',
				letter: 'c',
				title:
					'Arc consistency and the algorithm: tracing it, when an arc must be revisited, what the outcomes mean (empty domain, single values, multiple values left), limits (arc consistency does not always detect lack of a solution)',
				short: 'Arc consistency',
				facts: [
					{
						text: 'If an arc ⟨X, r(X, Ȳ)⟩ is not arc consistent, all values of X in dom(X) for which there is no corresponding value in dom(Ȳ) can be deleted from dom(X) to make the arc consistent. Only dom(X) changes.',
						cite: { deck: 'csp-pm', slide: 12 }
					},
					{
						text: 'The arcs can be considered in turn, making each arc consistent. An arc ⟨X, r(X, Ȳ)⟩ needs to be revisited if the domain of one of the Y’s is reduced.',
						cite: { deck: 'csp-pm', slide: [13, 14] }
					},
					{
						text: 'With variable-to-variable arcs: when checking X → Y, throw out any values of X for which there isn’t an allowed value of Y. If X loses a value, all pairs Z → X need to be rechecked.',
						cite: { deck: 'csp', slide: 36 }
					},
					{
						text: 'AC-3 keeps a queue of arcs, initially all the arcs in the CSP. It takes the first arc (Xᵢ, Xⱼ) off the queue; REMOVE-INCONSISTENT-VALUES(Xᵢ, Xⱼ) deletes each x in DOMAIN[Xᵢ] for which no value y in DOMAIN[Xⱼ] satisfies the constraint; if a value was deleted, (Xₖ, Xᵢ) is added to the queue for each Xₖ in NEIGHBORS[Xᵢ]. It stops when the queue is empty.',
						cite: { deck: 'csp', slide: 41 }
					},
					{
						text: 'Three possible outcomes when all arcs are made arc consistent: one domain is empty ⟹ no solution; each domain has a single value ⟹ unique solution; some domains have more than one value ⟹ there may or may not be a solution.',
						cite: { deck: 'csp-pm', slide: 15 }
					},
					{
						text: 'Trace on Australia after WA = red and Q = green, from the forward-checking domains NT {blue}, NSW {red, blue}, V {red, green, blue}, SA {blue}: SA → NSW is consistent; NSW → SA deletes blue from NSW; V → NSW deletes red from V; SA → NT deletes blue from SA, which leaves SA empty. Forward checking had not detected this failure (NT and SA cannot both be blue). Arc consistency detects failure earlier than forward checking and can be run before or after each assignment.',
						cite: { deck: 'csp', slide: [33, 40] }
					},
					{
						text: 'Arc consistency does not always detect the lack of a solution. On the ring map, A, B, C, D are all adjacent, with A {green} and B, C, D {blue, red}: every arc is consistent and nothing is deleted, yet B, C and D would need three different colors. Stronger notions of consistency exist (path consistency, k-consistency).',
						cite: { deck: 'csp', slide: 42 }
					}
				],
				table: {
					caption: 'What the outcomes mean',
					columns: ['When all arcs are arc consistent', 'Is there a solution?', 'Next step'],
					rows: [
						{
							cells: [
								'One domain is empty',
								'No solution',
								'Stop (in backtracking search: backtrack)'
							],
							cite: { deck: 'csp-pm', slide: [15, 16] }
						},
						{
							cells: [
								'Each domain has a single value',
								'Unique solution',
								'Read the solution off the domains'
							],
							cite: { deck: 'csp-pm', slide: [15, 16] }
						},
						{
							cells: [
								'Some domains have more than one value',
								'There may or may not be a solution',
								'Search: split a domain and solve each half'
							],
							cite: { deck: 'csp-pm', slide: [15, 16] }
						}
					]
				},
				code: {
					label: 'AC-3 (Constraint Satisfaction Problems, slide 41)',
					text: 'function AC-3(csp) returns the CSP, possibly with reduced domains\n   inputs: csp, a binary CSP with variables {X1, X2, …, Xn}\n   local variables: queue, a queue of arcs, initially all the arcs in csp\n\n   while queue is not empty\n      (Xi, Xj) ← REMOVE-FIRST(queue)\n      if REMOVE-INCONSISTENT-VALUES(Xi, Xj) then\n         for each Xk in NEIGHBORS[Xi] do\n            add (Xk, Xi) to queue\n\nfunction REMOVE-INCONSISTENT-VALUES(Xi, Xj) returns true iff succeeds\n   removed ← false\n   for each x in DOMAIN[Xi]\n      if no value y in DOMAIN[Xj] allows (x,y) to satisfy the constraint Xi ↔ Xj\n         then delete x from DOMAIN[Xi];  removed ← true\n   return removed'
				},
				extra: 'content',
				examples: [
					{
						slug: 'arc-consistency',
						state: { preset: 'scheduling' },
						label: 'Scheduling: a unique solution',
						note: 'the arc consistency algorithm arc by arc until every domain has one value'
					},
					{
						slug: 'arc-consistency',
						state: { preset: 'scheduling-slide-14' },
						label: 'Scheduling, revisit rule as written',
						note: 'which arcs go back on the to-do list when a domain shrinks'
					},
					{
						slug: 'arc-consistency',
						state: { preset: 'ac3-slides' },
						label: 'Australia after WA = red, Q = green',
						note: 'the arcs of slides 34–40, ending with an empty domain'
					},
					{
						slug: 'arc-consistency',
						state: { preset: 'ac3-k4' },
						label: 'Does arc consistency always detect the lack of a solution?',
						note: 'an arc-consistent network with no solution'
					}
				],
				practice: { drills: ['arc-consistency'] },
				questions: [
					{
						question: 'What if arc ⟨X, r(X, Ȳ)⟩ is not arc consistent?',
						answer:
							'All values of X in dom(X) for which there is no corresponding value in dom(Ȳ) can be deleted from dom(X) to make the arc ⟨X, r(X, Ȳ)⟩ consistent.',
						cite: { deck: 'csp-pm', slide: 12 }
					},
					{
						question:
							'When an arc has been made arc consistent, does it ever need to be checked again?',
						answer:
							'Yes. An arc ⟨X, r(X, Ȳ)⟩ needs to be revisited if the domain of one of the Y’s is reduced: a value of X may have lost its only supporting value.',
						cite: { deck: 'csp-pm', slide: 14 }
					},
					{
						question:
							'Three possible outcomes when all arcs are made arc consistent: is there a solution?',
						answer:
							'One domain is empty ⟹ no solution. Each domain has a single value ⟹ unique solution. Some domains have more than one value ⟹ there may or may not be a solution.',
						cite: { deck: 'csp-pm', slide: 15 }
					},
					{
						question: 'Does arc consistency always detect the lack of a solution?',
						answer:
							'No. On the ring map (A {green}; B, C, D {blue, red}; every pair adjacent) every arc is consistent, but there is no solution: B, C and D need three colors. Stronger notions of consistency (path consistency, k-consistency) exist.',
						cite: { deck: 'csp', slide: 42 }
					},
					{
						question:
							'In the scheduling network, dom(C) = {1, 3, 4} and dom(D) = {1, 2, 3, 4}. Make ⟨C, C < D⟩ arc consistent. Which arcs must be revisited?',
						answer:
							'C = 4 has no value of D with 4 < D, so 4 is deleted: dom(C) = {1, 3}. The arcs that have C among their other variables are revisited: ⟨B, B ≠ C⟩, ⟨E, E < C⟩, and ⟨D, C < D⟩ (the last cannot lose a value from this change, because the deleted C = 4 supported no value of D).',
						cite: { deck: 'csp-pm', slide: [10, 14] }
					},
					{
						question:
							'Run arc consistency to the end on the scheduling network. What are the final domains, and what does the outcome mean?',
						answer:
							'A {4}, B {2}, C {3}, D {4}, E {1} (computed; the order of the arcs changes the steps, not the result). Each domain has a single value ⟹ unique solution: A = 4, B = 2, C = 3, D = 4, E = 1.',
						cite: { deck: 'csp-pm', slide: 10 }
					},
					{
						question:
							'In the Australia trace, NSW loses blue when NSW → SA is checked. Which arcs must be rechecked, and what does the next check remove?',
						answer:
							'All pairs Z → NSW: Q → NSW, SA → NSW, V → NSW. Checking V → NSW removes red from V, because NSW is now {red}.',
						cite: { deck: 'csp', slide: [36, 38] }
					},
					{
						question:
							'True or false: if arc consistency finishes with no empty domain, the CSP has a solution.',
						answer: 'False. The ring map ends with no empty domain and has no solution.',
						cite: { deck: 'csp', slide: 42 }
					},
					{
						question:
							'True or false: arc consistency detects failure earlier than forward checking.',
						answer:
							'True. After WA = red and Q = green, forward checking leaves NT {blue} and SA {blue}; arc consistency empties SA.',
						cite: { deck: 'csp', slide: [33, 40] }
					},
					{
						question:
							'Fill in the blanks: when checking X → Y, throw out any values of ____ for which there isn’t an allowed value of ____.',
						answer: 'X; Y.',
						cite: { deck: 'csp', slide: 36 }
					},
					{
						question:
							'In AC-3, REMOVE-INCONSISTENT-VALUES(Xᵢ, Xⱼ) has deleted a value. Which arcs are added to the queue?',
						answer: '(Xₖ, Xᵢ) for each Xₖ in NEIGHBORS[Xᵢ].',
						cite: { deck: 'csp', slide: 41 }
					}
				]
			},
			{
				id: 'csp-domain-splitting',
				letter: 'd',
				title:
					'Domain splitting: what to do when arc consistency finishes with domains of more than one value',
				short: 'Domain splitting',
				facts: [
					{
						text: 'If some domains have more than one element when arc consistency finishes ⟹ search: split a domain, then recursively solve each half. It is often best to split a domain in half.',
						cite: { deck: 'csp-pm', slide: 16 }
					},
					{
						text: 'Search is needed because some domains with more than one value means there may or may not be a solution; arc consistency alone cannot tell.',
						cite: { deck: 'csp-pm', slide: 15 }
					},
					{
						text: 'Each half is a smaller CSP. Arc consistency runs again on it, starting from the arc-consistent domains: only the split variable X’s domain changed, so only the arcs ⟨Z, c⟩ with c a constraint on X and Z ≠ X can have become inconsistent.'
					},
					{
						text: 'The recursion on a half ends when arc consistency leaves an empty domain (no solution in that half) or a single value in every domain (a solution). Solving both halves finds all solutions; stopping at the first solution finds one.'
					},
					{
						text: 'Splitting a domain into single values, one branch per value, is backtracking search: depth-first search that assigns a single variable at each level.',
						cite: { deck: 'csp', slide: 14 }
					},
					{
						text: 'Arc consistency can be run before or after each assignment.',
						cite: { deck: 'csp', slide: 40 }
					}
				],
				code: {
					label:
						'Domain splitting on the crossword of CSPs and Arc Consistency, slide 17 (computed)',
					text: "one variable per word slot; domains = the words of the slot's length\n  1-across, 4-across  {ant, big, bus, car, has}\n  1-down, 3-across    {book, buys, hold, lane, year}\n  2-down              {ginger, search, symbol, syntax}   (beast fits no slot)\n\nafter arc consistency (some domains have more than one value):\n  1-across {bus, has}     1-down   {buys, hold}\n  2-down   {search, syntax}\n  3-across {lane, year}   4-across {ant, car}\n\nsplit 2-down:\n  {search} → AC → 1-across bus, 1-down buys, 3-across year, 4-across car\n  {syntax} → AC → 1-across has, 1-down hold, 3-across lane, 4-across ant"
				},
				extra: 'content',
				examples: [
					{
						slug: 'arc-consistency',
						state: { preset: 'crossword' },
						label: 'Crossword: splitting finds two solutions',
						note: 'arc consistency, a split of one domain, then arc consistency on each half'
					},
					{
						slug: 'backtracking',
						state: { preset: 'mac' },
						label: 'Maintaining arc consistency',
						note: 'backtracking search with arc consistency after each assignment'
					}
				],
				questions: [
					{
						question:
							'If some domains have more than one element when arc consistency finishes, what next?',
						answer:
							'Search: split a domain, then recursively solve each half. It is often best to split a domain in half.',
						cite: { deck: 'csp-pm', slide: 16 }
					},
					{
						question: 'Do we need to restart from scratch?',
						answer:
							'No (the slides leave it open; this is the textbook answer). Each half starts from the arc-consistent domains, and only the arcs ⟨Z, c⟩ for the constraints c on the split variable X, with Z ≠ X, need to be checked again, since only dom(X) changed.',
						cite: { deck: 'csp-pm', slide: 16 }
					},
					{
						question:
							'Solve the crossword with one variable per word slot. What do arc consistency and domain splitting give?',
						answer:
							'Arc consistency leaves two words in each slot: 1-across {bus, has}, 1-down {buys, hold}, 2-down {search, syntax}, 3-across {lane, year}, 4-across {ant, car}. Splitting 2-down: {search} gives bus, buys, search, year, car; {syntax} gives has, hold, syntax, lane, ant. Two solutions (computed; the slide gives only the grid and the word list).',
						cite: { deck: 'csp-pm', slide: 17 }
					},
					{
						question:
							'True or false: if arc consistency finishes with more than one value in some domains, the CSP has more than one solution.',
						answer:
							'False. There may or may not be a solution: the crossword has two, while the ring map (Constraint Satisfaction Problems, slide 42) keeps two values in B, C and D and has none.',
						cite: { deck: 'csp-pm', slide: 15 }
					},
					{
						question: 'Fill in the blank: it is often best to split a domain in ____.',
						answer: 'half',
						cite: { deck: 'csp-pm', slide: 16 }
					}
				]
			},
			{
				id: 'csp-ordering',
				letter: 'e',
				title: 'Variable and value ordering heuristics (MRV, degree, least constraining value)',
				short: 'Ordering heuristics',
				facts: [
					{
						text: 'With n variables every solution is at depth n; with m values per variable the incremental search tree has n! · mⁿ paths. Variable assignments are commutative, so backtracking search assigns a single variable at each level: only mⁿ leaves. Backtracking search is depth-first search for CSPs with single-variable assignments.',
						cite: { deck: 'csp', slide: [13, 14] }
					},
					{
						text: 'RECURSIVE-BACKTRACKING leaves two choices open: SELECT-UNASSIGNED-VARIABLE (which variable should be assigned next?) and ORDER-DOMAIN-VALUES (in what order should its values be tried?).',
						cite: { deck: 'csp', slide: 19 }
					},
					{
						text: 'Most constrained variable: choose the variable with the fewest legal values, a.k.a. the minimum remaining values (MRV) heuristic.',
						cite: { deck: 'csp', slide: 20 }
					},
					{
						text: 'Most constraining variable (the degree heuristic): choose the variable that imposes the most constraints on the remaining variables. It is the tie-breaker among most constrained variables.',
						cite: { deck: 'csp', slide: 22 }
					},
					{
						text: 'On the Australia map after WA = red, NT and SA each have 2 legal values (green, blue); after NT = green, SA has 1 (blue), so MRV assigns SA next.',
						cite: { deck: 'csp', slide: 21 }
					},
					{
						text: 'On the empty map every region has 3 legal values, so the tie-breaker decides: SA shares constraints with 5 regions (WA, NT, Q, NSW, V) and goes first.',
						cite: { deck: 'csp', slide: [22, 23] }
					},
					{
						text: 'Least constraining value: the value that rules out the fewest values in the remaining variables. After WA = red and NT = green, Q = red allows 1 value for SA and Q = blue allows 0, so Q = red is tried first.',
						cite: { deck: 'csp', slide: [24, 25] }
					}
				],
				table: {
					caption: 'The three heuristics on the Australia map',
					columns: ['Heuristic', 'Chooses', 'Rule', 'Australia example'],
					rows: [
						{
							cells: [
								'Minimum remaining values (MRV), most constrained variable',
								'The next variable',
								'Fewest legal values',
								'After WA = red, NT = green: SA (1 legal value)'
							],
							cite: { deck: 'csp', slide: [20, 21] }
						},
						{
							cells: [
								'Degree, most constraining variable',
								'The next variable, among ties',
								'Most constraints on the remaining variables',
								'Empty map: SA (5 neighbors)'
							],
							cite: { deck: 'csp', slide: [22, 23] }
						},
						{
							cells: [
								'Least constraining value',
								'The order of the values',
								'Rules out the fewest values in the remaining variables',
								'Q = red (rules out red for NSW) before Q = blue (rules out blue for SA and NSW)'
							],
							cite: { deck: 'csp', slide: [24, 25] }
						}
					]
				},
				code: {
					label: 'RECURSIVE-BACKTRACKING (Constraint Satisfaction Problems, slide 19)',
					text: 'function RECURSIVE-BACKTRACKING(assignment, csp)\n   if assignment is complete then return assignment\n   var ← SELECT-UNASSIGNED-VARIABLE(VARIABLES[csp], assignment, csp)\n   for each value in ORDER-DOMAIN-VALUES(var, assignment, csp)\n      if value is consistent with assignment given CONSTRAINTS[csp]\n         add {var = value} to assignment\n         result ← RECURSIVE-BACKTRACKING(assignment, csp)\n         if result ≠ failure then return result\n         remove {var = value} from assignment\n   return failure'
				},
				extra: 'content',
				examples: [
					{
						slug: 'backtracking',
						state: { preset: 'mrv' },
						label: 'Minimum remaining values',
						note: 'the number of legal values of every unassigned region'
					},
					{
						slug: 'backtracking',
						state: { preset: 'degree' },
						label: 'Most constraining variable',
						note: 'the degree heuristic as MRV’s tie-breaker'
					},
					{
						slug: 'backtracking',
						state: { preset: 'lcv' },
						label: 'Least constraining value',
						note: 'how many values each choice rules out for the neighbors'
					},
					{
						slug: 'backtracking',
						state: { preset: 'backtracking' },
						label: 'Backtracking search',
						note: 'the plain static order, for comparison'
					}
				],
				practice: { drills: ['ordering-heuristics'] },
				questions: [
					{
						question: 'Which assignment for Q should we choose?',
						answer:
							'Q = red. With WA = red and NT = green, Q = red allows 1 value for SA (blue); Q = blue allows 0 values for SA. Q = red is the least constraining value.',
						cite: { deck: 'csp', slide: 25 }
					},
					{
						question: 'Which variable should be assigned next?',
						answer:
							'The most constrained variable (fewest legal values, MRV); ties go to the most constraining variable.',
						cite: { deck: 'csp', slide: [20, 22] }
					},
					{
						question: 'In what order should its values be tried?',
						answer:
							'Least constraining value first: the value that rules out the fewest values in the remaining variables.',
						cite: { deck: 'csp', slide: 24 }
					},
					{
						question:
							'On the empty Australia map, which variable does MRV with the degree tie-breaker assign first?',
						answer:
							'SA. Every region has 3 legal values, and SA shares constraints with 5 regions (WA, NT, Q, NSW, V), more than any other.',
						cite: { deck: 'csp', slide: [22, 23] }
					},
					{
						question: 'After WA = red and NT = green, which variable does MRV choose?',
						answer: 'SA, with 1 legal value (blue). Q has 2 (red, blue); NSW, V and T have 3.',
						cite: { deck: 'csp', slide: 21 }
					},
					{
						question:
							'True or false: the least constraining value is the value that rules out the most values in the remaining variables.',
						answer: 'False. It rules out the fewest.',
						cite: { deck: 'csp', slide: 24 }
					},
					{
						question:
							'Fill in the blank: the minimum remaining values (MRV) heuristic is also called the most ____ variable heuristic.',
						answer: 'constrained',
						cite: { deck: 'csp', slide: 20 }
					},
					{
						question: 'Why choose the most constrained variable but the least constraining value?',
						answer:
							'Every variable must be assigned eventually, so assigning the one most likely to fail first prunes the search tree early. Only one solution is needed, so the value that leaves the most options for the remaining variables is the most likely to lead to one (textbook answer).',
						cite: { deck: 'csp', slide: [20, 24] }
					}
				]
			}
		]
	},
	{
		id: 'bayes',
		number: 2,
		title: 'Uncertainty and probabilistic reasoning',
		items: [
			{
				id: 'bayes-independence',
				letter: 'a',
				title: 'Independence and conditional independence',
				short: 'Independence',
				facts: [
					{
						text: 'Two events A and B are independent if and only if P(A ∧ B) = P(A, B) = P(A) P(B). In other words, P(A | B) = P(A) and P(B | A) = P(B).',
						cite: { deck: 'probability', slide: 26 }
					},
					{
						text: 'Independence is an important simplifying assumption for modeling: Toothache and Weather, for example, can be assumed to be independent.',
						cite: { deck: 'probability', slide: 26 }
					},
					{
						text: 'Two mutually exclusive events are not independent; for mutually exclusive events, P(A ∨ B) = P(A) + P(B).',
						cite: { deck: 'probability', slide: 26 }
					},
					{
						text: 'A and B are conditionally independent given C iff P(A ∧ B | C) = P(A | C) P(B | C). Equivalently, P(A | B, C) = P(A | C) or P(B | A, C) = P(B | C).',
						cite: { deck: 'probability', slide: 27 }
					},
					{
						text: 'Dentist example: if the patient has a cavity, the probability that the probe catches in it does not depend on whether he/she has a toothache: P(Catch | Toothache, Cavity) = P(Catch | Cavity). So Catch is conditionally independent of Toothache given Cavity, and Toothache of Catch: P(Toothache | Catch, Cavity) = P(Toothache | Cavity). Equivalent statement: P(Toothache, Catch | Cavity) = P(Toothache | Cavity) P(Catch | Cavity).',
						cite: { deck: 'probability', slide: 28 }
					},
					{
						text: 'Conditional independence shrinks the joint: P(Toothache, Catch, Cavity) needs 2³ − 1 = 7 independent entries, but P(Cavity) P(Catch | Cavity) P(Toothache | Cavity) needs 1 + 2 + 2 = 5. In most cases conditional independence reduces the size of the representation of the joint distribution from exponential in n to linear in n.',
						cite: { deck: 'probability', slide: 29 }
					},
					{
						text: 'In a Bayesian network, complete independence means no interactions: N independent coin flips are nodes X₁, X₂, …, Xₙ with no arcs, and Weather stands apart, with no arcs, from Cavity → Toothache, Cavity → Catch.',
						cite: { deck: 'bayes-nets', slide: [3, 4] }
					}
				],
				code: {
					label: 'Conditional independence in the dentist joint',
					text: 'P(Toothache, Catch, Cavity)\n  = P(Cavity) P(Catch | Cavity) P(Toothache | Catch, Cavity)    chain rule\n  = P(Cavity) P(Catch | Cavity) P(Toothache | Cavity)           Toothache and Catch conditionally\n                                                                independent given Cavity\n\nnumbers: 2³ − 1 = 7 independent entries  →  1 + 2 + 2 = 5 independent numbers'
				},
				extra: 'content',
				examples: [
					{
						slug: 'probability',
						state: { preset: 'cavity-toothache-independent' },
						label: 'Are Cavity and Toothache independent?',
						note: 'the check with the joint table’s numbers'
					},
					{
						slug: 'probability',
						state: { preset: 'dentist-ci' },
						label: 'Toothache and Catch given Cavity',
						note: 'conditional independence checked value by value'
					},
					{
						slug: 'probability',
						state: { preset: 'chain-rule' },
						label: 'Chain rule: 7 numbers become 5',
						note: 'the factorization the independences allow'
					},
					{
						slug: 'bayes-net',
						state: { preset: 'dentist' },
						label: 'Weather, Cavity, Toothache, Catch',
						note: 'the network of slide 3: Weather independent of the rest'
					}
				],
				questions: [
					{
						question: 'Are two mutually exclusive events independent?',
						answer:
							'No, but for mutually exclusive events P(A ∨ B) = P(A) + P(B). (If both events have nonzero probability, P(A ∧ B) = 0 but P(A) P(B) > 0, so P(A ∧ B) ≠ P(A) P(B).)',
						cite: { deck: 'probability', slide: 26 }
					},
					{
						question:
							'The joint P(Cavity, Toothache) of the slides is 0.8 (Cavity = false ∧ Toothache = false), 0.1 (false ∧ true), 0.05 (true ∧ false), 0.05 (true ∧ true). Are Cavity and Toothache independent?',
						answer:
							'No. P(Cavity = true) P(Toothache = true) = 0.1 × 0.15 = 0.015, but P(Cavity = true, Toothache = true) = 0.05. Equivalently, P(Cavity = true | Toothache = true) = 0.05 / 0.15 = 0.333, not P(Cavity = true) = 0.1.',
						cite: { deck: 'probability', slide: [20, 21] }
					},
					{
						question:
							'True or false: if A and B are conditionally independent given C, then P(A | B, C) = P(A | C).',
						answer: 'True; it is one of the equivalent forms of P(A ∧ B | C) = P(A | C) P(B | C).',
						cite: { deck: 'probability', slide: 27 }
					},
					{
						question:
							'Fill in the blank: Catch is conditionally independent of Toothache given Cavity, so P(Toothache, Catch | Cavity) = ____.',
						answer: 'P(Toothache | Cavity) P(Catch | Cavity).',
						cite: { deck: 'probability', slide: 28 }
					},
					{
						question:
							'True or false: Toothache and Catch, being conditionally independent given Cavity, are also independent when Cavity is not known.',
						answer:
							'False. Cavity is their common cause: a toothache makes a cavity more likely, which makes a catch more likely. With a common cause, X and Z are not independent but are conditionally independent given Y.',
						cite: { deck: 'bayes-nets', slide: 22 }
					},
					{
						question:
							'True or false: two independent variables stay independent when a third variable is observed.',
						answer:
							'False. In a common effect X → Y ← Z (Raining → Traffic ← Ballgame), X and Z are independent but not conditionally independent given Y.',
						cite: { deck: 'bayes-nets', slide: 22 }
					}
				]
			},
			{
				id: 'bayes-rule',
				letter: 'b',
				title:
					'Bayes’ rule; diagnostic vs. causal probabilities; prior and posterior probability; worked problems (Marie’s wedding, screening test)',
				short: 'Bayes’ rule',
				facts: [
					{
						text: 'The product rule gives two ways to factor a joint probability: P(A, B) = P(A | B) P(B) = P(B | A) P(A). Therefore P(A | B) = P(B | A) P(A) / P(B).',
						cite: { deck: 'bayes-inference', slide: 2 }
					},
					{
						text: 'Bayes’ rule updates beliefs about A based on evidence B: P(A) is the prior and P(A | B) is the posterior. A is an unobservable aspect of the world to predict (the query variable); B is the observable evidence.',
						cite: { deck: 'bayes-inference', slide: 2 }
					},
					{
						text: 'It is a key tool for probabilistic inference: it gets a diagnostic probability (cause given effect) from a causal probability (effect given cause), e.g., P(Cavity = true | Toothache = true) from P(Toothache = true | Cavity = true).',
						cite: { deck: 'bayes-inference', slide: 2 }
					},
					{
						text: 'Law of total probability: P(X = x) = Σᵢ P(X = x, Y = yᵢ) = Σᵢ P(X = x | Y = yᵢ) P(Y = yᵢ). It expands the denominator of Bayes’ rule: P(predict) = P(predict | rain) P(rain) + P(predict | ¬rain) P(¬rain).',
						cite: { deck: 'bayes-inference', slide: [4, 5] }
					},
					{
						text: 'Marie’s wedding: it has rained only 5 days each year (5/365 = 0.014); the weatherman forecasts rain 90% of the time when it rains and 10% of the time when it does not. P(rain | predict) = 0.9×0.014 / (0.9×0.014 + 0.1×0.986) = 0.0126 / (0.0126 + 0.0986) = 0.111. (0.111 is the exact value 1/9 that P(rain) = 5/365 gives; the rounded terms as printed, 0.0126 / 0.1112, give 0.113.)',
						cite: { deck: 'bayes-inference', slide: 6 }
					},
					{
						text: 'Screening test: 1% of women at age forty in routine screening have breast cancer, 80% of women with breast cancer get positive mammographies, and 9.6% of women without it also do. P(cancer | positive) = 0.8×0.01 / (0.8×0.01 + 0.096×0.99) = 0.008 / (0.008 + 0.095) = 0.0776 (0.095 is 0.09504 rounded).',
						cite: { deck: 'bayes-inference', slide: 7 }
					},
					{
						text: 'Posterior ∝ likelihood × prior: P(x | e) ∝ P(e | x) P(x). The MAP (Maximum a Posteriori) decision takes the value of X with the highest posterior, x̂ = argmaxₓ P(E = e | X = x) P(X = x); with a loss of 0 for a correct prediction and 1 otherwise, its expected loss 1 − P(x | e) is the smallest.',
						cite: { deck: 'bayes-inference', slide: [10, 11] }
					}
				],
				terms: [
					{
						term: 'Prior',
						meaning: 'P(A): the probability of the query before the evidence.',
						cite: { deck: 'bayes-inference', slide: 2 }
					},
					{
						term: 'Posterior',
						meaning: 'P(A | B): the probability of the query given the evidence B.',
						cite: { deck: 'bayes-inference', slide: 2 }
					},
					{
						term: 'Likelihood',
						meaning: 'P(e | x): the probability of the evidence given a value of the query.',
						cite: { deck: 'bayes-inference', slide: 11 }
					},
					{
						term: 'Causal probability',
						meaning:
							'The probability of an effect given its cause, e.g., P(Toothache = true | Cavity = true).',
						cite: { deck: 'bayes-inference', slide: 2 }
					},
					{
						term: 'Diagnostic probability',
						meaning:
							'The probability of a cause given its effect, e.g., P(Cavity = true | Toothache = true).',
						cite: { deck: 'bayes-inference', slide: 2 }
					},
					{
						term: 'Law of total probability',
						meaning: 'P(X = x) = Σᵢ P(X = x | Y = yᵢ) P(Y = yᵢ).',
						cite: { deck: 'bayes-inference', slide: 5 }
					},
					{
						term: 'MAP decision',
						meaning:
							'The value of X with the highest posterior probability given the evidence; it minimizes the expected loss when every wrong prediction costs 1.',
						cite: { deck: 'bayes-inference', slide: [10, 11] }
					}
				],
				code: {
					label: 'The two worked problems',
					text: 'Marie’s wedding\nP(rain | predict) = P(predict | rain)P(rain) / P(predict)\n  = P(predict | rain)P(rain) / [P(predict | rain)P(rain) + P(predict | ¬rain)P(¬rain)]\n  = 0.9×0.014 / (0.9×0.014 + 0.1×0.986)\n  = 0.0126 / (0.0126 + 0.0986)\n  = 0.111      (exact with 5/365: 4.5 / 40.5 = 1/9; the rounded terms give 0.113)\n\nScreening test\nP(cancer | positive) = P(positive | cancer)P(cancer) / P(positive)\n  = P(positive | cancer)P(cancer) / [P(positive | cancer)P(cancer) + P(positive | ¬cancer)P(¬cancer)]\n  = 0.8×0.01 / (0.8×0.01 + 0.096×0.99)\n  = 0.008 / (0.008 + 0.095)\n  = 0.0776     (0.095 is 0.09504 rounded)'
				},
				extra: 'content',
				examples: [
					{
						slug: 'bayes-rule',
						state: { preset: 'wedding' },
						label: 'Marie’s wedding',
						note: 'prior, likelihood, the evidence by total probability, and the posterior'
					},
					{
						slug: 'bayes-rule',
						state: { preset: 'screening' },
						label: 'Screening test',
						note: 'the posterior as a formula, a probability tree and natural frequencies'
					},
					{
						slug: 'bayes-rule',
						state: { preset: 'nova' },
						label: 'Has the sun gone nova?',
						note: 'a tiny prior against a strong likelihood'
					},
					{
						slug: 'probability',
						state: { preset: 'normalization' },
						label: 'Normalization trick',
						note: 'select the matching entries of the joint table, sum them, divide'
					}
				],
				practice: { drills: ['bayes-rule'] },
				questions: [
					{
						question: 'Why is Bayes’ rule useful?',
						answer:
							'It updates beliefs about A based on evidence B (the prior P(A) becomes the posterior P(A | B)), and it gets a diagnostic probability from a causal probability, e.g., P(Cavity = true | Toothache = true) from P(Toothache = true | Cavity = true).',
						cite: { deck: 'bayes-inference', slide: 2 }
					},
					{
						question:
							'Marie’s wedding: it rains 5 days a year (5/365 = 0.014); the weatherman forecasts rain 90% of the time when it rains and 10% of the time when it does not. Rain is forecast for tomorrow. What is the probability that it will rain on Marie’s wedding?',
						answer:
							'0.9×0.014 / (0.9×0.014 + 0.1×0.986) = 0.111. With 5/365 exactly: 4.5 / (4.5 + 36) = 1/9 ≈ 0.111; the rounded terms 0.0126 / (0.0126 + 0.0986) give 0.113.',
						cite: { deck: 'bayes-inference', slide: 6 }
					},
					{
						question:
							'Why is the probability of rain so low when the forecast is right 90% of the time?',
						answer:
							'The prior is small. The false forecasts on dry days (0.1 × 0.986 = 0.0986) outweigh the correct forecasts on rainy days (0.9 × 0.014 = 0.0126).',
						cite: { deck: 'bayes-inference', slide: 6 }
					},
					{
						question:
							'Screening test: 1% of the women screened have breast cancer, 80% of them get positive mammographies, and 9.6% of women without breast cancer also do. A woman has a positive mammography. What is the probability that she actually has breast cancer?',
						answer:
							'0.8×0.01 / (0.8×0.01 + 0.096×0.99) = 0.008 / (0.008 + 0.095) = 0.0776, under 8%. The false positives (0.095) outnumber the true positives (0.008) by about 12 to 1.',
						cite: { deck: 'bayes-inference', slide: 7 }
					},
					{
						question:
							'A detector reports whether the sun has gone nova, but lies when two dice both come up six. It says yes. With prior P(nova) = ε, what are the posterior odds against a nova?',
						answer:
							'P(yes | nova) = 35/36 and P(yes | ¬nova) = 1/36, so P(¬nova | yes) / P(nova | yes) = (1/36)(1 − ε) / ((35/36)ε) = (1 − ε)/(35ε). For any prior below 1/36 the sun more likely has not exploded.',
						cite: { deck: 'bayes-inference', slide: 8 }
					},
					{
						question:
							'Short answer: is P(Toothache = true | Cavity = true) a diagnostic or a causal probability?',
						answer:
							'Causal: the probability of the effect given the cause. P(Cavity = true | Toothache = true) is the diagnostic probability.',
						cite: { deck: 'bayes-inference', slide: 2 }
					},
					{
						question:
							'Fill in the blanks: in P(x | e) ∝ P(e | x) P(x), P(x | e) is the ____, P(e | x) is the ____, and P(x) is the ____.',
						answer: 'Posterior, likelihood, prior.',
						cite: { deck: 'bayes-inference', slide: 11 }
					},
					{
						question: 'What is the estimate of X that minimizes the expected loss?',
						answer:
							'The one that has the greatest posterior probability P(x | e): the Maximum a Posteriori (MAP) decision. Its expected loss is Σ over x* ≠ x of P(x* | e) = 1 − P(x | e).',
						cite: { deck: 'bayes-inference', slide: 10 }
					}
				]
			},
			{
				id: 'bayes-naive',
				letter: 'c',
				title: 'Naïve Bayes (bag-of-words classification, smoothing)',
				short: 'Naïve Bayes',
				facts: [
					{
						text: 'Naïve Bayes model: many observations (symptoms, features) E₁, …, Eₙ give evidence about an underlying hypothesis X. The simplifying assumption is that the features are conditionally independent given the hypothesis: P(E₁ = e₁, …, Eₙ = eₙ | X = x) = ∏ᵢ P(Eᵢ = eᵢ | X = x).',
						cite: { deck: 'bayes-inference', slide: [12, 13] }
					},
					{
						text: 'MAP decision: x̂ = argmaxₓ P(x) ∏ᵢ P(eᵢ | x), the prior times the likelihood.',
						cite: { deck: 'bayes-inference', slide: 14 }
					},
					{
						text: 'Text classification: assign a document to the class with the highest posterior, P(class | document) ∝ P(document | class) P(class). Spam: classify a message as spam if P(spam | message) > P(¬spam | message).',
						cite: { deck: 'bayes-inference', slide: [15, 16] }
					},
					{
						text: 'Bag of words: the document is a sequence of words (w₁, …, wₙ); the order of the words is not important; each word is conditionally independent of the others given the document class. P(document | class) = P(w₁, …, wₙ | class) = ∏ᵢ P(wᵢ | class), so the problem reduces to estimating the marginal likelihoods of individual words P(wᵢ | class).',
						cite: { deck: 'bayes-inference', slide: 25 }
					},
					{
						text: 'The parameters, priors P(class) and likelihoods P(word | class), come from a training set of labeled samples from both classes. Maximum likelihood (ML) estimate: P(word | class) = (# of occurrences of this word in docs from this class) / (total # of words in docs from this class).',
						cite: { deck: 'bayes-inference', slide: 27 }
					},
					{
						text: 'Parameter smoothing deals with words that were never seen or seen too few times. Laplacian smoothing pretends every vocabulary word was seen one more time than it actually was: P(word | class) = (# of occurrences of this word in docs from this class + 1) / (total # of words in docs from this class + V), V the total number of unique words.',
						cite: { deck: 'bayes-inference', slide: 28 }
					},
					{
						text: 'By convention one works with logs of probabilities: L(class | document) = log P(class) + Σᵢ log P(wᵢ | class). This can help to avoid underflow.',
						cite: { deck: 'bayes-inference', slide: 30 }
					}
				],
				table: {
					caption:
						'Spam model parameters from the slides (the top of each list; the lists continue)',
					columns: ['Word', 'P(word | spam)', 'P(word | ¬spam)'],
					rows: [
						{
							cells: ['prior P(class)', '0.33', '0.67'],
							cite: { deck: 'bayes-inference', slide: 26 }
						},
						{ cells: ['the', '0.0156', '0.0210'], cite: { deck: 'bayes-inference', slide: 26 } },
						{ cells: ['to', '0.0153', '0.0133'], cite: { deck: 'bayes-inference', slide: 26 } },
						{ cells: ['and', '0.0115', '0.0105'], cite: { deck: 'bayes-inference', slide: 26 } },
						{ cells: ['of', '0.0095', '0.0119'], cite: { deck: 'bayes-inference', slide: 26 } },
						{
							cells: ['you', '0.0093', 'not listed'],
							cite: { deck: 'bayes-inference', slide: 26 }
						},
						{ cells: ['a', '0.0086', '0.0100'], cite: { deck: 'bayes-inference', slide: 26 } },
						{ cells: ['with', '0.0080', '0.0108'], cite: { deck: 'bayes-inference', slide: 26 } },
						{ cells: ['from', '0.0075', '0.0107'], cite: { deck: 'bayes-inference', slide: 26 } },
						{
							cells: ['2002', 'not listed', '0.0110'],
							cite: { deck: 'bayes-inference', slide: 26 }
						}
					]
				},
				code: {
					label: 'Naïve Bayes for document classification',
					text: 'P(class | document) ∝ P(class) ∏ᵢ P(wᵢ | class)                 i = 1 … n, the document’s words\nL(class | document) = log P(class) + Σᵢ log P(wᵢ | class)      avoids underflow\n\nML estimate:\nP(word | class) = # of occurrences of this word in docs from this class\n                  / total # of words in docs from this class\n\nLaplacian smoothing:\nP(word | class) = (# of occurrences of this word in docs from this class + 1)\n                  / (total # of words in docs from this class + V)\nV: total number of unique words'
				},
				extra: 'content',
				examples: [
					{
						slug: 'naive-bayes',
						state: { preset: 'spam-slide' },
						label: 'Spam: “the to and”',
						note: 'the slide’s parameters, the product of probabilities and the log scores'
					},
					{
						slug: 'naive-bayes',
						state: { preset: 'hand-corpus' },
						label: 'Counting by hand, Laplacian smoothing',
						note: 'word counts per class and the smoothed likelihoods'
					},
					{
						slug: 'naive-bayes',
						state: { preset: 'no-smoothing' },
						label: 'No smoothing (k = 0)',
						note: 'an unseen word sends the product to 0'
					},
					{
						slug: 'naive-bayes',
						state: { preset: 'underflow' },
						label: 'A long message: underflow',
						note: 'the product reaches 0 in floating point; the sum of logs does not'
					}
				],
				questions: [
					{
						question:
							'Model parameters are feature likelihoods P(word | class) and priors P(class). How do we obtain the values of these parameters?',
						answer:
							'From a training set of labeled samples from both classes. P(word | class) is the number of occurrences of the word in docs from the class divided by the total number of words in docs from the class (the maximum likelihood estimate); Laplacian smoothing adds 1 to the count and V to the total.',
						cite: { deck: 'bayes-inference', slide: [27, 28] }
					},
					{
						question: 'Why are the word likelihoods smoothed?',
						answer:
							'A word never seen in a class’s training documents gets P(word | class) = 0, which makes P(class) ∏ᵢ P(wᵢ | class) zero whatever the other words are. Laplacian smoothing counts every vocabulary word one more time, so no estimate is zero.',
						cite: { deck: 'bayes-inference', slide: 28 }
					},
					{
						question:
							'A class’s training documents hold 100 words in all, the vocabulary has V = 50 unique words, and “free” occurs 3 times in the class. Give the ML and the Laplacian estimates of P(free | class), and the estimates for a word seen 0 times.',
						answer:
							'ML: 3/100 = 0.03; Laplacian: (3 + 1)/(100 + 50) = 4/150 ≈ 0.027. A word seen 0 times: 0/100 = 0 without smoothing, (0 + 1)/150 ≈ 0.0067 with it.',
						cite: { deck: 'bayes-inference', slide: 28 }
					},
					{
						question:
							'With the parameters of the slides (prior spam 0.33, ¬spam 0.67, and the word likelihoods in the table below), which class does naïve Bayes give the message “the to and”?',
						answer:
							'¬spam. spam: 0.33 × 0.0156 × 0.0153 × 0.0115 ≈ 9.06 × 10⁻⁷; ¬spam: 0.67 × 0.0210 × 0.0133 × 0.0105 ≈ 1.96 × 10⁻⁶. Normalized, P(spam | message) ≈ 0.32.',
						cite: { deck: 'bayes-inference', slide: 26 }
					},
					{
						question:
							'True or false: in the bag-of-words representation, the order of the words in the document matters.',
						answer:
							'False. The order of the words is not important; each word is conditionally independent of the others given the document class.',
						cite: { deck: 'bayes-inference', slide: 25 }
					},
					{
						question:
							'True or false: working with logs of probabilities can change which class is chosen.',
						answer:
							'False. log is increasing, so the class with the largest L(class | document) = log P(class) + Σᵢ log P(wᵢ | class) is the class with the largest posterior. Logs avoid the underflow of multiplying many small probabilities.',
						cite: { deck: 'bayes-inference', slide: 30 }
					},
					{
						question:
							'Fill in the blank: the naïve Bayes model assumes that the features are ____ given the hypothesis.',
						answer: 'Conditionally independent.',
						cite: { deck: 'bayes-inference', slide: 13 }
					}
				]
			},
			{
				id: 'bayes-cpts',
				letter: 'd',
				title: 'Conditional probability tables and parameter counts',
				short: 'CPTs and parameter counts',
				facts: [
					{
						text: 'To specify the full joint distribution, a Bayesian network specifies a conditional distribution for each node given its parents, P(X | Parents(X)): a node X with parents Z₁, …, Zₙ has the table P(X | Z₁, …, Zₙ).',
						cite: { deck: 'bayes-nets', slide: 18 }
					},
					{
						text: 'The conditional probability tables are the model parameters. Burglar alarm: P(B) = .001; P(E) = .002; P(A | B, E) = .95, .94, .29, .001 for (B, E) = (T, T), (T, F), (F, T), (F, F); P(J | A) = .90 and .05, P(M | A) = .70 and .01 for A = T and F (the table below).',
						cite: { deck: 'bayes-nets', slide: 19 }
					},
					{
						text: 'A Boolean variable Xᵢ with k Boolean parents has a conditional probability table of 2ᵏ rows, one for each combination of parent values. Each row requires one number, P(Xᵢ = true | parent values); the false entry is 1 minus it.',
						cite: { deck: 'bayes-nets', slide: 23 }
					},
					{
						text: 'If each variable has no more than k parents, the complete network requires O(n · 2ᵏ) numbers, against O(2ⁿ) for the full joint distribution.',
						cite: { deck: 'bayes-nets', slide: 23 }
					},
					{
						text: 'Burglary network: 1 + 1 + 4 + 2 + 2 = 10 numbers (vs. 2⁵ − 1 = 31 for the full joint).',
						cite: { deck: 'bayes-nets', slide: 23 }
					},
					{
						text: 'Built with the ordering M, J, A, B, E, the network is less compact: 1 + 2 + 4 + 2 + 4 = 13 numbers needed (vs. 10 for the causal ordering).',
						cite: { deck: 'bayes-nets', slide: 33 }
					},
					{
						text: 'The joint table P(Toothache, Cavity, Catch) of three Boolean variables needs 2³ − 1 = 7 independent entries; factored with conditional independence as P(Cavity) P(Catch | Cavity) P(Toothache | Cavity), it needs 1 + 2 + 2 = 5 independent numbers.',
						cite: { deck: 'probability', slide: 29 }
					}
				],
				table: {
					caption: 'Burglar alarm CPTs: each entry is P(node = true | parent values)',
					columns: ['Node', 'Parents', 'CPT', 'Numbers'],
					rows: [
						{
							cells: ['Burglary (B)', 'none', 'P(B) = .001', '1'],
							cite: { deck: 'bayes-nets', slide: 19 }
						},
						{
							cells: ['Earthquake (E)', 'none', 'P(E) = .002', '1'],
							cite: { deck: 'bayes-nets', slide: 19 }
						},
						{
							cells: [
								'Alarm (A)',
								'Burglary, Earthquake',
								'P(A | B, E) = .95 (T, T), .94 (T, F), .29 (F, T), .001 (F, F)',
								'4'
							],
							cite: { deck: 'bayes-nets', slide: 19 }
						},
						{
							cells: ['JohnCalls (J)', 'Alarm', 'P(J | A) = .90 (T), .05 (F)', '2'],
							cite: { deck: 'bayes-nets', slide: 19 }
						},
						{
							cells: ['MaryCalls (M)', 'Alarm', 'P(M | A) = .70 (T), .01 (F)', '2'],
							cite: { deck: 'bayes-nets', slide: 19 }
						},
						{
							cells: ['Network', '', '', '10 (full joint: 2⁵ − 1 = 31)'],
							cite: { deck: 'bayes-nets', slide: 23 }
						}
					]
				},
				code: {
					label: 'A joint entry from the CPTs',
					text: 'P(X₁, …, Xₙ) = ∏ᵢ P(Xᵢ | Parents(Xᵢ))\n\nP(j, m, a, ¬b, ¬e) = P(¬b) P(¬e) P(a | ¬b, ¬e) P(j | a) P(m | a)\n                   = .999 × .998 × .001 × .90 × .70\n                   ≈ 0.000628\n\n(the slide stops at the factors; the numbers are the CPT entries,\n with P(¬b) = 1 − .001 and P(¬e) = 1 − .002)'
				},
				extra: 'content',
				examples: [
					{
						slug: 'bayes-net',
						state: { preset: 'burglary' },
						label: 'The burglar alarm network: 10 numbers',
						note: 'the CPTs and the count against 31 for the full joint'
					},
					{
						slug: 'bayes-net',
						state: { preset: 'joint' },
						label: 'P(j, m, a, ¬b, ¬e)',
						note: 'one CPT entry per node, multiplied'
					},
					{
						slug: 'bayes-net',
						state: { preset: 'ordering-mjabe' },
						label: 'Ordering M, J, A, B, E: 13 numbers',
						note: 'the network built in a non-causal order'
					},
					{
						slug: 'bayes-net',
						state: { preset: 'ordering-mjeba' },
						label: 'Ordering M, J, E, B, A: 31 numbers',
						note: 'an order that needs as many numbers as the full joint'
					}
				],
				practice: { drills: ['parameter-counts'] },
				questions: [
					{
						question:
							'Suppose we have a Boolean variable Xᵢ with k Boolean parents. How many rows does its conditional probability table have?',
						answer:
							'2ᵏ rows, for all the combinations of parent values. Each row requires one number, P(Xᵢ = true | parent values).',
						cite: { deck: 'bayes-nets', slide: 23 }
					},
					{
						question:
							'If each variable has no more than k parents, how many numbers does the complete network require?',
						answer: 'O(n · 2ᵏ) numbers, against O(2ⁿ) for the full joint distribution.',
						cite: { deck: 'bayes-nets', slide: 23 }
					},
					{
						question: 'How many numbers for the burglary network?',
						answer:
							'1 + 1 + 4 + 2 + 2 = 10 (Burglary, Earthquake, Alarm, JohnCalls, MaryCalls), against 2⁵ − 1 = 31 for the full joint distribution.',
						cite: { deck: 'bayes-nets', slide: 23 }
					},
					{
						question: 'Why does each row of a Boolean node’s CPT need only one number?',
						answer:
							'The two entries of a row sum to 1: P(Xᵢ = false | parent values) = 1 − P(Xᵢ = true | parent values). For example, P(¬a | ¬b, ¬e) = 1 − .001 = .999.',
						cite: { deck: 'bayes-nets', slide: 23 }
					},
					{
						question:
							'Suppose we have a joint distribution of n random variables with domain sizes d. What is the size of the probability table?',
						answer:
							'dⁿ entries, dⁿ − 1 of them independent, since the entries sum to 1. It is impossible to write out completely for all but the smallest distributions.',
						cite: { deck: 'probability', slide: 15 }
					},
					{
						question:
							'How many numbers do we need to represent the joint probability table P(Toothache, Cavity, Catch)? And P(Cavity), P(Catch | Cavity), P(Toothache | Cavity)?',
						answer: '2³ − 1 = 7 independent entries; 1 + 2 + 2 = 5 independent numbers.',
						cite: { deck: 'probability', slide: 29 }
					},
					{
						question:
							'How many numbers does the network built with the ordering M, J, A, B, E need?',
						answer:
							'1 + 2 + 4 + 2 + 4 = 13: MaryCalls has no parents (1), JohnCalls has MaryCalls (2), Alarm has MaryCalls and JohnCalls (4), Burglary has Alarm (2), Earthquake has Alarm and Burglary (4).',
						cite: { deck: 'bayes-nets', slide: 33 }
					},
					{
						question:
							'Naïve Bayes for documents with K classes and a vocabulary w₁, …, wₙ: what are the model parameters?',
						answer:
							'The priors P(class₁), …, P(class_K), and for each class k the likelihoods P(w₁ | class_k), …, P(wₙ | class_k): K + K · n numbers in all.',
						cite: { deck: 'bayes-inference', slide: 29 }
					},
					{
						question:
							'Fill in the blank: the naïve Bayes document model with a Boolean class X and n Boolean word variables W₁, …, Wₙ needs ____ numbers.',
						answer: '1 + 2n: 1 for P(X) and 2 for each P(Wᵢ | X).',
						cite: { deck: 'bayes-nets', slide: 5 }
					}
				]
			},
			{
				id: 'bayes-networks',
				letter: 'e',
				title:
					'Bayesian networks including conditional independence relationships: which nodes influence which, and under what conditions (common cause, causal chain, common effect, etc.; burglar alarm example)',
				short: 'Bayesian networks',
				facts: [
					{
						text: 'Bayesian networks, more commonly called graphical models, depict conditional independence relationships between random variables and are a compact specification of full joint distributions. Nodes are random variables; arcs are interactions: an arrow from one variable to another indicates direct influence, and the arcs must form a directed, acyclic graph.',
						cite: { deck: 'bayes-nets', slide: [2, 3] }
					},
					{
						text: 'Burglar alarm: “I have a burglar alarm that is sometimes set off by minor earthquakes. My two neighbors, John and Mary, promised to call me at work if they hear the alarm.” A burglar or an earthquake can set the alarm off; the alarm can cause John or Mary to call: Burglary → Alarm ← Earthquake, Alarm → JohnCalls, Alarm → MaryCalls.',
						cite: { deck: 'bayes-nets', slide: [7, 8] }
					},
					{
						text: 'In the burglar alarm network, John and Mary are conditionally independent of Burglary and Earthquake given Alarm (children are conditionally independent of ancestors given parents) and of each other given Alarm (siblings are conditionally independent of each other given parents). Burglary and Earthquake are not conditionally independent of each other given Alarm (parents are not conditionally independent given children), and Alarm is not conditionally independent of John and Mary given Burglary and Earthquake (nodes are not conditionally independent of children given parents).',
						cite: { deck: 'bayes-nets', slide: [13, 16] }
					},
					{
						text: 'General rule: each node is conditionally independent of its non-descendants given its parents. (Ancestors are non-descendants, so “children are conditionally independent of ancestors given parents” is a special case of it.)',
						cite: { deck: 'bayes-nets', slide: 16 }
					},
					{
						text: 'Three-node patterns: in a causal chain X → Y → Z and with a common cause X ← Y → Z, X and Z are dependent but conditionally independent given Y; with a common effect X → Y ← Z, X and Z are independent but not conditionally independent given Y (the table below).',
						cite: { deck: 'bayes-nets', slide: [21, 22] }
					},
					{
						text: 'With the nodes sorted in topological order (parents before children), the chain rule and the general rule give the joint: P(X₁, …, Xₙ) = ∏ᵢ P(Xᵢ | X₁, …, Xᵢ₋₁) = ∏ᵢ P(Xᵢ | Parents(Xᵢ)). For example, P(j, m, a, ¬b, ¬e) = P(¬b) P(¬e) P(a | ¬b, ¬e) P(j | a) P(m | a).',
						cite: { deck: 'bayes-nets', slide: [17, 20] }
					},
					{
						text: 'Constructing a network: choose an ordering of the variables, add them one at a time, and give each Xᵢ parents from the earlier variables such that P(Xᵢ | Parents(Xᵢ)) = P(Xᵢ | X₁, …, Xᵢ₋₁). Deciding conditional independence is hard in noncausal directions: the ordering M, J, A, B, E gives MaryCalls → JohnCalls, MaryCalls → Alarm, JohnCalls → Alarm, Alarm → Burglary, Alarm → Earthquake, Burglary → Earthquake, a less compact network than the causal one.',
						cite: { deck: 'bayes-nets', slide: [24, 33] }
					}
				],
				terms: [
					{
						term: 'Arc',
						meaning:
							'An arrow from one variable to another: direct influence. The arcs form a directed, acyclic graph.',
						cite: { deck: 'bayes-nets', slide: 3 }
					},
					{
						term: 'Parents, children',
						meaning:
							'The parents of X are the nodes with an arc into X; its children are the nodes X has an arc into. Each node has the table P(X | Parents(X)).'
					},
					{
						term: 'Siblings',
						meaning: 'Nodes with a common parent, such as JohnCalls and MaryCalls (parent Alarm).',
						cite: { deck: 'bayes-nets', slide: 14 }
					},
					{
						term: 'Non-descendants',
						meaning:
							'The nodes other than X that cannot be reached from X by following arcs forward; they include X’s parents and other ancestors.'
					},
					{
						term: 'Topological order',
						meaning: 'An ordering of the nodes with parents before children.',
						cite: { deck: 'bayes-nets', slide: 17 }
					}
				],
				table: {
					caption:
						'Three-node patterns. The causal-chain slide poses its two questions without answers; the answers here are the standard ones.',
					columns: [
						'Pattern',
						'Structure and slide example',
						'In the burglar alarm network',
						'X, Z independent?',
						'Given Y?'
					],
					rows: [
						{
							cells: [
								'Causal chain',
								'X → Y → Z: Low pressure → Rain → Traffic',
								'Burglary → Alarm → JohnCalls',
								'No',
								'Yes'
							],
							cite: { deck: 'bayes-nets', slide: 21 }
						},
						{
							cells: [
								'Common cause',
								'X ← Y → Z: Newsgroup busy ← Project due → Lab full',
								'JohnCalls ← Alarm → MaryCalls',
								'No',
								'Yes'
							],
							cite: { deck: 'bayes-nets', slide: 22 }
						},
						{
							cells: [
								'Common effect',
								'X → Y ← Z: Raining → Traffic ← Ballgame',
								'Burglary → Alarm ← Earthquake',
								'Yes',
								'No'
							],
							cite: { deck: 'bayes-nets', slide: 22 }
						}
					]
				},
				code: {
					label: 'Constructing Bayesian networks',
					text: '1. Choose an ordering of variables X₁, … , Xₙ\n2. For i = 1 to n\n     – add Xᵢ to the network\n     – select parents from X₁, … , Xᵢ₋₁ such that\n       P(Xᵢ | Parents(Xᵢ)) = P(Xᵢ | X₁, … , Xᵢ₋₁)'
				},
				extra: 'content',
				examples: [
					{
						slug: 'bayes-net',
						state: { preset: 'slide-9' },
						label: 'Alarm went off: does Burglary change P(John)?',
						note: 'the burglar alarm questions of slides 9–16, with active and blocked paths'
					},
					{
						slug: 'bayes-net',
						state: { preset: 'chain-given' },
						label: 'Causal chain given the middle node',
						note: 'observing Y blocks the path from X to Z'
					},
					{
						slug: 'bayes-net',
						state: { preset: 'common-cause-given' },
						label: 'Common cause given Y',
						note: 'observing the cause blocks the path'
					},
					{
						slug: 'bayes-net',
						state: { preset: 'common-effect-given' },
						label: 'Common effect given Y',
						note: 'observing the effect opens the path between its causes'
					},
					{
						slug: 'bayes-net',
						state: { preset: 'john-and-mary' },
						label: 'John and Mary call: burglary?',
						note: 'P(B | j, m) by enumeration'
					},
					{
						slug: 'bayes-net',
						state: { preset: 'car' },
						label: 'Car diagnosis',
						note: 'the larger network of slide 34'
					}
				],
				practice: { drills: ['network-independence'] },
				questions: [
					{
						question:
							'Burglar alarm: what are the random variables? What are the direct influence relationships?',
						answer:
							'Burglary, Earthquake, Alarm, John, Mary. A burglar can set the alarm off; an earthquake can set the alarm off; the alarm can cause Mary to call; the alarm can cause John to call.',
						cite: { deck: 'bayes-nets', slide: 7 }
					},
					{
						question:
							'Suppose the alarm went off. Does knowing whether there was a burglary change the probability of John calling?',
						answer: 'No: P(John | Alarm, Burglary) = P(John | Alarm).',
						cite: { deck: 'bayes-nets', slide: 9 }
					},
					{
						question:
							'Suppose the alarm went off. Does knowing whether John called change the probability of Mary calling?',
						answer: 'No: P(Mary | Alarm, John) = P(Mary | Alarm).',
						cite: { deck: 'bayes-nets', slide: 10 }
					},
					{
						question:
							'Suppose the alarm went off. Does knowing whether there was an earthquake change the probability of burglary?',
						answer:
							'Yes: P(Burglary | Alarm, Earthquake) ≠ P(Burglary | Alarm). The earthquake accounts for the alarm: with the slide CPTs, P(b | a) ≈ 0.374 but P(b | a, e) ≈ 0.003.',
						cite: { deck: 'bayes-nets', slide: 11 }
					},
					{
						question:
							'Suppose there was a burglary. Does knowing whether John called change the probability that the alarm went off?',
						answer:
							'Yes: P(Alarm | Burglary, John) ≠ P(Alarm | Burglary). JohnCalls is a child of Alarm, and a node is not conditionally independent of its children given its parents (with the slide CPTs, P(a | b) ≈ 0.940 and P(a | b, j) ≈ 0.996).',
						cite: { deck: 'bayes-nets', slide: 12 }
					},
					{
						question:
							'Causal chain X → Y → Z (Low pressure → Rain → Traffic): are X and Z independent? Is Z independent of X given Y?',
						answer:
							'No: low pressure makes rain more likely, and rain makes traffic more likely. Yes: Z’s only parent is Y and X is a non-descendant of Z, so once Rain is known, Low pressure tells nothing more about Traffic.',
						cite: { deck: 'bayes-nets', slide: 21 }
					},
					{
						question:
							'Common cause (Project due → Newsgroup busy, Lab full) and common effect (Raining → Traffic ← Ballgame): are X and Z independent? Are they conditionally independent given Y?',
						answer: 'Common cause: No; Yes. Common effect: Yes; No.',
						cite: { deck: 'bayes-nets', slide: 22 }
					},
					{
						question: 'Is P(Raining | Traffic) the same as P(Raining | Traffic, Ballgame)?',
						answer:
							'No. Raining and Ballgame are parents of a common effect, so they are dependent once Traffic is observed. When either cause alone can produce the traffic, learning that there was a ballgame accounts for the traffic and lowers the probability of rain.',
						cite: { deck: 'bayes-nets', slide: 22 }
					},
					{
						question:
							'Suppose there is a burglary and no earthquake. What is the probability of John calling?',
						answer:
							'P(j | b, ¬e) = P(a | b, ¬e) P(j | a) + P(¬a | b, ¬e) P(j | ¬a) = .94 × .90 + .06 × .05 = 0.846 + 0.003 = 0.849. (The question is posed on slide 6 and left open; the numbers are the slide-19 CPTs.)',
						cite: { deck: 'bayes-nets', slide: 19 }
					},
					{
						question:
							'True or false: each node is conditionally independent of its descendants given its parents.',
						answer:
							'False. Each node is conditionally independent of its non-descendants given its parents; nodes are not conditionally independent of their children given their parents.',
						cite: { deck: 'bayes-nets', slide: 16 }
					},
					{
						question:
							'True or false: Burglary and Earthquake are independent when nothing is observed, but not once the alarm is known to have gone off.',
						answer:
							'True. Neither has parents and neither descends from the other, so they are independent; given Alarm, their common effect, they are not conditionally independent.',
						cite: { deck: 'bayes-nets', slide: [15, 16] }
					},
					{
						question:
							'True or false: if only JohnCalls is observed, Burglary and Earthquake stay independent.',
						answer:
							'False. JohnCalls is evidence about Alarm, their common effect, so it also makes them dependent (with the slide CPTs, P(b | j) ≈ 0.0163 but P(b | j, e) ≈ 0.0029).',
						cite: { deck: 'bayes-nets', slide: 22 }
					}
				]
			}
		]
	},
	{
		id: 'ml',
		number: 3,
		title: 'Machine learning: general',
		items: [
			{
				id: 'ml-types',
				letter: 'a',
				title: 'Supervised vs. unsupervised learning; classification vs. regression',
				short: 'Types of learning',
				facts: [
					{
						text: 'Machine learning: getting a computer to do well on a task without explicitly programming it; improving performance on a task based on experience. In episodic environments the agent gets a series of unrelated problem instances and makes a decision or inference about each of them; the experience comes in the form of training data.',
						cite: { deck: 'ml-intro', slide: [2, 3] }
					},
					{
						text: 'Supervised learning: y = f(x), where y is the output, f the classification function and x the input. Learning: given a training set of labeled examples {(x1, y1), …, (xN, yN)}, estimate the parameters of the prediction function f. Inference: apply f to a never before seen test example x and output the predicted value y = f(x).',
						cite: { deck: 'ml-intro', slide: 10 }
					},
					{
						text: 'Classification: the output is a class label from a fixed set. Slide examples: image classification (apple, pear, tomato, cow, dog, horse), seismic data (earthquake or nuclear explosion), a spam filter (spam or not spam).',
						cite: { deck: 'ml-intro', slide: [4, 7] }
					},
					{
						text: 'Regression: the output is a continuous value, such as a person’s age estimated from a photo, when the object or photo shown was made (“When was that made?”), or where a photo was taken.',
						cite: { deck: 'ml-intro', slide: 28 }
					},
					{
						text: 'Decision trees are a classification technique for nominal target variables; regression trees are for continuous target variables. Predictor features can be binary, nominal, ordinal, discrete, or continuous.',
						cite: { deck: 'decision-trees', slide: 4 }
					},
					{
						text: 'Unsupervised learning: given only unlabeled data as input, learn some sort of structure. The objective is often more vague or subjective than in supervised learning; it is more of an exploratory/descriptive data analysis. Tasks: clustering (discover groups of “similar” data points), quantization (map a continuous input to a discrete, more compact output), dimensionality reduction, manifold learning (discover a lower-dimensional surface on which the data lives), density estimation (approximate the probability density of the data, used for anomaly detection, or produce samples that mimic the training set).',
						cite: { deck: 'ml-intro', slide: [34, 40] }
					},
					{
						text: 'Continuum of supervision: unsupervised (no labels), semi-supervised (labels for a small portion of training data), weakly supervised (noisy labels, labels not exactly for the task of interest), supervised (clean, complete training labels for the task of interest).',
						cite: { deck: 'ml-intro', slide: 41 }
					}
				],
				table: {
					caption: 'Prediction and supervision scenarios on the slides',
					columns: ['Scenario', 'Training data', 'Slide examples'],
					rows: [
						{
							cells: [
								'Classification (supervised)',
								'Labeled examples (x, y); y is a class from a fixed set',
								'Image classification; earthquake vs. nuclear explosion; spam filter'
							],
							cite: { deck: 'ml-intro', slide: [4, 7] }
						},
						{
							cells: [
								'Regression (supervised)',
								'Labeled examples (x, y); y is a continuous value',
								'Age estimation; when that was made; where a photo was taken'
							],
							cite: { deck: 'ml-intro', slide: 28 }
						},
						{
							cells: [
								'Structured prediction (supervised)',
								'Labeled examples (x, y); y is a structure',
								'Handwritten letters → the word “brace”; sentence → parse tree; sentence in two languages → word alignment; amino-acid sequence → bond structure; image → body-pose model'
							],
							cite: { deck: 'ml-intro', slide: [29, 33] }
						},
						{
							cells: [
								'Unsupervised',
								'Unlabeled data only',
								'Clustering, quantization, dimensionality reduction, density estimation'
							],
							cite: { deck: 'ml-intro', slide: [34, 40] }
						},
						{
							cells: ['Semi-supervised', 'Labels for a small portion of the training data', '—'],
							cite: { deck: 'ml-intro', slide: 41 }
						},
						{
							cells: [
								'Weakly supervised',
								'Noisy labels, or labels not exactly for the task of interest',
								'—'
							],
							cite: { deck: 'ml-intro', slide: 41 }
						},
						{
							cells: [
								'Self-supervised (predictive)',
								'Part of the data is used to predict other parts of the data',
								'Image colorization; future prediction from a still frame'
							],
							cite: { deck: 'ml-intro', slide: [42, 43] }
						},
						{
							cells: [
								'Active learning',
								'The learning algorithm can choose its own training examples, or ask a “teacher” for an answer on selected inputs',
								'Annotators asked for a full segmentation of a chosen image'
							],
							cite: { deck: 'ml-intro', slide: 44 }
						},
						{
							cells: [
								'Lifelong learning',
								'Keeps acquiring data and learning while it runs (the slides show examples only)',
								'A system reading the web continuously since January 2010: each day it extracts facts from web pages and improves its reading competence; a system that extracts visual common-sense facts from web images'
							],
							cite: { deck: 'ml-intro', slide: [45, 47] }
						}
					]
				},
				extra: 'content',
				examples: [
					{
						slug: 'classifiers',
						state: { preset: 'framework' },
						label: 'The supervised learning framework',
						note: 'y = f(x), training and testing, learning and inference'
					},
					{
						slug: 'classifiers',
						state: { preset: 'nearest-neighbor' },
						label: 'Nearest neighbor classifier',
						note: 'labeled training examples and the class of a test example'
					},
					{
						slug: 'k-means',
						state: { preset: 'ml-intro' },
						label: 'Three groups of points',
						note: 'unlabeled points grouped by k-means'
					}
				],
				questions: [
					{
						question:
							'Estimating a person’s age from a photo: classification or regression? Deciding whether an email is spam?',
						answer:
							'Age estimation is regression: the output is a continuous value. Spam filtering is classification: the output is one of two classes (spam, not spam).',
						cite: { deck: 'ml-intro', slide: 28 }
					},
					{
						question:
							'True or false: clustering is supervised learning, since it gives every object a cluster label.',
						answer:
							'False. Clustering creates a labeling of objects with cluster (class) labels, but the labels are derived exclusively from the data; there is no model from training data with class labels. Cluster analysis is sometimes called unsupervised classification.',
						cite: { deck: 'clustering', slide: 9 }
					},
					{
						question:
							'Fill in the blanks: in y = f(x), estimating the parameters of f from a training set of labeled examples is ____; applying f to a never before seen test example is ____.',
						answer: 'Learning; inference.',
						cite: { deck: 'ml-intro', slide: 10 }
					},
					{
						question:
							'Why is the objective of unsupervised learning harder to pin down than that of supervised learning?',
						answer:
							'There are no labels to compare against: the input is only unlabeled data, the objective is often more vague or subjective, and the analysis is exploratory/descriptive.',
						cite: { deck: 'ml-intro', slide: 34 }
					},
					{
						question:
							'Only a small portion of the training data has labels. Where does that sit on the continuum of supervision?',
						answer:
							'Semi-supervised, between unsupervised (no labels) and supervised (clean, complete training labels).',
						cite: { deck: 'ml-intro', slide: 41 }
					},
					{
						question:
							'What kind of target variable does a classification tree predict? A regression tree?',
						answer: 'A nominal target variable; a continuous target variable.',
						cite: { deck: 'decision-trees', slide: 4 }
					}
				]
			},
			{
				id: 'ml-data-splits',
				letter: 'b',
				title: 'Training, validation, and test sets, including k-fold cross-validation',
				short: 'Data splits, cross-validation',
				facts: [
					{
						text: 'Experimentation cycle: learn parameters on the training set; tune hyperparameters (implementation choices) on the held out validation set; evaluate performance on the test set. Very important: do not peek at the test set!',
						cite: { deck: 'ml-intro', slide: 24 }
					},
					{
						text: 'The overall dataset is divided into a training set, used to build the model (induction: the learning algorithm learns the model), and a test set, which evaluates the model (deduction: the model is applied to the test records). Sometimes a validation set is also used.',
						cite: { deck: 'decision-trees', slide: 61 }
					},
					{
						text: 'Hyperparameters such as max_depth and min_samples_leaf are not chosen with the test set: tuning on it makes its score an optimistic estimate. Holding out part of the training set as a validation set wastes data, and the score depends on which examples were held out. Better: k-fold cross-validation.',
						cite: { deck: 'decision-trees', slide: 90 }
					},
					{
						text: 'k-fold cross-validation: split the training set into k folds. Each round, hold out one fold, train on the other k − 1 folds, and score on the held-out fold. Average the k scores. With k = 5, round r holds out fold r: cross_val_score(model, X, y, cv=5).',
						cite: { deck: 'decision-trees', slide: 91 }
					},
					{
						text: 'Grid search: choose candidate values for each hyperparameter, try every combination, score each with cross-validation, and keep the best combination. Look at the test set once, at the very end. In the slide’s example numbers (5-fold CV accuracy), max_depth = 8 with min_samples_leaf = 5 scores best, 0.93.',
						cite: { deck: 'decision-trees', slide: 92 }
					},
					{
						text: 'Pruning uses held-out data as well: reduced error pruning keeps a change if accuracy on a validation set, set aside from the training set, is not affected; cost complexity pruning compares pruned subtrees on a validation sample.',
						cite: { deck: 'decision-trees', slide: [85, 86] }
					},
					{
						text: 'Test-set misuse in an image-recognition challenge: from November 28th, 2014 to May 13th, 2015, at least 30 accounts used by one team submitted to the test server at least 200 times, against a limit of two submissions per week. Testing many slightly different solutions on the test server lets a team select the best of very similar solutions by test performance and choose methods from the test data instead of using only the training and validation data.',
						cite: { deck: 'ml-intro', slide: [25, 26] }
					}
				],
				table: {
					caption: 'What each set is used for',
					columns: ['Set', 'Used to'],
					rows: [
						{
							cells: ['Training set', 'Learn parameters: build the model.'],
							cite: { deck: 'ml-intro', slide: 24 }
						},
						{
							cells: [
								'Validation (held-out) set',
								'Tune hyperparameters (implementation choices).'
							],
							cite: { deck: 'ml-intro', slide: 24 }
						},
						{
							cells: [
								'Test set',
								'Evaluate performance on never before seen data. Do not peek at it.'
							],
							cite: { deck: 'ml-intro', slide: 24 }
						},
						{
							cells: [
								'k folds of the training set',
								'Each fold is the held-out fold in one round and a training fold in the other k − 1 rounds; the average of the k scores replaces a single validation score.'
							],
							cite: { deck: 'decision-trees', slide: 91 }
						}
					]
				},
				code: {
					label: 'k-fold cross-validation (Decision Trees, slide 91)',
					text: 'Split the training set into k folds\nEach round, hold out one fold\n  – Train on the other k − 1 folds\n  – Score on the held-out fold\nAverage the k scores\n\ncross_val_score(model, X, y, cv=5)\n\n          Fold 1  Fold 2  Fold 3  Fold 4  Fold 5\nRound 1   score   train   train   train   train\nRound 2   train   score   train   train   train\nRound 3   train   train   score   train   train\nRound 4   train   train   train   score   train\nRound 5   train   train   train   train   score'
				},
				extra: 'content',
				examples: [
					{
						slug: 'evaluation',
						state: { preset: 'cycle-tree' },
						label: 'Tune max_depth on a validation set',
						note: 'training, validation and test sets in the experimentation cycle'
					},
					{
						slug: 'evaluation',
						state: { preset: 'kfold-5' },
						label: '5-fold cross-validation',
						note: 'the fold each round holds out, and the average of the scores'
					},
					{
						slug: 'evaluation',
						state: { preset: 'grid-slide' },
						label: 'Grid search',
						note: 'max_depth × min_samples_leaf, each scored by cross-validation'
					}
				],
				practice: { drills: ['ml-cross-validation'] },
				questions: [
					{
						question: 'How do we pick max_depth, min_samples_leaf, …?',
						answer:
							'Not with the test set: tuning on it makes its score an optimistic estimate. Score the candidate values on held-out data, preferably with k-fold cross-validation, try every combination (grid search), and keep the best. Look at the test set once, at the very end.',
						cite: { deck: 'decision-trees', slide: [90, 92] }
					},
					{
						question:
							'Like max_depth, α (the cost-complexity pruning penalty) is a hyperparameter: how do we choose it?',
						answer:
							'The same way: score candidate values of α with cross-validation, keep the best one, and use the test set only once at the end.',
						cite: { deck: 'decision-trees', slide: [90, 92] }
					},
					{
						question:
							'What’s the big deal about one team submitting to a challenge’s test server at least 200 times?',
						answer:
							'Every submission is a look at the test set. Testing many slightly different solutions on the test server lets the team select the best of very similar solutions by test performance and choose methods from the test data, so the reported test score is an optimistic estimate instead of a measure on never before seen data. It breaks “do not peek at the test set!”',
						cite: { deck: 'ml-intro', slide: [25, 26] }
					},
					{
						question: 'True or false: hyperparameters are learned on the training set.',
						answer:
							'False. Parameters are learned on the training set; hyperparameters (implementation choices) are tuned on the held out validation set.',
						cite: { deck: 'ml-intro', slide: 24 }
					},
					{
						question:
							'Fill in the blanks: in 5-fold cross-validation each round trains on ____ folds and scores on ____; the result is the ____ of the 5 scores.',
						answer: '4; the held-out fold; average.',
						cite: { deck: 'decision-trees', slide: 91 }
					},
					{
						question: 'What are the two drawbacks of a single held-out validation set?',
						answer:
							'It wastes data (the held-out examples are not used for training), and the score depends on which examples were held out.',
						cite: { deck: 'decision-trees', slide: 90 }
					}
				]
			},
			{
				id: 'ml-evaluation',
				letter: 'c',
				title: 'Evaluating performance: error rate, confusion matrices',
				short: 'Evaluating performance',
				facts: [
					{
						text: 'Error rate: the proportion of mistakes made by applying the model f̂ to the testing observations {(x1, y1), …, (xn, yn)}: (1/n) Σᵢ₌₁ⁿ I(yᵢ ≠ ŷᵢ), where ŷᵢ is the predicted class for the ith record and the indicator I(yᵢ ≠ ŷᵢ) is 1 if yᵢ ≠ ŷᵢ and 0 if yᵢ = ŷᵢ.',
						cite: { deck: 'decision-trees', slide: 62 }
					},
					{
						text: 'Confusion matrix: a tabulation of the counts of test records correctly and incorrectly predicted by the model. For a 2-class problem the rows are the actual class and the columns the predicted class: f₁₁ and f₁₀ for actual class 1, f₀₁ and f₀₀ for actual class 0 (the table below). The diagonal entries f₁₁ and f₀₀ are the correct predictions.',
						cite: { deck: 'decision-trees', slide: 63 }
					},
					{
						text: 'Accuracy = number of correct predictions / total number of predictions = (f₁₁ + f₀₀) / (f₁₁ + f₁₀ + f₀₁ + f₀₀). Error rate = number of wrong predictions / total number of predictions = (f₁₀ + f₀₁) / (f₁₁ + f₁₀ + f₀₁ + f₀₀), so error rate = 1 − accuracy. Most classification tasks seek models that attain the highest accuracy when applied to the test set.',
						cite: { deck: 'decision-trees', slide: 64 }
					},
					{
						text: 'Regression models are evaluated by the mean squared error, MSE = (1/n) Σᵢ₌₁ⁿ (yᵢ − f̂(xᵢ))², which is small if the predicted responses are very close to the true responses.',
						cite: { deck: 'decision-trees', slide: 65 }
					},
					{
						text: 'On the 10-record mammal test set, tree M1 has test error rate 30%: it misclassifies 3 of the 10 records.',
						cite: { deck: 'decision-trees', slide: [76, 78] }
					},
					{
						text: 'With c classes the confusion matrix is c × c: entry (i, j) counts the test records of actual class i predicted as class j, and accuracy is the sum of the diagonal divided by the total.'
					}
				],
				table: {
					caption: 'Confusion matrix for a 2-class problem',
					columns: ['', 'Predicted Class = 1', 'Predicted Class = 0'],
					rows: [
						{
							cells: ['Actual Class = 1', 'f₁₁', 'f₁₀'],
							cite: { deck: 'decision-trees', slide: 63 }
						},
						{
							cells: ['Actual Class = 0', 'f₀₁', 'f₀₀'],
							cite: { deck: 'decision-trees', slide: 63 }
						}
					]
				},
				code: {
					label:
						'Tree M1 on the slide 76 test set (counts computed from the slides; the slides state the 30%)',
					text: 'Class 1 = mammal. M1’s predictions:\n  Human, Dolphin   Warm-blooded, Gives Birth, not Four-legged → Non-mammals  (actual: mammal)\n  Spiny Anteater   Warm-blooded, does not give birth          → Non-mammals  (actual: mammal)\n  Elephant         Warm-blooded, Gives Birth, Four-legged     → Mammals      (correct)\n  other 6 records                                             → Non-mammals  (correct)\n\n                        Predicted Class\n                        Class = 1   Class = 0\n  Actual    Class = 1   f11 = 1     f10 = 3\n  Class     Class = 0   f01 = 0     f00 = 6\n\n  Accuracy   = (f11 + f00) / total = (1 + 6) / 10 = 0.7\n  Error rate = (f10 + f01) / total = (3 + 0) / 10 = 0.3   (slide 76: "Test error rate: 30%")'
				},
				extra: 'content',
				examples: [
					{
						slug: 'evaluation',
						state: { preset: 'm1-test' },
						label: 'M1 on the mammal test set',
						note: 'the confusion matrix f11, f10, f01, f00 and the error rate'
					},
					{
						slug: 'evaluation',
						state: { preset: 'm2-test' },
						label: 'M2 on the mammal test set',
						note: 'the same test set, a different tree'
					},
					{
						slug: 'evaluation',
						state: { preset: 'three-classes' },
						label: 'Three classes',
						note: 'a confusion matrix with three classes'
					},
					{
						slug: 'classifiers',
						state: { preset: 'linear-seismic' },
						label: 'Seismic data and the dotted line',
						note: 'the points on the wrong side of a linear boundary'
					}
				],
				practice: { drills: ['ml-confusion-matrix'] },
				questions: [
					{
						question:
							'Fill in the blanks: accuracy = (____) / (f₁₁ + f₁₀ + f₀₁ + f₀₀); error rate = (____) / (f₁₁ + f₁₀ + f₀₁ + f₀₀).',
						answer: 'f₁₁ + f₀₀; f₁₀ + f₀₁.',
						cite: { deck: 'decision-trees', slide: 64 }
					},
					{
						question:
							'Tree M2 classifies the 10 test records of slide 76 with f₁₁ = 3, f₁₀ = 1, f₀₁ = 0, f₀₀ = 6 (class 1 = mammal). What are its accuracy and error rate?',
						answer:
							'Accuracy = (3 + 6) / 10 = 0.9; error rate = (1 + 0) / 10 = 0.1, the 10% test error rate on slide 78. Its one error is Spiny Anteater, a mammal predicted as a non-mammal.',
						cite: { deck: 'decision-trees', slide: [76, 78] }
					},
					{
						question: 'In the confusion matrix, what does f₁₀ count?',
						answer: 'Test records whose actual class is 1 and whose predicted class is 0.',
						cite: { deck: 'decision-trees', slide: 63 }
					},
					{
						question: 'True or false: error rate = 1 − accuracy.',
						answer:
							'True. Both divide by the total number of predictions, and the correct (f₁₁ + f₀₀) and wrong (f₁₀ + f₀₁) predictions add up to that total.',
						cite: { deck: 'decision-trees', slide: 64 }
					},
					{
						question:
							'In the error rate (1/n) Σ I(yᵢ ≠ ŷᵢ), what does a correctly classified record contribute?',
						answer: '0: the indicator I(yᵢ ≠ ŷᵢ) is 1 only when yᵢ ≠ ŷᵢ.',
						cite: { deck: 'decision-trees', slide: 62 }
					},
					{
						question: 'Which measure evaluates a regression model on a test set?',
						answer: 'Mean squared error, (1/n) Σᵢ₌₁ⁿ (yᵢ − f̂(xᵢ))².',
						cite: { deck: 'decision-trees', slide: 65 }
					}
				]
			},
			{
				id: 'ml-overfitting',
				letter: 'd',
				title:
					'Overfitting vs. underfitting, model complexity, bias and variance, sources of error',
				short: 'Overfitting, bias, variance',
				facts: [
					{
						text: 'Overfitting occurs when the model “memorizes” the training set data: very low error rate on training data, yet high error rate on test data. The model does not generalize to the overall problem.',
						cite: { deck: 'decision-trees', slide: 66 }
					},
					{
						text: 'Generalization: the goal is a classifier that does well on never before seen data. Overfitting: good performance on the training/validation set, poor performance on the test set.',
						cite: { deck: 'ml-intro', slide: 24 }
					},
					{
						text: 'Errors are training errors (misclassification on training set records) or generalization errors (testing errors: errors made on the testing set / previously unseen instances). A good model has low training error and low generalization error; an overfit model has low training error rate but high generalization errors.',
						cite: { deck: 'decision-trees', slide: 72 }
					},
					{
						text: 'Model complexity and error: as the complexity of the model grows, the error rate on the training set keeps falling, while the error rate on the validation set falls and then rises. The optimal level of model complexity is at the validation minimum; to its left is underfitting, to its right overfitting.',
						cite: { deck: 'decision-trees', slide: 67 }
					},
					{
						text: 'Bias: the error introduced by modeling a real-life problem (usually extremely complicated) by a much simpler problem; the more flexible (complex) a method is, the less bias it will generally have. Variance: how much the learned model will change if the training set was different (does changing a few observations in the training set dramatically affect the model?); generally, the more flexible (complex) a method is, the more variance it has.',
						cite: { deck: 'decision-trees', slide: 68 }
					},
					{
						text: 'Slide example, separating dark points from light points: a simple, linear model (a straight line) has some classification error, low variance, and bias present; a more complex model (a curvy line) has zero classification error on these points and no linear model bias, and slide 70 asks “Higher Variance?”. When more data is added and both models are retrained, the linear model doesn’t change much while the curvy line significantly changes: the curvy line has the higher variance.',
						cite: { deck: 'decision-trees', slide: [69, 71] }
					},
					{
						text: 'Sources of error: the reasons for overfitting are the presence of noise and a lack of representative samples. In the mammal example two training records are mislabeled (Bat and Whale as non-mammals); the test misclassifications come from the mislabeled records in the training data and from an “exceptional case”, which is unavoidable: the minimal error rate achievable by any classifier.',
						cite: { deck: 'decision-trees', slide: [74, 77] }
					},
					{
						text: 'For squared error, the expected test error of a learned model splits into bias² + variance + irreducible error. The irreducible error is Var(ε), the variance of the noise ε in Y = f(X) + ε, which no model removes. Lowering bias with a more complex model generally raises variance, so the lowest test error typically lies at an intermediate complexity.'
					}
				],
				table: {
					caption: 'Underfitting vs. overfitting',
					columns: ['', 'Underfitting', 'Overfitting'],
					rows: [
						{
							cells: [
								'Model',
								'Tree is small; too simple',
								'Tree gets too large; tree is too complex'
							],
							cite: { deck: 'decision-trees', slide: 73 }
						},
						{
							cells: [
								'Training error rate',
								'Large',
								'Decreases: the tree “almost perfectly fits” the training data'
							],
							cite: { deck: 'decision-trees', slide: 73 }
						},
						{
							cells: [
								'Testing error rate',
								'Large',
								'Increases: the tree doesn’t generalize to testing examples'
							],
							cite: { deck: 'decision-trees', slide: 73 }
						},
						{
							cells: [
								'What went wrong',
								'Structure of the data isn’t yet learned',
								'The tree fits noise: overfitting involves splitting the data on an irrelevant feature'
							],
							cite: { deck: 'decision-trees', slide: [73, 79] }
						},
						{
							cells: [
								'Bias and variance',
								'Simple model: bias present, low variance',
								'Flexible (complex) model: less bias, more variance'
							],
							cite: { deck: 'decision-trees', slide: [68, 69] }
						}
					]
				},
				extra: 'content',
				examples: [
					{
						slug: 'overfitting',
						state: { preset: 'tree-depth' },
						label: 'Tree depth',
						note: 'training and test error against model complexity'
					},
					{
						slug: 'overfitting',
						state: { preset: 'bias-variance' },
						label: 'A simple and a complex model',
						note: 'how far each boundary moves when data is added'
					},
					{
						slug: 'overfitting',
						state: { preset: 'noise' },
						label: 'Presence of noise',
						note: 'a complex model fits the flipped labels'
					},
					{
						slug: 'overfitting',
						state: { preset: 'small-sample' },
						label: 'Lack of representative samples',
						note: 'too few training points'
					},
					{
						slug: 'overfitting',
						state: { preset: 'mammals-test' },
						label: 'M1 and M2 on the test set',
						note: 'the tree with no training error does worse on the test set'
					}
				],
				questions: [
					{
						question: 'Higher variance? (the curvy-line model)',
						answer:
							'Yes. With more data added and both models retrained, the linear model doesn’t change much, but the curvy line significantly changes.',
						cite: { deck: 'decision-trees', slide: 71 }
					},
					{
						question: 'Which model is better, the straight line or the curvy line?',
						answer:
							'The slide leaves it open. The better model is the one with lower generalization (test) error, not lower training error; the curvy line’s zero training error comes with high variance. Given two models with the same generalization errors, Occam’s Razor prefers the simpler model.',
						cite: { deck: 'decision-trees', slide: 88 }
					},
					{
						question:
							'Tree M1 has training error rate 0% and test error rate 30%; tree M2 has 20% and 10%. Which tree overfits, and where do M1’s test errors come from?',
						answer:
							'M1 overfits: low training error, high generalization error. It fits the two mislabeled training records (Bat and Whale) with an extra Four-legged test, which misclassifies Human and Dolphin. Spiny Anteater is an exceptional case that M2 also misclassifies.',
						cite: { deck: 'decision-trees', slide: [75, 78] }
					},
					{
						question: 'Which classifier is more robust to outliers, NN or 5-NN?',
						answer:
							'The slide leaves it open; its figure points to 5-NN: the vote over the 5 nearest points smooths the decision regions, while the 1-NN regions have small islands around single outlying points.',
						cite: { deck: 'ml-intro', slide: 18 }
					},
					{
						question:
							'True or false: the more flexible (complex) a method is, the more bias it generally has.',
						answer: 'False. More flexibility means less bias and more variance.',
						cite: { deck: 'decision-trees', slide: 68 }
					},
					{
						question:
							'Fill in the blanks: a tree that is too small is ____ (large training and testing error rates); a tree that is too large is ____ (training error rate decreases while testing error rate increases).',
						answer: 'Underfitting; overfitting.',
						cite: { deck: 'decision-trees', slide: 73 }
					},
					{
						question: 'Name two reasons for overfitting.',
						answer: 'Presence of noise; lack of representative samples.',
						cite: { deck: 'decision-trees', slide: 74 }
					}
				]
			},
			{
				id: 'ml-clustering',
				letter: 'e',
				title: 'Clustering concepts',
				short: 'Clustering',
				facts: [
					{
						text: 'Cluster analysis: dividing data into groups (clusters) in some meaningful or useful way that captures the “natural structure of the data”. Objects within a group are similar to one another and different from the objects in other groups: intra-cluster distances are minimized, inter-cluster distances are maximized.',
						cite: { deck: 'clustering', slide: [3, 4] }
					},
					{
						text: 'Clustering can be regarded as a form of classification, but its labels are derived exclusively from the data: it is sometimes called unsupervised classification, with no model from training data with class labels. The notion of a cluster may not be well defined: the 20 points of slides 7–8 look like two clusters, yet four or six clusters may not be unreasonable.',
						cite: { deck: 'clustering', slide: [7, 9] }
					},
					{
						text: 'K-means is prototype-based clustering. k, the number of clusters, is chosen by the data analyst. Each point is assigned to the closest centroid (Euclidean or Manhattan distance, decided by the analyst) and each centroid is recomputed as the mean of its cluster, until the centroids don’t change. With randomly chosen initial centroids, different runs may produce different final clusters.',
						cite: { deck: 'clustering', slide: [17, 23] }
					},
					{
						text: 'Cluster evaluation with the Sum of the Squared Error (SSE): the error of each data point is its distance to the centroid, and SSE is the total sum of the squared errors. Given two clusterings produced by two runs of k-means, prefer the one with the smaller SSE.',
						cite: { deck: 'clustering', slide: 25 }
					},
					{
						text: 'Choosing k: SSE always decreases as k grows (k = n gives SSE = 0), so smaller SSE is only “better” when k is fixed. The elbow method plots SSE against k and looks for where adding clusters stops helping much (elbow at k = 4 on slide 50). The silhouette coefficient uses a(i), the average distance from point i within its own cluster, and b(i), the smallest average distance to the nearest other cluster: s(i) = (b(i) − a(i)) / max(a(i), b(i)) ranges from −1 to 1; prefer the k with the highest average s(i).',
						cite: { deck: 'clustering', slide: [49, 51] }
					},
					{
						text: 'Hierarchical clustering produces nested clusters organized as a tree, visualized as a dendrogram. Agglomerative (bottom-up) clustering starts with each data point as a cluster and merges the two closest clusters at each step until only a single cluster remains; divisive (top-down) clustering splits instead. Cutting the dendrogram at the proper level gives any desired number of clusters. Cluster proximity: MIN (single-link), MAX (complete-link), group average, distance between centroids, or Ward’s (merge the two clusters whose union increases total SSE the least).',
						cite: { deck: 'clustering', slide: [31, 40] }
					},
					{
						text: 'DBSCAN (density-based) has two parameters, a radius Eps and a count MinPts. Core points have at least MinPts points (itself included) within Eps; border points are not core but within Eps of a core point; noise is neither. Core points within Eps are linked, each connected group is a cluster, border points are attached and noise is discarded: clusters can have arbitrary shapes, their number is not fixed in advance, and the result is a partial clustering.',
						cite: { deck: 'clustering', slide: [46, 47] }
					}
				],
				terms: [
					{
						term: 'Well-separated clusters',
						meaning:
							'Any point in a cluster is closer to every other point in the cluster than to any point not in the cluster.',
						cite: { deck: 'clustering', slide: 13 }
					},
					{
						term: 'Center-based clusters',
						meaning:
							'An object in a cluster is closer to the center of its cluster than to the center of any other cluster.',
						cite: { deck: 'clustering', slide: 14 }
					},
					{
						term: 'Contiguous clusters',
						meaning:
							'A point in a cluster is closer to one or more other points in the cluster than to any point not in the cluster.',
						cite: { deck: 'clustering', slide: 15 }
					},
					{
						term: 'Centroid',
						meaning:
							'The mean of all the points in the cluster (usually for continuous attributes).',
						cite: { deck: 'clustering', slide: 14 }
					},
					{
						term: 'Medoid',
						meaning:
							'The most “representative” point of a cluster (usually for categorical attributes).',
						cite: { deck: 'clustering', slide: 14 }
					},
					{
						term: 'Dendrogram',
						meaning: 'A tree-like diagram that records the sequences of merges or splits.',
						cite: { deck: 'clustering', slide: 31 }
					},
					{
						term: 'MIN, MAX, Group Average',
						meaning:
							'MIN (single-link): pro, can handle non-elliptical shapes; con, sensitive to noise and outliers. MAX (complete-link): pro, less susceptible to noise and outliers; cons, tends to break large clusters and is biased towards globular clusters. Group Average: a compromise between MIN and MAX.',
						cite: { deck: 'clustering', slide: 39 }
					}
				],
				table: {
					caption: 'Types of clusterings',
					columns: ['Distinction', 'First kind', 'Second kind'],
					rows: [
						{
							cells: [
								'Partitional vs. hierarchical',
								'Partitional: a division of data into non-overlapping clusters, such that each data object is in exactly one subset',
								'Hierarchical: a set of nested clusters organized as a hierarchical tree (root: cluster containing all data objects; leaves: singleton clusters)'
							],
							cite: { deck: 'clustering', slide: 10 }
						},
						{
							cells: [
								'Complete vs. partial',
								'Complete: every object is assigned to a cluster',
								'Partial: not every object needs to be assigned (noise, outliers, or “uninteresting background” data)'
							],
							cite: { deck: 'clustering', slide: 11 }
						},
						{
							cells: [
								'Exclusive vs. non-exclusive',
								'Exclusive: assignment is to one cluster',
								'Non-exclusive: data objects may belong to multiple clusters (“student employee”)'
							],
							cite: { deck: 'clustering', slide: 12 }
						}
					]
				},
				code: {
					label: 'K-means and agglomerative clustering (Clustering, slides 17 and 34)',
					text: "Basic K-means (slide 17)\n1: Select K points as the initial centroids.\n2: repeat\n3:    Form K clusters by assigning all points to the closest centroid.\n4:    Recompute the centroid of each cluster.\n5: until The centroids don't change\n\nAgglomerative clustering (slide 34)\n1. Compute the proximity matrix\n2. Let each data point be a cluster\n3. Repeat\n4.     Merge the two closest clusters\n5.     Update the proximity matrix\n6. Until only a single cluster remains"
				},
				extra: 'content',
				examples: [
					{
						slug: 'k-means',
						state: { preset: 'slide-18' },
						label: 'k-means: three clusters',
						note: 'assignment and update steps on the slide 18 data'
					},
					{
						slug: 'k-means',
						state: { preset: 'poor-start' },
						label: 'Poor initial centroids',
						note: 'a worse local optimum with a larger SSE'
					},
					{
						slug: 'hierarchical-clustering',
						state: { preset: 'slide-41-min' },
						label: 'MIN (single link)',
						note: 'the merges and the dendrogram of slide 41’s distance matrix'
					},
					{
						slug: 'hierarchical-clustering',
						state: { preset: 'slide-41-max' },
						label: 'MAX (complete link)',
						note: 'the same matrix with a different proximity'
					},
					{
						slug: 'dbscan',
						state: { preset: 'slide-46' },
						label: 'Core, border and noise',
						note: 'DBSCAN’s labels for Eps and MinPts'
					}
				],
				practice: { drills: ['clustering-k-means', 'clustering-linkage'] },
				questions: [
					{
						question: 'How many clusters? (the 20 points of slide 7)',
						answer:
							'It depends. To the human visual system it looks like two clusters, but it really depends on the characteristics of the data: six or four clusters may not be unreasonable.',
						cite: { deck: 'clustering', slide: 8 }
					},
					{
						question: 'What’s the first merge? (MIN on the proximity matrix of slide 41)',
						answer:
							'{3,6} at 0.11, the smallest entry of the matrix. The second is {2,5} at 0.14, leaving the clusters {3,6}, {2,5}, {4}, {1}.',
						cite: { deck: 'clustering', slide: [41, 42] }
					},
					{
						question: 'With clusters {3,6}, {2,5}, {4}, {1}, what’s the next merge?',
						answer:
							'{3,6} with {2,5}: MIN({3,6},{2,5}) = 0.15 is the next smallest value (the smallest of d(3,2) = 0.15, d(3,5) = 0.28, d(6,2) = 0.25, d(6,5) = 0.39). MIN({3,6},{4}) is also 0.15; the slide’s dendrogram adds {4} next at 0.15 and {1} last at 0.22.',
						cite: { deck: 'clustering', slide: 42 }
					},
					{
						question: 'Smiley data: why can’t k-means find the outline of the face?',
						answer:
							'The slides leave it open. K-means finds center-based clusters: each point joins its nearest centroid, so the clusters are compact regions around the centroids, while the outline is a contiguous, non-globular shape. Slide 47 shows the same failure on two-moons data: k-means with k = 2 cuts both moons, while DBSCAN, which finds arbitrary-shaped (contiguous) clusters, finds each moon as one cluster.',
						cite: { deck: 'clustering', slide: 47 }
					},
					{
						question:
							'True or false: of two k-means clusterings with different k, the one with the smaller SSE is better.',
						answer:
							'False. SSE always decreases as k grows (k = n gives SSE = 0); smaller SSE is only “better” when k is fixed.',
						cite: { deck: 'clustering', slide: 50 }
					},
					{
						question: 'Fill in the blank: with a(i) = 1.05 and b(i) = 2.55, s(i) = ____.',
						answer:
							'(2.55 − 1.05) / 2.55 = 0.59. It is positive: point i is closer on average to its own cluster than to the nearest other cluster (near 1: well clustered; near 0: on a boundary; negative: likely misassigned).',
						cite: { deck: 'clustering', slide: 51 }
					},
					{
						question: 'Do two runs of k-means on the same data give the same clusters?',
						answer:
							'Not necessarily. With initial centroids chosen at random, different runs produce different iterations and may produce different final clusters; a poor start can split one natural group in two and merge two others (slide 21). Compare the runs by SSE.',
						cite: { deck: 'clustering', slide: [20, 21] }
					},
					{
						question: 'Why scale features before k-means?',
						answer:
							'Distance measures treat every unit as equal: income in dollars (0–200,000) swamps age in years (0–100), so the clusters reflect measurement units, not structure. Standardize each attribute first: z-score (x − mean) / standard deviation, or min–max scaling to [0, 1].',
						cite: { deck: 'clustering', slide: 24 }
					}
				]
			}
		]
	},
	{
		id: 'trees',
		number: 4,
		title: 'Decision trees',
		items: [
			{
				id: 'trees-structure',
				letter: 'a',
				title:
					'Structure of a tree (root, internal, leaf nodes); classifying a new example; reading rules from a tree',
				short: 'Tree structure and rules',
				facts: [
					{
						text: 'A decision tree has three types of nodes: a root node, with no incoming edges and zero or more outgoing edges; internal nodes, each with exactly one incoming edge and two or more outgoing edges; and leaf (terminal) nodes, each with exactly one incoming edge and no outgoing edges.',
						cite: { deck: 'decision-trees', slide: 14 }
					},
					{
						text: 'Each leaf node is assigned a class label. Non-terminal nodes contain attribute test conditions that separate records with different characteristics.',
						cite: { deck: 'decision-trees', slide: 14 }
					},
					{
						text: 'In loan Model #1, Home Owner is the root node, Marital Status and Annual Income are internal nodes, and the YES/NO boxes are leaf (terminal) nodes; the attributes tested at the root and internal nodes are the splitting attributes. Model #2 puts Marital Status at the root. Both trees are consistent with the 10 training records, so more than one tree can fit the same data.',
						cite: { deck: 'decision-trees', slide: [5, 6] }
					},
					{
						text: 'Classifying a new record: start from the root, apply the node’s attribute test to the record, follow the matching edge, and repeat until a leaf; the leaf’s class is the prediction. On Model #1 the test record (Home Owner = No, Marital Status = Married, Annual Income = 80K) goes Home Owner → No → Marital Status → Married → leaf NO: predict that this person will not default.',
						cite: { deck: 'decision-trees', slide: [8, 13] }
					},
					{
						text: 'Classifying a record costs O(d), where d is the depth of the tree: one test per level.',
						cite: { deck: 'decision-trees', slide: 97 }
					},
					{
						text: 'Each root-to-leaf path is one rule: the tests on the path, joined by And, imply the leaf’s class. The 4-legged / Gives Birth tree gives three rules, one per leaf: If 4-legged And GivesBirth Then Yes; If 4-legged And Not GivesBirth Then No; If Not 4-legged Then No.',
						cite: { deck: 'decision-trees', slide: 59 }
					}
				],
				terms: [
					{
						term: 'Root node',
						meaning:
							'The node with no incoming edges and zero or more outgoing edges; classification starts here.',
						cite: { deck: 'decision-trees', slide: 14 }
					},
					{
						term: 'Internal node',
						meaning:
							'A node with exactly one incoming edge and two or more outgoing edges; it holds an attribute test condition.',
						cite: { deck: 'decision-trees', slide: 14 }
					},
					{
						term: 'Leaf (terminal) node',
						meaning:
							'A node with exactly one incoming edge and no outgoing edges; it is assigned a class label.',
						cite: { deck: 'decision-trees', slide: 14 }
					},
					{
						term: 'Splitting attributes',
						meaning:
							'The attributes tested at the root and internal nodes (Home Owner, Marital Status and Annual Income in Model #1).',
						cite: { deck: 'decision-trees', slide: 5 }
					},
					{
						term: 'Consistent (with the training dataset)',
						meaning: 'The tree classifies every training record correctly.',
						cite: { deck: 'decision-trees', slide: 5 }
					}
				],
				code: {
					label: 'The 4-legged / Gives Birth tree and its rules (slides 58–59)',
					text: '4-legged?\n├─ Yes → Gives Birth?\n│        ├─ Yes → Yes (2 Yes, 0 No)\n│        └─ No  → No (0 Yes, 2 No)\n└─ No  → No (0 Yes, 6 No)\n\nIf 4-legged And GivesBirth Then Yes\nIf 4-legged And Not GivesBirth Then No\nIf Not 4-legged Then No'
				},
				extra: 'content',
				examples: [
					{
						slug: 'decision-tree',
						state: { preset: 'model-1' },
						label: 'Model #1 and the slide 8 record',
						note: 'the path from the root to a leaf, test by test'
					},
					{
						slug: 'decision-tree',
						state: { preset: 'mammal-rules' },
						label: 'Mammal tree and its rules',
						note: 'one rule per leaf'
					},
					{
						slug: 'decision-tree',
						state: { preset: 'restaurant-tree' },
						label: 'Restaurant tree and example X4',
						note: 'the restaurant tree applied to an example'
					}
				],
				questions: [
					{
						question:
							'Classify the test record Home Owner = No, Marital Status = Married, Annual Income = 80K with Model #1.',
						answer:
							'Home Owner = No leads to Marital Status; Married leads to the leaf NO. Predict that this person will not default. The Annual Income test is never reached.',
						cite: { deck: 'decision-trees', slide: [8, 13] }
					},
					{
						question:
							'True or false: an internal node has exactly one incoming edge and two or more outgoing edges.',
						answer:
							'True. The root has no incoming edge; a leaf has one incoming edge and no outgoing edges.',
						cite: { deck: 'decision-trees', slide: 14 }
					},
					{
						question: 'Fill in the blank: each ____ node is assigned a class label.',
						answer: 'Leaf (terminal).',
						cite: { deck: 'decision-trees', slide: 14 }
					},
					{
						question:
							'Restaurant tree: Patrons = Full, WaitEstimate = 10–30, Hungry = Yes, Alternate = Yes, Raining = No. Wait or not?',
						answer:
							'F (do not wait): Patrons? Full → WaitEstimate? 10–30 → Hungry? Yes → Alternate? Yes → Raining? No → F.',
						cite: { deck: 'ml-intro', slide: 15 }
					},
					{
						question: 'Write the rule for the T leaf under Raining? in the restaurant tree.',
						answer:
							'If Patrons = Full And WaitEstimate = 10–30 And Hungry And Alternate And Raining Then T.',
						cite: { deck: 'ml-intro', slide: 15 }
					},
					{
						question: 'How many rules does a decision tree give?',
						answer:
							'One per leaf (one per root-to-leaf path). The 4-legged / Gives Birth tree has three leaves and three rules.',
						cite: { deck: 'decision-trees', slide: [58, 59] }
					}
				]
			},
			{
				id: 'trees-id3',
				letter: 'b',
				title: 'ID3 (the greedy tree-building algorithm) and its special cases',
				short: 'ID3',
				facts: [
					{
						text: 'Building a tree is called decision tree induction. Exponentially many trees can be built from a set of attributes, so trying them all to find the optimal tree is infeasible. Tree-building algorithms (Hunt’s algorithm, CART, ID3, C4.5, …) usually employ a greedy strategy.',
						cite: { deck: 'decision-trees', slide: 15 }
					},
					{
						text: 'ID3(examples, attributes) builds the tree recursively; examples are the records at the node, attributes those not yet used on this path. It chooses the attribute with the highest information gain, makes one branch for each value of that attribute seen in the examples, and recurses on each branch with that attribute removed.',
						cite: { deck: 'decision-trees', slide: 44 }
					},
					{
						text: 'Stopping cases: all examples in one class → a leaf with that class; no attributes left → a leaf with the majority class; even the best gain is 0 → a leaf with the majority class. Values with no examples get no branch.',
						cite: { deck: 'decision-trees', slide: 44 }
					},
					{
						text: 'Greedy: a split, once chosen, is never revisited. Each attribute is used at most once on any path. Ties: pick one rule (for example, the first attribute listed) and use it every time. A test record with a value that had no branch built gets the majority class at that node. ID3 handles categorical attributes only; continuous attributes must be split at a threshold (C4.5) or binned first.',
						cite: { deck: 'decision-trees', slide: 45 }
					},
					{
						text: 'Hunt’s algorithm, the general recursive procedure on Dₜ (the training records that reach node t): all records in one class → t is a leaf with that class (yₜ); more than one class → split with an attribute test and recurse on each subset. The tree begins as a single node labelled with the majority class and is refined while a node holds records from both classes. Special cases: records with identical attributes but different class labels cannot be split, so t becomes a leaf with the majority class of Dₜ; an empty child becomes a leaf with the majority class of its parent.',
						cite: { deck: 'decision-trees', slide: [16, 19] }
					},
					{
						text: 'Play Tennis (9 Yes, 5 No; entropy 0.940): root gains Outlook 0.247, Humidity 0.152, Wind 0.048, Temperature 0.029, so Outlook is the root. Overcast is all Yes (a leaf); under Sunny, Humidity has the highest gain (0.971); under Rain, Wind (0.971). Gain is recomputed from scratch at each node, and every leaf ends pure.',
						cite: { deck: 'decision-trees', slide: [46, 48] }
					},
					{
						text: 'scikit-learn’s DecisionTreeClassifier is CART-style: every split is binary (such as x ≤ v on a numeric feature), Gini impurity by default (criterion="entropy" is also available), and categorical features must be encoded as numbers first. Same idea as ID3: grow greedily, choosing the split that most reduces impurity.',
						cite: { deck: 'decision-trees', slide: 60 }
					}
				],
				terms: [
					{
						term: 'Decision tree induction',
						meaning: 'Building a decision tree from training data.',
						cite: { deck: 'decision-trees', slide: 15 }
					},
					{
						term: 'Greedy strategy',
						meaning:
							'Split the records on the attribute test that is the immediate best option, judged by the “goodness” of each attribute test.',
						cite: { deck: 'decision-trees', slide: 20 }
					},
					{
						term: 'ID3',
						meaning:
							'Builds a tree from categorical attributes with one branch per value, choosing splits by entropy and information gain.',
						cite: { deck: 'decision-trees', slide: 60 }
					},
					{
						term: 'C4.5',
						meaning:
							'Uses gain ratio to choose splits; splits continuous attributes at a threshold.',
						cite: { deck: 'decision-trees', slide: [43, 45] }
					},
					{
						term: 'CART',
						meaning:
							'Creates only binary splits; scikit-learn’s DecisionTreeClassifier is CART-style, with Gini impurity by default.',
						cite: { deck: 'decision-trees', slide: 60 }
					},
					{
						term: 'Dₜ',
						meaning: 'The set of training records that reach node t (Hunt’s algorithm).',
						cite: { deck: 'decision-trees', slide: 16 }
					}
				],
				table: {
					caption: 'Special cases: ID3 and Hunt’s algorithm',
					columns: ['Case', 'ID3', 'Hunt’s algorithm'],
					rows: [
						{
							cells: [
								'All records in one class',
								'Leaf with that class',
								'Leaf with that class (yₜ)'
							]
						},
						{
							cells: [
								'No split possible',
								'No attributes left: leaf with the majority class',
								'Identical attributes, different class labels: leaf with the majority class of Dₜ'
							]
						},
						{
							cells: [
								'Best gain is 0',
								'Leaf with the majority class',
								'Not a stopping case: keep splitting until no split is possible'
							]
						},
						{
							cells: [
								'Attribute value with no records',
								'No branch; a test record with that value gets the majority class at the node',
								'Empty child: leaf with the majority class of its parent'
							]
						},
						{
							cells: [
								'Tied gains',
								'One fixed rule used every time, for example the first attribute listed',
								'Not specified'
							],
							cite: { deck: 'decision-trees', slide: 45 }
						}
					]
				},
				code: {
					label: 'ID3 (slide 44)',
					text: 'ID3(examples, attributes) builds a tree recursively\nexamples = the records at this node; attributes = the attributes not yet used on this path\n  – All examples in one class: return a leaf with that class\n  – No attributes left: return a leaf with the majority class\n  – Otherwise choose the attribute with the highest information gain\n  – If even the best gain is 0, return a leaf with the majority class\n  – Make one branch for each value of that attribute seen in the examples\n      • Values with no examples get no branch\n  – Recurse on each branch, with that attribute removed'
				},
				extra: 'content',
				examples: [
					{
						slug: 'decision-tree',
						state: { preset: 'tennis-id3' },
						label: 'Play Tennis: ID3',
						note: 'the gain of every attribute at every node, step by step'
					},
					{
						slug: 'decision-tree',
						state: { preset: 'loan-hunt' },
						label: 'Hunt’s algorithm: growing a tree',
						note: 'the loan data split node by node'
					},
					{
						slug: 'decision-tree',
						state: { preset: 'restaurant-id3' },
						label: 'Restaurant: ties and an empty branch',
						note: 'ID3’s special cases'
					},
					{
						slug: 'decision-tree',
						state: { preset: 'loan-identical' },
						label: 'Identical records, different classes',
						note: 'no attribute separates the records: a majority leaf'
					}
				],
				practice: { drills: ['trees-id3'] },
				questions: [
					{
						question: 'Exponentially many decision trees can be built. How is one constructed?',
						answer:
							'Trying every possible tree is computationally infeasible, so a greedy strategy is used: split the records on the attribute test that is the immediate best option, judged by the “goodness” of each test (for ID3, the highest information gain).',
						cite: { deck: 'decision-trees', slide: [15, 20] }
					},
					{
						question:
							'Hunt’s algorithm works if every combination of attribute values is present. Realistic or unrealistic?',
						answer:
							'Unrealistic: at least 2ⁿ records are needed for n binary attributes. Example: no record for {HomeOwner=Yes, Marital=Single, Income=60K}.',
						cite: { deck: 'decision-trees', slide: 18 }
					},
					{
						question:
							'Hunt’s algorithm also needs each combination of attribute values to have a unique class label. Realistic or unrealistic?',
						answer:
							'Unrealistic. Two individuals can both have {HomeOwner=Yes, Marital=Single, Income=125K} while one defaulted and the other did not; such a node becomes a leaf with the majority class.',
						cite: { deck: 'decision-trees', slide: [18, 19] }
					},
					{
						question: 'What does ID3 return when even the best information gain at a node is 0?',
						answer: 'A leaf with the majority class of the examples at that node.',
						cite: { deck: 'decision-trees', slide: 44 }
					},
					{
						question: 'True or false: ID3 can test the same attribute twice on one path.',
						answer:
							'False. Each attribute is used at most once on any path; it is removed before the recursion.',
						cite: { deck: 'decision-trees', slide: [44, 45] }
					},
					{
						question:
							'True or false: ID3 revisits an earlier split when a later node finds a better attribute.',
						answer: 'False. ID3 is greedy: a split, once chosen, is never revisited.',
						cite: { deck: 'decision-trees', slide: 45 }
					},
					{
						question:
							'A test record has a value for which ID3 built no branch at some node. What does the tree predict?',
						answer:
							'The majority class at that node. Values with no training examples get no branch.',
						cite: { deck: 'decision-trees', slide: [44, 45] }
					},
					{
						question:
							'Play Tennis: why is the Overcast branch a leaf while Sunny and Rain are split again?',
						answer:
							'All four Overcast days are Yes (pure), so that branch is a leaf with Yes. Sunny and Rain are still mixed, so ID3 recomputes the gains on those examples: Humidity under Sunny, Wind under Rain (both 0.971).',
						cite: { deck: 'decision-trees', slide: [47, 48] }
					},
					{
						question: 'Is the next day a good day to play?',
						answer:
							'Classify the day with the finished tree: Overcast → Yes; Sunny → Humidity (High → No, Normal → Yes); Rain → Wind (Weak → Yes, Strong → No).',
						cite: { deck: 'decision-trees', slide: [46, 48] }
					},
					{
						question:
							'Mammal data, under 4-legged = Yes: Gives Birth and Body Temperature both have Gini gain .5 (Gini_GivesBirth = .5 − 0 = .5; Gini_BodyTemperature = .5 − 0 = .5). Which is chosen?',
						answer:
							'Either one fits the training data perfectly. A tie is broken by one fixed rule used every time; the slides split on Gives Birth.',
						cite: { deck: 'decision-trees', slide: [55, 58] }
					}
				]
			},
			{
				id: 'trees-splits',
				letter: 'c',
				title: 'Choosing split attributes: entropy and information gain',
				short: 'Entropy and information gain',
				facts: [
					{
						text: 'Entropy scores how mixed (impure) a node is: Entropy(n) = −Σᵢ pᵢ log₂ pᵢ, summed over the c classes, where pᵢ is the fraction of records belonging to class i at the node and 0 log 0 = 0. Lower means purer.',
						cite: { deck: 'decision-trees', slide: 34 }
					},
					{
						text: 'What the values mean for two classes: a pure node has entropy 0 (N1: 0 and 6 records); N2 (1 and 5) has 0.650; an even node has entropy 1, the two-class maximum (N3: 3 and 3, p = 0.5).',
						cite: { deck: 'decision-trees', slide: [35, 36] }
					},
					{
						text: 'The higher the impurity, the higher the entropy; with more than two classes it can exceed 1. Four equally likely suits give 2. For 52 equally likely cards the slide prints 5.65, because it rounds 1/52 to 0.019; the exact value is log₂ 52 = 5.70.',
						cite: { deck: 'decision-trees', slide: 29 }
					},
					{
						text: 'Information gain is the reduction in entropy from a split: InformationGain = Entropy(S) − Σᵢ (|Sᵢ|/|S|) E(Sᵢ), where |Sᵢ|/|S| (the weighting term) is the fraction of the records that go to child i. Try every feature and pick the split with the highest gain.',
						cite: { deck: 'decision-trees', slide: 31 }
					},
					{
						text: 'In general, gain compares the parent’s impurity with the weighted impurity of the children: Δ(gain) = I(parent) − Σⱼ (N(vⱼ)/N) I(vⱼ); a larger gain is a better split. “Information gain” is the name when entropy is the impurity measure; the other measures are the Gini index, 1 − Σ pᵢ², and misclassification error, 1 − max pᵢ.',
						cite: { deck: 'decision-trees', slide: [34, 38] }
					},
					{
						text: 'Spam data (3 spam, 3 ham; Entropy_START = 1): IG_SW = 1 − 0 = 1, IG_US = 1 − .9183 = .0817, IG_CI = 1 − 1 = 0. Suspicious Words is the best split; a gain of 0 means splitting on Contains Images reduced nothing.',
						cite: { deck: 'decision-trees', slide: [32, 33] }
					},
					{
						text: 'Entropy and Gini favor attributes with many distinct values: Student ID gives perfectly pure children and the greatest gain, but should be removed as a predictor. Gain ratio (C4.5) divides the gain by Split_Info = −Σᵢ P(vᵢ) log₂ P(vᵢ) over the k partitions, which grows with the number of partitions; CART allows only binary splits.',
						cite: { deck: 'decision-trees', slide: [42, 43] }
					}
				],
				terms: [
					{
						term: 'Entropy',
						meaning:
							'−Σ pᵢ log₂ pᵢ: how mixed (impure) a node is; 0 for a pure node, 1 for an even two-class node, at most log₂ c for c classes.',
						cite: { deck: 'decision-trees', slide: [34, 36] }
					},
					{
						term: 'Information gain',
						meaning:
							'Entropy of the parent minus the weighted entropy of the children; larger means a better split.',
						cite: { deck: 'decision-trees', slide: 31 }
					},
					{
						term: 'Weighting term',
						meaning: '|Sᵢ|/|S|, the fraction of the parent’s records that go to child i.',
						cite: { deck: 'decision-trees', slide: 31 }
					},
					{
						term: 'Gini index',
						meaning: '1 − Σ pᵢ²; 0 for a pure node, 0.5 at most for two classes.',
						cite: { deck: 'decision-trees', slide: [34, 36] }
					},
					{
						term: 'Misclassification error',
						meaning: '1 − max pᵢ; 0 for a pure node, 0.5 at most for two classes.',
						cite: { deck: 'decision-trees', slide: [34, 36] }
					},
					{
						term: 'Gain ratio',
						meaning:
							'Δ_info / Split_Info, with Split_Info = −Σ P(vᵢ) log₂ P(vᵢ) over the k partitions; reduces the bias toward many-valued attributes. Used by C4.5.',
						cite: { deck: 'decision-trees', slide: 43 }
					}
				],
				table: {
					caption:
						'Play Tennis, root split candidates (parent entropy 0.940). Gains are slide 47’s. The Yes/No counts are counted from the slide 46 table and the weighted child entropy is computed from them, rounded to 3 places; the slides print neither column.',
					columns: ['Attribute', 'Values (Yes/No)', 'Weighted child entropy', 'Gain'],
					rows: [
						{
							cells: ['Outlook', 'Sunny 2/3, Overcast 4/0, Rain 3/2', '0.694', '0.247'],
							cite: { deck: 'decision-trees', slide: [46, 47] }
						},
						{
							cells: ['Humidity', 'High 3/4, Normal 6/1', '0.788', '0.152'],
							cite: { deck: 'decision-trees', slide: [46, 47] }
						},
						{
							cells: ['Wind', 'Weak 6/2, Strong 3/3', '0.892', '0.048'],
							cite: { deck: 'decision-trees', slide: [46, 47] }
						},
						{
							cells: ['Temperature', 'Hot 2/2, Mild 4/2, Cool 3/1', '0.911', '0.029'],
							cite: { deck: 'decision-trees', slide: [46, 47] }
						}
					]
				},
				code: {
					label: 'Information gain on the spam data (slides 32–33)',
					text: 'Entropy_START = −Σᵢ₌₁ᶜ pᵢ log₂ pᵢ = −(3/6 log₂ 3/6 + 3/6 log₂ 3/6) = 1\nInformationGain = Entropy(S) − Σᵢ (|Sᵢ|/|S|) E(Sᵢ)\nIG_CI = 1 − ( 2/6 × ( −(1/2 log₂ 1/2 + 1/2 log₂ 1/2) ) + 4/6 × ( −(2/4 log₂ 2/4 + 2/4 log₂ 2/4) ) ) = 0\n\nIG_SW = 1 − 0 = 1\nIG_US = 1 − .9183 = .0817\nIG_CI = 1 − 1 = 0        “Suspicious Words” is the best split.'
				},
				extra: 'content',
				examples: [
					{
						slug: 'decision-tree',
						state: { preset: 'spam-gain' },
						label: 'Spam: information gain of each feature',
						note: 'the candidate splits compared by gain'
					},
					{
						slug: 'decision-tree',
						state: { preset: 'n3' },
						label: 'Node impurity',
						note: 'entropy, Gini and misclassification error of a node, and the curves over p'
					},
					{
						slug: 'decision-tree',
						state: { preset: 'loan-income' },
						label: 'Splitting Annual Income',
						note: 'thresholds at the midpoints and the weighted Gini of each'
					},
					{
						slug: 'decision-tree',
						state: { preset: 'car-gain-ratio' },
						label: 'Gain ratio against many values',
						note: 'information gain and gain ratio side by side'
					}
				],
				questions: [
					{
						question: 'How does entropy help determine the best split?',
						answer:
							'It measures the impurity of the class (Defaulted Borrower) at a node, so the impurity before a split can be compared with the weighted impurity after it; the split with the largest reduction (gain) is best.',
						cite: { deck: 'decision-trees', slide: [30, 31] }
					},
					{
						question:
							'How “impure” is the node Class0: 0, Class1: 6 that a proposed split would create?',
						answer: 'Not at all: Gini 0, entropy 0, misclassification error 0 (node N1).',
						cite: { deck: 'decision-trees', slide: 35 }
					},
					{
						question: 'What does an information gain of 0 mean?',
						answer:
							'The split did not reduce entropy: each child is as mixed as the parent. Splitting the spam data on Contains Images gives children with 1 of 2 and 2 of 4 spam, the parent’s 50/50 mix.',
						cite: { deck: 'decision-trees', slide: 32 }
					},
					{
						question: 'Play Tennis has 9 Yes and 5 No. What is the entropy of the whole set?',
						answer: '−(9/14) log₂(9/14) − (5/14) log₂(5/14) = 0.940.',
						cite: { deck: 'decision-trees', slide: 46 }
					},
					{
						question:
							'Fill in the blank: information gain = entropy of the parent − the ____ entropy of the children.',
						answer:
							'Weighted (average): each child’s entropy times |Sᵢ|/|S|, the fraction of the records it receives.',
						cite: { deck: 'decision-trees', slide: 31 }
					},
					{
						question: 'True or false: entropy is always between 0 and 1.',
						answer:
							'False. For two classes it is at most 1; with c classes the maximum is log₂ c: 2 for the 4 suits, and 5.70 for 52 cards (the slide prints 5.65, from rounding 1/52 to 0.019).',
						cite: { deck: 'decision-trees', slide: 29 }
					},
					{
						question:
							'True or false: entropy, Gini and misclassification error always choose the same split attribute.',
						answer:
							'False. The measures are consistent with one another, but the attribute chosen as the test condition may vary with the impurity measure.',
						cite: { deck: 'decision-trees', slide: 37 }
					},
					{
						question:
							'Why does an ID attribute such as Student ID get the highest gain, and what fixes it?',
						answer:
							'Each value holds a single record, so every child is pure and the gain is the greatest possible, yet the split says nothing about new records. Remove it as a predictor; gain ratio (C4.5) penalizes many partitions through Split_Info, and CART uses only binary splits.',
						cite: { deck: 'decision-trees', slide: [42, 43] }
					},
					{
						question: 'Which thresholds need checking for a binary split on Annual Income?',
						answer:
							'After sorting, only the midpoints between adjacent records with different class labels: 80 and 97. The best weighted Gini, 0.300, is at 97.',
						cite: { deck: 'decision-trees', slide: 41 }
					}
				]
			},
			{
				id: 'trees-overfitting',
				letter: 'd',
				title: 'Overfitting in trees; pre-pruning and post-pruning; Occam’s Razor',
				short: 'Overfitting and pruning',
				facts: [
					{
						text: 'Overfitting: the model “memorizes” the training set, with a very low error rate on training data yet a high error rate on test data, so it does not generalize. A good model has low training error and low generalization (testing) error.',
						cite: { deck: 'decision-trees', slide: [66, 72] }
					},
					{
						text: 'As the number of nodes grows, training error keeps falling while test error first falls, then rises. A small tree underfits (large training and testing error rates); a tree that is too large “almost perfectly fits” the training data but does not generalize to testing examples.',
						cite: { deck: 'decision-trees', slide: 73 }
					},
					{
						text: 'Reasons for overfitting: presence of noise and lack of representative samples. The likelihood of overfitting increases as a tree gets deeper, because its classifications rest on smaller subsets of the training data; overfitting involves splitting on an irrelevant feature.',
						cite: { deck: 'decision-trees', slide: [74, 79] }
					},
					{
						text: 'Mammal example with two mislabeled training records (Bat, Whale): M1 fits the training data perfectly (training error 0%) but has test error 30% (overfitting); the smaller M2 has training error 20% and test error 10%.',
						cite: { deck: 'decision-trees', slide: [75, 78] }
					},
					{
						text: 'Pruning removes subtrees likely due to noise and sample variance. The pruned tree is not consistent with the training set, but it generalizes better to new data. Pre-pruning (early stopping) stops growing when a partition has fewer instances than a threshold, the information gain is not sufficient, or the depth passes a limit; it is computationally efficient and works well for small datasets, but stopping too early fails to create the most effective trees.',
						cite: { deck: 'decision-trees', slide: [80, 81] }
					},
					{
						text: 'Post-pruning grows the tree to its maximum size, examines each branch, and prunes those likely due to overfitting. It tends to give better results than pre-pruning but costs more, because the entire tree is grown. Reduced error pruning: starting at the leaves, replace each node with its most popular class and keep the change if accuracy on a validation set is not affected. Cost complexity pruning: a nonnegative α sets the trade-off between misclassification error and model complexity (tree size); a larger α prefers smaller trees.',
						cite: { deck: 'decision-trees', slide: [83, 86] }
					},
					{
						text: 'Occam’s Razor: given two models with the same generalization (testing) error, the simpler model is preferred, because additional components in a more complex model have a greater chance of being fitted purely by chance. Pruned (smaller) trees are easier to interpret and have higher generalization accuracy.',
						cite: { deck: 'decision-trees', slide: [88, 89] }
					}
				],
				terms: [
					{
						term: 'Overfitting',
						meaning:
							'Low training error rate but high generalization error; the model memorizes the training set and does not generalize.',
						cite: { deck: 'decision-trees', slide: 72 }
					},
					{
						term: 'Underfitting',
						meaning: 'The tree is too small: large training and testing error rates.',
						cite: { deck: 'decision-trees', slide: 73 }
					},
					{
						term: 'Generalization (testing) error',
						meaning: 'Errors made on the test set, on previously unseen instances.',
						cite: { deck: 'decision-trees', slide: 72 }
					},
					{
						term: 'Pre-pruning (early stopping)',
						meaning:
							'Stop growing the tree early: partition size below a threshold, insufficient gain, or depth beyond a limit.',
						cite: { deck: 'decision-trees', slide: [80, 81] }
					},
					{
						term: 'Post-pruning',
						meaning:
							'Grow the tree to its maximum size, then prune branches likely due to overfitting.',
						cite: { deck: 'decision-trees', slide: 83 }
					},
					{
						term: 'Reduced error pruning',
						meaning:
							'From the leaves up, replace a node with its most popular class; keep the change if validation accuracy is not affected.',
						cite: { deck: 'decision-trees', slide: 85 }
					},
					{
						term: 'Cost complexity pruning',
						meaning:
							'A nonnegative penalty α (“complexity parameter”) sets the trade-off between misclassification error and model complexity; pruned subtrees are compared on a validation sample.',
						cite: { deck: 'decision-trees', slide: 86 }
					},
					{
						term: 'Occam’s Razor',
						meaning: 'Of two models with the same generalization error, prefer the simpler one.',
						cite: { deck: 'decision-trees', slide: 88 }
					}
				],
				table: {
					caption: 'Pre-pruning vs. post-pruning',
					columns: ['', 'Pre-pruning (early stopping)', 'Post-pruning'],
					rows: [
						{
							cells: [
								'When',
								'Stops growing the tree early',
								'Grows the tree to its maximum size, then examines each branch'
							],
							cite: { deck: 'decision-trees', slide: [80, 83] }
						},
						{
							cells: [
								'Techniques',
								'Partition size below a threshold; gain not sufficient; depth beyond a limit',
								'Reduced error pruning; cost complexity pruning'
							],
							cite: { deck: 'decision-trees', slide: [81, 84] }
						},
						{
							cells: [
								'scikit-learn',
								'max_depth, min_samples_leaf, min_samples_split, min_impurity_decrease',
								'ccp_alpha (0 = no pruning), cost_complexity_pruning_path'
							],
							cite: { deck: 'decision-trees', slide: [82, 87] }
						},
						{
							cells: [
								'Cost',
								'Computationally efficient (faster)',
								'More expensive: the entire tree is grown'
							],
							cite: { deck: 'decision-trees', slide: [81, 83] }
						},
						{
							cells: [
								'Results',
								'Stopping too early fails to create the most effective trees',
								'Tends to give better results'
							],
							cite: { deck: 'decision-trees', slide: [81, 83] }
						}
					]
				},
				code: {
					label: 'Models M1 and M2 (slides 75–78)',
					text: 'M1: Body Temperature\n├─ Warm-blooded → Gives Birth\n│                 ├─ Yes → Four-legged\n│                 │        ├─ Yes → Mammals\n│                 │        └─ No  → Non-mammals\n│                 └─ No  → Non-mammals\n└─ Cold-blooded → Non-mammals\nTraining error rate: 0%   Test error rate: 30%   (overfitting)\n\nM2: Body Temperature\n├─ Warm-blooded → Gives Birth\n│                 ├─ Yes → Mammals\n│                 └─ No  → Non-mammals\n└─ Cold-blooded → Non-mammals\nTraining error rate: 20%  Test error rate: 10%'
				},
				extra: 'content',
				examples: [
					{
						slug: 'decision-tree',
						state: { preset: 'm1-prune' },
						label: 'Reduced-error pruning of M1',
						note: 'post-pruning with a validation set'
					},
					{
						slug: 'decision-tree',
						state: { preset: 'restaurant-depth' },
						label: 'Pre-pruning: depth limit 2',
						note: 'a tree stopped early'
					},
					{
						slug: 'decision-tree',
						state: { preset: 'noisy-overfit' },
						label: 'Overfitting with noisy data',
						note: 'training and test error as the tree grows'
					}
				],
				questions: [
					{
						question: 'Which is faster, pre-pruning or post-pruning?',
						answer:
							'Pre-pruning. Post-pruning is more computationally expensive because the entire tree is grown first.',
						cite: { deck: 'decision-trees', slide: 83 }
					},
					{
						question:
							'M1 has training error 0% and test error 30%; M2 has 20% and 10%. Which overfits, and which tree is better?',
						answer:
							'M1 overfits: it fits the two mislabeled records (Bat, Whale). M2, the simpler tree, has the lower test error and is better.',
						cite: { deck: 'decision-trees', slide: [75, 78] }
					},
					{
						question: 'Why does even M2 misclassify a test record?',
						answer:
							'Its one test error, Spiny Anteater (warm-blooded and does not give birth, yet a mammal), is an “exceptional case”: unavoidable, part of the minimal error rate achievable by any classifier.',
						cite: { deck: 'decision-trees', slide: [76, 77] }
					},
					{
						question: 'True or false: a pruned tree is consistent with its training set.',
						answer:
							'False. Pruning gives trees that are not consistent with the training set used to build them, in exchange for better generalization.',
						cite: { deck: 'decision-trees', slide: 80 }
					},
					{
						question: 'True or false: Occam’s Razor says the simpler model is always preferred.',
						answer:
							'False. The simpler model is preferred when both models have the same generalization (testing) error.',
						cite: { deck: 'decision-trees', slide: 88 }
					},
					{
						question:
							'Fill in the blanks: in reduced error pruning, each node is replaced with its ____, and the change is kept if ____.',
						answer:
							'Most popular class; accuracy on the validation set (held out from the training set) is not affected.',
						cite: { deck: 'decision-trees', slide: 85 }
					},
					{
						question: 'In cost complexity pruning, what does a larger α do?',
						answer:
							'It penalizes tree size more, so smaller trees are preferred. In scikit-learn, ccp_alpha = 0 (the default) means no pruning; larger values prune more.',
						cite: { deck: 'decision-trees', slide: [86, 87] }
					},
					{
						question: 'Like max_depth, α is a hyperparameter: how is it chosen?',
						answer:
							'Not with the test set, which would make its score optimistic. Use k-fold cross-validation on the training set, with a grid search over the candidate values, and look at the test set once, at the very end.',
						cite: { deck: 'decision-trees', slide: [90, 92] }
					},
					{
						question: 'Name the scikit-learn pre-pruning hyperparameters.',
						answer:
							'max_depth (the most levels), min_samples_leaf (the fewest training examples a leaf may hold), min_samples_split (the fewest examples a node needs before it can be split), min_impurity_decrease (the smallest gain worth making a split for).',
						cite: { deck: 'decision-trees', slide: 82 }
					}
				]
			},
			{
				id: 'trees-tradeoffs',
				letter: 'e',
				title: 'Strengths and weaknesses; nonlinear decision regions; trees vs. linear models',
				short: 'Strengths and weaknesses',
				facts: [
					{
						text: 'Advantages: trees are very easy to explain (easier than linear regression), can be displayed graphically and interpreted by a non-expert, may more closely mirror human decision-making, and easily handle qualitative predictors with no dummy variables.',
						cite: { deck: 'decision-trees', slide: 96 }
					},
					{
						text: 'More advantages: inexpensive to construct; extremely fast at classifying unknown records, O(d) for depth d; redundant attributes do not hurt accuracy (once one is chosen, the other is not used for splitting); nonparametric, with no prior assumptions about probability distributions, means, variances, etc.',
						cite: { deck: 'decision-trees', slide: 97 }
					},
					{
						text: 'Disadvantage: trees usually do not have the same level of predictive accuracy as other data mining algorithms. Aggregating trees (bagging, boosting, random forests) improves it.',
						cite: { deck: 'decision-trees', slide: 96 }
					},
					{
						text: 'Each test compares one attribute with a value, so a tree cuts the feature space into axis-parallel rectangles and can separate nonlinear regions. The tree x < 0.43, then y < 0.47 (left) or y < 0.33 (right), separates the 15 points of two classes exactly (leaves 4/0, 0/4, 0/3, 4/0).',
						cite: { deck: 'decision-trees', slide: 95 }
					},
					{
						text: 'Linear true boundary: a linear model separates the two regions perfectly; a decision tree cannot, since its axis-parallel splits only approximate the diagonal with a staircase.',
						cite: { deck: 'decision-trees', slide: 93 }
					},
					{
						text: 'Nonlinear, box-shaped true boundary: a linear model cannot separate the two regions perfectly; a decision tree can, with one split on X₁ at −1 and one on X₂ at 1.',
						cite: { deck: 'decision-trees', slide: 94 }
					},
					{
						text: 'A linear classifier f(x) = sgn(w · x + b) separates two classes with a line (hyperplane). It has a low-dimensional parametric representation and is very fast at test time; its listed cons are that it works for two classes and that data may not be linearly separable, in which case no line separates the classes perfectly.',
						cite: { deck: 'ml-intro', slide: [20, 22] }
					}
				],
				table: {
					caption: 'Decision trees vs. linear models',
					columns: ['', 'Decision tree', 'Linear model'],
					rows: [
						{
							cells: [
								'Decision boundary',
								'Axis-parallel splits (rectangular regions); can be nonlinear',
								'A line (hyperplane): sgn(w · x + b)'
							]
						},
						{
							cells: [
								'Linear true boundary',
								'Approximates it with a staircase; cannot separate perfectly',
								'Separates perfectly'
							],
							cite: { deck: 'decision-trees', slide: 93 }
						},
						{
							cells: [
								'Box-shaped true boundary',
								'Separates perfectly',
								'Cannot separate perfectly'
							],
							cite: { deck: 'decision-trees', slide: 94 }
						},
						{
							cells: [
								'Explaining predictions',
								'Very easy; displayed graphically, read by a non-expert',
								'Harder: trees are easier to explain than linear regression'
							],
							cite: { deck: 'decision-trees', slide: 96 }
						},
						{
							cells: [
								'Qualitative predictors',
								'Handled directly, no dummy variables',
								'Need dummy (numeric) variables'
							],
							cite: { deck: 'decision-trees', slide: 96 }
						},
						{ cells: ['Model form', 'Nonparametric', 'Low-dimensional parametric representation'] },
						{ cells: ['Prediction speed', 'O(d), d = depth', 'Very fast at test time'] }
					]
				},
				code: {
					label: 'A tree with nonlinear decision regions (slide 95)',
					text: 'x < 0.43\n├─ Yes → y < 0.47\n│        ├─ Yes → ▽:4  ○:0\n│        └─ No  → ▽:0  ○:4\n└─ No  → y < 0.33\n         ├─ Yes → ▽:0  ○:3\n         └─ No  → ▽:4  ○:0'
				},
				extra: 'content',
				examples: [
					{
						slug: 'decision-tree',
						state: { preset: 'figure-4-20' },
						label: 'Figure 4.20: nonlinear regions',
						note: 'axis-parallel boxes from the tree’s tests'
					},
					{
						slug: 'decision-tree',
						state: { preset: 'linear-boundary' },
						label: 'A straight boundary',
						note: 'a tree approximates a diagonal boundary with steps; a line fits it'
					},
					{
						slug: 'decision-tree',
						state: { preset: 'box-boundary' },
						label: 'A box-shaped boundary',
						note: 'a tree fits it; a line cannot'
					}
				],
				questions: [
					{
						question: 'Linear true boundary: can a decision tree separate the regions?',
						answer:
							'No. A linear model separates them perfectly; a decision tree’s axis-parallel splits only approximate the diagonal with a staircase.',
						cite: { deck: 'decision-trees', slide: 93 }
					},
					{
						question:
							'Nonlinear (box-shaped) true boundary: can a decision tree separate the regions?',
						answer:
							'Yes: X₁ < −1 gives one class; otherwise X₂ ≥ 1 gives that class and X₂ < 1 the other. A linear model cannot separate these regions perfectly.',
						cite: { deck: 'decision-trees', slide: 94 }
					},
					{
						question: 'True or false: a decision tree can only produce linear decision boundaries.',
						answer:
							'False. Its axis-parallel splits combine into nonlinear (rectangular) regions, as in the tree x < 0.43, y < 0.47, y < 0.33.',
						cite: { deck: 'decision-trees', slide: 95 }
					},
					{
						question: 'True or false: redundant attributes reduce the accuracy of a decision tree.',
						answer:
							'False. Once one of two redundant attributes is chosen, the other is not used for splitting.',
						cite: { deck: 'decision-trees', slide: 97 }
					},
					{
						question: 'How long does classifying one record take with a tree of depth d?',
						answer: 'O(d): one attribute test per level from the root to a leaf.',
						cite: { deck: 'decision-trees', slide: 97 }
					},
					{
						question: 'Why are decision trees called a nonparametric approach?',
						answer:
							'They require no prior assumptions about probability distributions, means, variances, etc.',
						cite: { deck: 'decision-trees', slide: 97 }
					},
					{
						question: 'How can the predictive accuracy of decision trees be improved?',
						answer: 'By aggregating trees: bagging, boosting, random forests.',
						cite: { deck: 'decision-trees', slide: 96 }
					},
					{
						question:
							'Why are decision tree models relatively more descriptive than other types of classifier models?',
						answer:
							'Easier interpretation and easier to explain predicted values: each prediction follows a path of attribute tests.',
						cite: { deck: 'decision-trees', slide: 7 }
					}
				]
			}
		]
	},
	{
		id: 'ensembles',
		number: 5,
		title: 'Ensemble methods / random forests',
		items: [
			{
				id: 'ensembles-why',
				letter: 'a',
				title: 'Why ensembles are effective: conditions for success',
				short: 'Why ensembles work',
				facts: [
					{
						text: 'An ensemble method constructs and uses a set of base classifiers. Each model votes on the class of a test instance, and the class with the most votes is assigned. Ensembles usually greatly improve decision tree accuracy, and they can also be applied to other learning algorithms.',
						cite: { deck: 'ensembles', slide: [2, 3] }
					},
					{
						text: 'Take 25 binary base classifiers, each with error rate ε = 0.35. If all 25 are identical, they vote the same way on every test instance, so the ensemble error rate is still ε = 0.35.',
						cite: { deck: 'ensembles', slide: 4 }
					},
					{
						text: 'If the 25 are independent (their errors are uncorrelated), the ensemble is wrong only when more than half of them (13 or more) are wrong: e_ensemble = Σ_{i=13}^{25} C(25, i) εⁱ (1 − ε)^(25−i) = 0.06. That is much less than 35%.',
						cite: { deck: 'ensembles', slide: 5 }
					},
					{
						text: 'Two conditions are necessary for an ensemble classifier to perform better than a single classifier. The base classifiers should be independent of each other, and each should do no worse than a classifier doing random guessing (for a two-class problem, base classifier error rate ε < .5).',
						cite: { deck: 'ensembles', slide: 6 }
					},
					{
						text: 'Completely independent base classifiers are difficult to get in practice. Ensembles have still been shown to improve classification accuracy when there is some correlation.',
						cite: { deck: 'ensembles', slide: 6 }
					},
					{
						text: 'Ensemble error of 25 base classifiers as ε varies. Identical classifiers give the dashed diagonal (ensemble error = ε). Independent classifiers give the solid curve: below the diagonal for ε < 0.5, at 0.5 when ε = 0.5, and above the diagonal for ε > 0.5, where the ensemble performs worse than a single base classifier.',
						cite: { deck: 'ensembles', slide: 7 }
					},
					{
						text: 'Ensemble methods work best with unstable classifiers: base classifiers that are sensitive to minor perturbations in the training set, for example decision trees. Unstable classifiers have high variability.',
						cite: { deck: 'ensembles', slide: 16 }
					}
				],
				table: {
					caption:
						'Ensemble error of a majority vote of 25 binary classifiers. The independent column is computed from the slide 5 formula; slide 7 plots it as the solid curve.',
					columns: [
						'Base classifier error ε',
						'25 identical classifiers',
						'25 independent classifiers'
					],
					rows: [
						{ cells: ['0.20', '0.20', '0.0004'], cite: { deck: 'ensembles', slide: 7 } },
						{ cells: ['0.35', '0.35', '0.06'], cite: { deck: 'ensembles', slide: [4, 5] } },
						{ cells: ['0.45', '0.45', '0.306'], cite: { deck: 'ensembles', slide: 7 } },
						{ cells: ['0.50', '0.50', '0.50'], cite: { deck: 'ensembles', slide: 7 } },
						{ cells: ['0.55', '0.55', '0.694'], cite: { deck: 'ensembles', slide: 7 } },
						{ cells: ['0.65', '0.65', '0.940'], cite: { deck: 'ensembles', slide: 7 } }
					]
				},
				code: {
					label: 'Ensemble error, 25 independent classifiers',
					text: 'e_ensemble = Σ_{i=13}^{25} C(25, i) · εⁱ · (1 − ε)^(25−i)\n\nε = 0.35:  e_ensemble = 0.06    (6% much less than 35%)\nε = 0.50:  e_ensemble = 0.50\nε > 0.5:   e_ensemble > ε       (worse than a single base classifier)'
				},
				extra: 'content',
				examples: [
					{
						slug: 'ensembles',
						state: { preset: 'vote-25' },
						label: '25 classifiers, ε = 0.35',
						note: 'the binomial error of a majority vote of independent classifiers'
					},
					{
						slug: 'ensembles',
						state: { preset: 'vote-half' },
						label: 'ε = 0.5',
						note: 'base classifiers no better than a coin flip'
					},
					{
						slug: 'ensembles',
						state: { preset: 'vote-worse' },
						label: 'ε = 0.6: worse than one classifier',
						note: 'above ε = 0.5 the vote is worse than one base classifier'
					}
				],
				practice: { drills: ['trees-ensemble-vote'] },
				questions: [
					{
						question:
							'How can an ensemble method improve a classifier’s performance? (25 binary classifiers, each with ε = 0.35)',
						answer:
							'By combining base classifiers whose errors are independent (uncorrelated). Identical classifiers vote alike, so the ensemble error stays at 0.35. With independent classifiers, the majority is wrong only when 13 or more of the 25 are wrong, which has probability 0.06: 6%, much less than 35%.',
						cite: { deck: 'ensembles', slide: [4, 5] }
					},
					{
						question:
							'Short answer: three independent binary classifiers each have error rate 0.3. What is the error rate of their majority vote?',
						answer:
							'The vote is wrong when 2 or 3 of the classifiers are wrong: C(3, 2)(0.3)²(0.7) + (0.3)³ = 0.189 + 0.027 = 0.216, which is below 0.3.',
						cite: { deck: 'ensembles', slide: 5 }
					},
					{
						question:
							'True or false: a majority vote of 25 independent classifiers, each with error rate 0.6, has an error rate below 0.6.',
						answer:
							'False. When ε > 0.5 the ensemble performs worse than a single base classifier. For ε = 0.6 the ensemble error is 0.846.',
						cite: { deck: 'ensembles', slide: 7 }
					},
					{
						question:
							'True or false: an ensemble of 25 identical classifiers is more accurate than one of them.',
						answer:
							'False. Identical classifiers vote the same way on every test instance, so the ensemble error rate equals the base error rate (0.35 in the slide example).',
						cite: { deck: 'ensembles', slide: 4 }
					},
					{
						question:
							'Fill in the blank: for a two-class problem, each base classifier’s error rate must be less than ____.',
						answer: '.5 (0.5). A base classifier must do no worse than random guessing.',
						cite: { deck: 'ensembles', slide: 6 }
					},
					{
						question:
							'Why do ensemble methods work best with unstable classifiers such as decision trees?',
						answer:
							'Unstable classifiers are sensitive to minor perturbations in the training set. Different training sets therefore give different classifiers, whose errors are less correlated, and the vote averages out their high variability.',
						cite: { deck: 'ensembles', slide: 16 }
					}
				]
			},
			{
				id: 'ensembles-construct',
				letter: 'b',
				title:
					'Ways to construct an ensemble (manipulating training set, input features, class labels, learning algorithm)',
				short: 'Constructing an ensemble',
				facts: [
					{
						text: 'General procedure: construct a set of base classifiers from the training data, then predict the class label of previously unseen records by aggregating the predictions of every base classifier. The diagram has three steps. Step 1 creates multiple data sets D₁ … D_t from the original training data D. Step 2 builds multiple classifiers C₁ … C_t. Step 3 combines the classifiers into C*.',
						cite: { deck: 'ensembles', slide: [9, 10] }
					},
					{
						text: 'There are four methods for constructing an ensemble classifier: manipulating the training set, the input features, the class labels or the learning algorithm.',
						cite: { deck: 'ensembles', slide: 11 }
					},
					{
						text: 'Training set: multiple training sets are created by resampling the original data according to a sampling distribution (equal probability or weighted). The distribution determines how likely each example is to be selected, and a classifier is built from each training set. Bagging and boosting manipulate the training set.',
						cite: { deck: 'ensembles', slide: 12 }
					},
					{
						text: 'Input features: a subset of the input features is chosen at random from the overall collection, so each training set has a different feature set. Random forest manipulates the input features. It works well with datasets that contain highly redundant features.',
						cite: { deck: 'ensembles', slide: 13 }
					},
					{
						text: 'Class labels: used when there is a large number of classes, by transforming the problem into many binary class problems. To train, randomly partition the class labels into two disjoint subsets A₀ (class 0) and A₁ (class 1), train a base classifier on this reassignment, and repeat once for each base classifier. To test, each base classifier predicts one of its two subsets, every class in that subset receives a vote, and the class with the highest count wins.',
						cite: { deck: 'ensembles', slide: 14 }
					},
					{
						text: 'Learning algorithm: change the algorithm so that applying it to the same training data can give different models. In decision tree induction, randomly choose one of the top k attributes at each node instead of the best splitting attribute.',
						cite: { deck: 'ensembles', slide: 15 }
					}
				],
				table: {
					caption: 'The four ways to construct an ensemble classifier',
					columns: ['Method', 'What is varied', 'Example'],
					rows: [
						{
							cells: [
								'Manipulating the training set',
								'The original data is resampled (with equal probability or weighted) into multiple training sets',
								'Bagging, boosting'
							],
							cite: { deck: 'ensembles', slide: 12 }
						},
						{
							cells: [
								'Manipulating the input features',
								'Each training set gets a random subset of the input features',
								'Random forest'
							],
							cite: { deck: 'ensembles', slide: 13 }
						},
						{
							cells: [
								'Manipulating the class labels',
								'Each base classifier gets a random partition of the classes into A₀ (class 0) and A₁ (class 1)',
								'Problems with a large number of classes, turned into binary problems'
							],
							cite: { deck: 'ensembles', slide: 14 }
						},
						{
							cells: [
								'Manipulating the learning algorithm',
								'The algorithm is randomized, so the same data gives different models',
								'Decision tree induction that splits on a random one of the top k attributes'
							],
							cite: { deck: 'ensembles', slide: 15 }
						}
					]
				},
				extra: 'content',
				examples: [
					{
						slug: 'ensembles',
						state: { preset: 'four-ways' },
						label: 'Four ways to construct an ensemble',
						note: 'training set, input features, class labels, learning algorithm'
					},
					{
						slug: 'random-forest',
						state: { preset: 'tennis-top-k' },
						label: 'Play Tennis: one of the top 2 splits',
						note: 'randomness in the learning algorithm'
					},
					{
						slug: 'random-forest',
						state: { preset: 'tennis-forest' },
						label: 'Play Tennis: a random forest',
						note: 'a random subset of the input features at each split'
					}
				],
				questions: [
					{
						question: 'How can randomness be introduced into decision tree induction?',
						answer:
							'Instead of choosing the best splitting attribute at each node, randomly choose one of the top k attributes for splitting. This manipulates the learning algorithm.',
						cite: { deck: 'ensembles', slide: 15 }
					},
					{
						question:
							'Short answer: which construction method do bagging, boosting and random forests use?',
						answer:
							'Bagging and boosting manipulate the training set by resampling it with equal or weighted probability. Random forests manipulate the input features by choosing a random subset of them.',
						cite: { deck: 'ensembles', slide: [12, 13] }
					},
					{
						question:
							'Problem: the classes are {a, b, c, d}. Three base classifiers were trained with A₁ = {c, d}, A₁ = {b, d} and A₁ = {b, c}, with A₀ holding the other two classes each time. On a test instance they predict class 1, class 1 and class 0. Which class wins?',
						answer:
							'The predicted subsets are {c, d}, {b, d} and {a, d}, and every class in a predicted subset gets a vote. The counts are a 1, b 1, c 1, d 3, so class d wins.',
						cite: { deck: 'ensembles', slide: 14 }
					},
					{
						question:
							'Fill in the blank: random forest is an ensemble method that manipulates the ____.',
						answer: 'Input features (a random subset of the features).',
						cite: { deck: 'ensembles', slide: 13 }
					},
					{
						question:
							'True or false: manipulating the class labels turns a problem with many classes into many binary class problems.',
						answer: 'True.',
						cite: { deck: 'ensembles', slide: 14 }
					}
				]
			},
			{
				id: 'ensembles-bagging-boosting',
				letter: 'c',
				title:
					'Bagging and boosting: what each does to the training data (bootstrap samples vs. reweighted examples)',
				short: 'Bagging and boosting',
				facts: [
					{
						text: 'Bagging (bootstrap aggregating) manipulates the training set. It repeatedly samples with replacement according to a uniform probability distribution, so every instance has an equal chance of being picked; some instances may be picked several times and others not chosen at all. Each sample Dᵢ is a bootstrap sample of the same size as the training set.',
						cite: { deck: 'ensembles', slide: 17 }
					},
					{
						text: 'An instance is selected for Dᵢ with probability 1 − (1 − 1/N)^N, which converges to 1 − 1/e = 0.632. On average each Dᵢ contains 63% of the original training data, and about 37% of the instances are left out.',
						cite: { deck: 'ensembles', slide: 17 }
					},
					{
						text: 'Bagging algorithm: let n be the number of instances in the training data. For each of t iterations, sample n instances with replacement, apply the learning algorithm to the sample, and store the resulting model. To classify an instance, predict its class with each of the t models and return the class predicted most often.',
						cite: { deck: 'ensembles', slide: 18 }
					},
					{
						text: 'Bagging example with 10 instances (x = 0.1 … 1; y = 1, 1, 1, −1, −1, −1, −1, 1, 1, 1). The best single decision stump (x <= 0.35 or x <= 0.75) is 70% accurate. The majority vote of 10 stumps, one per bootstrap sample, classifies all 10 instances correctly (100%), which in effect is a decision tree of depth 2.',
						cite: { deck: 'ensembles', slide: [19, 24] }
					},
					{
						text: 'Bagging reduces variance and does not focus on any particular instance of the training data. It is therefore less susceptible to overfitting with noisy data and robust to minor perturbations in the training set. With stable base classifiers (not much variance) it can degrade performance, because the “training set is ~37% smaller than original data”: each bootstrap sample has the original size but holds only about 63% of the distinct original instances.',
						cite: { deck: 'ensembles', slide: 24 }
					},
					{
						text: 'Boosting samples with a nonuniform distribution to focus on the instances that are harder to classify. Every instance starts with weight 1/N. Each round draws a sample Dᵢ with replacement according to the weights and induces a classifier on Dᵢ. The weights of incorrectly classified instances are then increased and the weights of correctly classified instances decreased.',
						cite: { deck: 'ensembles', slide: [25, 26] }
					},
					{
						text: 'AdaBoost: the error is εᵢ = (1/N) [Σⱼ ωⱼ I(Cᵢ(xⱼ) ≠ yⱼ)] and the classifier importance is αᵢ = ½ ln((1 − εᵢ)/εᵢ). αᵢ is large and positive when εᵢ is close to 0 and large and negative when it is close to 1. After round j, each weight is multiplied by e^(−αⱼ) if the instance was classified correctly and by e^(αⱼ) if not, then divided by the normalization factor Zⱼ so that the weights sum to 1.',
						cite: { deck: 'ensembles', slide: [29, 31] }
					}
				],
				terms: [
					{
						term: 'Bagging (bootstrap aggregating)',
						meaning:
							'An ensemble method that repeatedly samples the training set with replacement under a uniform distribution and builds one classifier from each sample.',
						cite: { deck: 'ensembles', slide: [17, 18] }
					},
					{
						term: 'Bootstrap sample (Dᵢ)',
						meaning:
							'A sample drawn with replacement, the same size as the training set. On average it contains 63% of the original training data.',
						cite: { deck: 'ensembles', slide: 17 }
					},
					{
						term: 'Decision stump',
						meaning:
							'A one-level binary decision tree. Its splitting condition is x <= k, where k is the split point.',
						cite: { deck: 'ensembles', slide: 19 }
					},
					{
						term: 'Boosting',
						meaning:
							'An ensemble method that samples with a nonuniform distribution and gives harder instances more weight in future rounds.',
						cite: { deck: 'ensembles', slide: 25 }
					},
					{
						term: 'AdaBoost',
						meaning:
							'A popular boosting algorithm in which a base classifier’s importance depends on its error rate.',
						cite: { deck: 'ensembles', slide: 29 }
					},
					{
						term: 'αᵢ (importance of classifier)',
						meaning:
							'αᵢ = ½ ln((1 − εᵢ)/εᵢ), the importance of base classifier Cᵢ. It also sets the factor e^(±α) by which the instance weights are updated after the round.',
						cite: { deck: 'ensembles', slide: [29, 31] }
					},
					{
						term: 'Zⱼ (normalization factor)',
						meaning:
							'The sum that the updated weights are divided by, so that the weights for round j+1 sum to 1.',
						cite: { deck: 'ensembles', slide: 31 }
					}
				],
				table: {
					caption: 'What bagging and boosting do to the training data',
					columns: ['', 'Bagging', 'Boosting (AdaBoost)'],
					rows: [
						{
							cells: [
								'Sampling distribution',
								'Uniform: every instance has an equal chance of being selected',
								'Nonuniform: harder instances get more weight in future rounds'
							],
							cite: { deck: 'ensembles', slide: 25 }
						},
						{
							cells: [
								'Each Dᵢ',
								'A bootstrap sample: n instances drawn with replacement, the same size as the training set, holding about 63% of the distinct original instances',
								'Drawn with replacement according to the current weights ω (1/N each at the start)'
							]
						},
						{
							cells: [
								'After each round',
								'Nothing changes; no instance gets special focus',
								'Misclassified instances: weight × e^(α); correctly classified instances: weight × e^(−α); then all weights are divided by Zⱼ'
							]
						},
						{
							cells: [
								'Combining predictions',
								'Majority vote',
								'Each base classifier’s prediction is weighted by αᵢ'
							],
							cite: { deck: 'ensembles', slide: 36 }
						},
						{
							cells: [
								'Effect',
								'Reduces variance and is less susceptible to overfitting with noisy data; can degrade performance with stable base classifiers',
								'Focuses on the instances that are harder to classify'
							],
							cite: { deck: 'ensembles', slide: [24, 25] }
						}
					]
				},
				code: {
					label: 'AdaBoost round 1: error, importance, new weights',
					text: 'Stump: If x <= 0.75 then y = -1;  If x > 0.75 then y = 1\nWrong: x = 0.1, 0.2, 0.3   (ω = 0.1 each)\n\nε₁ = (1/10) [Σ ωⱼ · I] = (1/10)(0.1 × 3) = 0.03\nα₁ = ½ ln((1 − .03)/.03) ≈ 1.738\n\nwrong:  0.1 × e^1.738  = 0.568\nright:  0.1 × e^-1.738 = 0.018\nΣ = .568 × 3 + .018 × 7 = 1.83\nω₂ = each ÷ 1.83:  0.311 (x = 0.1–0.3),  0.01 (x = 0.4–1)'
				},
				extra: 'content',
				examples: [
					{
						slug: 'ensembles',
						state: { preset: 'bagging-slides' },
						label: 'Bagging with stumps: 10 rounds',
						note: 'bootstrap samples, a stump per sample, and the vote'
					},
					{
						slug: 'ensembles',
						state: { preset: 'adaboost-slides' },
						label: 'AdaBoost: 3 rounds',
						note: 'example weights, ε, α and the weighted vote'
					},
					{
						slug: 'ensembles',
						state: { preset: 'compare-slides' },
						label: 'Bootstrap samples vs reweighted examples',
						note: 'what each method does to the training data'
					}
				],
				questions: [
					{
						question:
							'What is the best performance of a decision stump on this data (x = 0.1 … 1, y = 1, 1, 1, −1, −1, −1, −1, 1, 1, 1)?',
						answer:
							'The best splits are x <= 0.35 and x <= 0.75, with a best accuracy of 70%. Each of them misclassifies three instances.',
						cite: { deck: 'ensembles', slide: 19 }
					},
					{
						question:
							'The round 1 bootstrap sample is x = 0.1, 0.2, 0.2, 0.3, 0.4, 0.4, 0.5, 0.6, 0.9, 0.9 with y = 1, 1, 1, 1, −1, −1, −1, −1, 1, 1. What stump will be learned?',
						answer: 'If x <= 0.35 then y = 1; if x > 0.35 then y = −1.',
						cite: { deck: 'ensembles', slide: 21 }
					},
					{
						question:
							'Problem: at x = 0.1 the ten bagged stumps vote 1, 1, 1, 1, 1, −1, −1, −1, −1, 1. What does the ensemble predict?',
						answer:
							'Sum = 6 − 4 = 2, so the sign is 1: class 1, which is the true class. Across all ten test instances the sums are 2, 2, 2, −6, −6, −6, −6, 2, 2, 2, and every sign matches the true class, for 100% accuracy.',
						cite: { deck: 'ensembles', slide: 23 }
					},
					{
						question:
							'What is the chance that a particular instance is not picked for a bootstrap sample of size N?',
						answer:
							'Each draw misses the instance with probability 1 − 1/N, so all N draws miss it with probability (1 − 1/N)^N ≈ e^(−1) = 0.368: a 36.8% chance of not being picked. An instance is selected with probability 1 − (1 − 1/N)^N → 1 − 1/e = 0.632, so the sample holds about 63.2% of the original instances. For N = 10: 0.9^10 ≈ 0.349.',
						cite: { deck: 'ensembles', slide: 17 }
					},
					{
						question:
							'Why may examples that were not chosen in the previous boosting round (instances #1 and #5) have a better chance of being selected in the next round?',
						answer:
							'Predictions on them in the previous round are likely to be wrong, since the classifier was not trained on them, and misclassified instances have their weights increased. As the rounds proceed, the hardest instances become even more prevalent: instance #4 is drawn once, then three times, then five times.',
						cite: { deck: 'ensembles', slide: 27 }
					},
					{
						question:
							'AdaBoost round 1: the stump x <= 0.75 → −1, x > 0.75 → 1 misclassifies x = 0.1, 0.2 and 0.3, each with weight 0.1. What are ε₁ and α₁?',
						answer: 'ε₁ = (1/10)(0.1 + 0.1 + 0.1) = 0.03 and α₁ = ½ ln((1 − .03)/.03) ≈ 1.738.',
						cite: { deck: 'ensembles', slide: 34 }
					},
					{
						question:
							'AdaBoost final prediction: at x = 0.1 the three stumps, with α = 1.738, 2.7784 and 4.1195, predict −1, 1 and 1. What is the prediction?',
						answer:
							'−1 × 1.738 + 1 × 2.7784 + 1 × 4.1195 = 5.16 > 0, so the prediction is class 1. The sums are 5.16 for x = 0.1–0.3, −3.08 for x = 0.4–0.7 and 0.397 for x = 0.8–1, so all ten instances are classified correctly. The slide’s Sign row prints −1 at x = 0.3, but the sum there is 5.16, so the correct sign is 1.',
						cite: { deck: 'ensembles', slide: 37 }
					},
					{
						question:
							'True or false: boosting increases the weights of correctly classified instances.',
						answer:
							'False. Boosting increases the weights of incorrectly classified instances and decreases the weights of correctly classified ones.',
						cite: { deck: 'ensembles', slide: 26 }
					},
					{
						question:
							'True or false: bagging can degrade performance when the base classifiers are stable.',
						answer:
							'True. Bagging reduces variance, and a stable classifier has little variance to reduce, while each bootstrap sample has about 37% fewer distinct instances than the original data.',
						cite: { deck: 'ensembles', slide: 24 }
					},
					{
						question:
							'Fill in the blank: an AdaBoost base classifier with error rate εᵢ = 0.5 has importance αᵢ = ____.',
						answer:
							'0, because ln(0.5/0.5) = 0. αᵢ is large and positive as εᵢ approaches 0 and large and negative as εᵢ approaches 1.',
						cite: { deck: 'ensembles', slide: [29, 30] }
					}
				]
			},
			{
				id: 'ensembles-forests',
				letter: 'd',
				title:
					'Random forests: how trees are built (bootstrap sample, random subset of features at each split) and used (majority vote); effects of the number of trees and of the feature subset; forests vs. single trees',
				short: 'Random forests',
				facts: [
					{
						text: 'Random forests are designed for decision tree classifiers, whereas bagging and boosting can be applied to other learning algorithms. They are an example of manipulating the input features. A forest combines the predictions of multiple decision trees, each induced from an independent set of random vectors generated from a fixed probability distribution (unlike boosting). Bagging using decision trees is a special case of random forests.',
						cite: { deck: 'ensembles', slide: 39 }
					},
					{
						text: 'Building each tree: the tree trains on a bootstrap sample of the training data (scikit-learn’s default, bootstrap=True). “Normal” decision tree induction uses the full set of features to determine each split; Forest-RI instead selects a random subset of features at each split. Each tree is grown to full size, without pruning.',
						cite: { deck: 'ensembles', slide: [41, 42] }
					},
					{
						text: 'Feature subset size: (log₂d + 1) for d features is commonly used. scikit-learn’s default for classification is sqrt(d), set by max_features (how many randomly chosen features each split may consider). For d = 16 that gives 5 or 4 features.',
						cite: { deck: 'ensembles', slide: [41, 42] }
					},
					{
						text: 'Using the forest: the overall prediction is the majority vote of all the individually trained trees.',
						cite: { deck: 'ensembles', slide: 41 }
					},
					{
						text: 'Number of trees (n_estimators, how many trees to grow): more trees rarely hurts, but costs time.',
						cite: { deck: 'ensembles', slide: 42 }
					},
					{
						text: 'Feature subset size trades the strength of each tree against how alike the trees are. A smaller subset makes the trees more different from each other (less correlated votes) but each tree weaker. A larger subset makes each tree stronger but the trees more alike, and with all d features (and bootstrap samples) the forest is just bagged decision trees.'
					},
					{
						text: 'Forests vs. single trees: on 24 classic data sets, the random forest is more accurate than a single decision tree on 20, equal on 2 (Credit, Horse) and less accurate on 2 (Iris, Led7). For example, Glass goes from 67.29% to 78.04% and Tic-tac-toe from 83.72% to 95.82%. The drawback is that combined models, with tens or hundreds of individual models, are rather hard to analyze.',
						cite: { deck: 'ensembles', slide: [45, 46] }
					}
				],
				terms: [
					{
						term: 'Random forest',
						meaning:
							'An ensemble of decision trees, each induced from an independent set of random vectors. Its prediction is the majority vote of the trees.',
						cite: { deck: 'ensembles', slide: [39, 41] }
					},
					{
						term: 'Forest-RI',
						meaning: 'Selection of a random subset of features to determine each split.',
						cite: { deck: 'ensembles', slide: 41 }
					},
					{
						term: 'n_estimators',
						meaning: 'How many trees to grow.',
						cite: { deck: 'ensembles', slide: 42 }
					},
					{
						term: 'max_features',
						meaning:
							'How many randomly chosen features each split may consider. The default for classification is sqrt(d).',
						cite: { deck: 'ensembles', slide: 42 }
					},
					{
						term: 'bootstrap (scikit-learn)',
						meaning: 'True by default: each tree trains on a bootstrap sample (bagging).',
						cite: { deck: 'ensembles', slide: 42 }
					},
					{
						term: 'Out-of-bag (OOB) error',
						meaning:
							'Each example is predicted using only the trees that never saw it. oob_score=True reports this as oob_score_.',
						cite: { deck: 'ensembles', slide: 43 }
					},
					{
						term: 'feature_importances_',
						meaning:
							'How much each feature’s splits reduce impurity, averaged over all trees. The scores sum to 1, and are computed from the training data.',
						cite: { deck: 'ensembles', slide: 44 }
					}
				],
				table: {
					caption: 'Single decision tree vs. random forest',
					columns: ['', 'Single decision tree', 'Random forest'],
					rows: [
						{
							cells: [
								'Training data',
								'The whole training set',
								'A bootstrap sample per tree (scikit-learn default)'
							],
							cite: { deck: 'ensembles', slide: 42 }
						},
						{
							cells: [
								'Features at each split',
								'The full set of features',
								'A random subset: log₂d + 1, or sqrt(d) in scikit-learn'
							],
							cite: { deck: 'ensembles', slide: 41 }
						},
						{
							cells: ['Tree size', 'Can be pruned', 'Grown to full size, without pruning'],
							cite: { deck: 'ensembles', slide: 41 }
						},
						{
							cells: ['Prediction', 'The leaf the instance reaches', 'Majority vote of all trees'],
							cite: { deck: 'ensembles', slide: 41 }
						},
						{
							cells: [
								'Accuracy on 24 data sets',
								'Mean 81.65%',
								'Mean 85.36%; higher than the tree on 20 data sets, equal on 2, lower on 2'
							],
							cite: { deck: 'ensembles', slide: 45 }
						},
						{
							cells: [
								'Validation estimate',
								'Needs a held-out set or cross-validation',
								'Out-of-bag error, from the ~37% of examples each tree never saw'
							],
							cite: { deck: 'ensembles', slide: 43 }
						},
						{
							cells: [
								'Interpretability',
								'One tree, readable as rules',
								'Tens or hundreds of models, rather hard to analyze'
							],
							cite: { deck: 'ensembles', slide: 46 }
						}
					]
				},
				code: {
					label: 'Random forest (slides 41–42, in the form of the slide 18 bagging algorithm)',
					text: 'Model generation:\n  For each of t trees (n_estimators):\n    Sample n instances with replacement from the training data.\n    Grow a decision tree on the sample to full size, without pruning;\n      at each split consider only a random subset of the d features\n      (log2 d + 1, or sqrt(d) in scikit-learn).\nClassification:\n  Predict the class with each tree.\n  Return the majority vote.'
				},
				extra: 'content',
				examples: [
					{
						slug: 'random-forest',
						state: { preset: 'tennis-forest' },
						label: 'Play Tennis: 5 trees, m = 2',
						note: 'bootstrap samples, the features tried at each split, and the vote'
					},
					{
						slug: 'random-forest',
						state: { preset: 'mammal-vote' },
						label: 'Mammals: the vote, out-of-bag error, importance',
						note: 'using a forest'
					},
					{
						slug: 'random-forest',
						state: { preset: 'curves-box' },
						label: 'Number of trees and m',
						note: 'accuracy as the number of trees and the subset size change'
					},
					{
						slug: 'random-forest',
						state: { preset: 'compare-box' },
						label: '25 trees against one',
						note: 'a forest’s decision regions next to a single tree’s'
					}
				],
				questions: [
					{
						question: 'How large should the feature subset be?',
						answer:
							'A subset of size (log₂d + 1) for d features is commonly used, and scikit-learn’s default for classification is sqrt(d). For d = 16 that is 5 features (log₂16 + 1) or 4 (sqrt(16)).',
						cite: { deck: 'ensembles', slide: 41 }
					},
					{
						question:
							'Problem: a forest of 7 trees votes yes, no, yes, yes, no, yes, no on a test instance. What does it predict?',
						answer:
							'Yes. The overall prediction is the majority vote of all the trees, here 4 to 3.',
						cite: { deck: 'ensembles', slide: 41 }
					},
					{
						question: 'True or false: each tree in a random forest is pruned to avoid overfitting.',
						answer: 'False. Each tree is grown to full size, without pruning.',
						cite: { deck: 'ensembles', slide: 41 }
					},
					{
						question:
							'True or false: growing more trees (a larger n_estimators) makes a random forest overfit.',
						answer: 'False. More trees rarely hurts, but costs time.',
						cite: { deck: 'ensembles', slide: 42 }
					},
					{
						question:
							'Short answer: what changes when each split may consider fewer features (a smaller max_features)?',
						answer:
							'The trees become more different from each other, so their errors are less correlated (closer to the first condition for success, independent base classifiers), but each tree is weaker because each split sees fewer features. A larger subset gives stronger but more similar trees, and with all d features the forest is bagged decision trees.',
						cite: { deck: 'ensembles', slide: 6 }
					},
					{
						question: 'Fill in the blank: bagging using decision trees is a special case of ____.',
						answer:
							'Random forests. Bagged decision trees are a random forest whose splits may consider all d features, so the trees differ only in their bootstrap samples.',
						cite: { deck: 'ensembles', slide: 39 }
					},
					{
						question:
							'How does a random forest estimate its accuracy without a separate validation set?',
						answer:
							'With the out-of-bag error. Each bootstrap sample leaves out about 37% of the training examples, so each example is predicted using only the trees that never saw it. With oob_score=True the forest reports this as oob_score_: a validation estimate with no separate split and no extra training, similar in spirit to cross-validation.',
						cite: { deck: 'ensembles', slide: 43 }
					},
					{
						question:
							'Short answer: how do random forests differ from boosting in how the training data for each tree is generated?',
						answer:
							'A forest draws every tree’s random vectors (its bootstrap sample and feature subsets) from the same fixed probability distribution, independently of the other trees. Boosting changes the sampling weights after each round to focus on misclassified instances.',
						cite: { deck: 'ensembles', slide: 39 }
					}
				]
			}
		]
	},
	{
		id: 'neural',
		number: 6,
		title: 'Neural networks',
		items: [
			{
				id: 'neural-neuron',
				letter: 'a',
				title: 'A neuron as weighted inputs plus activation; computing a single neuron’s output',
				short: 'A single neuron',
				facts: [
					{
						text: 'Each input is multiplied by a weight (how much it matters), and the products are added up, plus a bias b (how easily the neuron fires). The total is w·x + b, where w·x = w1x1 + w2x2 + w3x3.',
						cite: { deck: 'neural-nets', slide: 3 }
					},
					{
						text: 'The slide’s neuron outputs sgn(w·x + b): it fires (+1) if the total is above 0, else −1, so a total of exactly 0 gives −1. This single neuron is the perceptron.',
						cite: { deck: 'neural-nets', slide: 3 }
					},
					{
						text: 'The weights are what the network knows: learning = finding good weights.',
						cite: { deck: 'neural-nets', slide: 3 }
					},
					{
						text: 'The activation function is applied to the total. Real networks replace the hard step with a smooth curve: sigmoid(x) = 1 / (1 + e^−x) squashes any number into 0 to 1; ReLU is max(0, x), zero for negative inputs and unchanged for positive ones.',
						cite: { deck: 'neural-nets', slide: [8, 9] }
					},
					{
						text: 'A bias can be drawn as one more weight, on a constant input 1 (“1 = constant input that carries each neuron’s bias”).',
						cite: { deck: 'neural-nets', slide: 9 }
					},
					{
						text: 'Hidden 1 of the slide 9 network: inputs 1.0 and 0.0, weights 3.7 and 3.7, bias −1.5: sigmoid(1.0×3.7 + 0.0×3.7 + 1×(−1.5)) = sigmoid(2.2) = 0.90. For the network’s output neuron, an output above 0.5 means “yes”.',
						cite: { deck: 'neural-nets', slide: 9 }
					},
					{
						text: 'Biological neurons are a loose inspiration only (table below): signals combine, and if the total is strong enough the neuron fires; real neurons are far more complex.',
						cite: { deck: 'neural-nets', slide: 4 }
					}
				],
				terms: [
					{
						term: 'Weight',
						meaning:
							'How much an input matters: each input is multiplied by its weight. The weights are what the network knows.',
						cite: { deck: 'neural-nets', slide: 3 }
					},
					{
						term: 'Bias b',
						meaning:
							'Added to the weighted sum; sets how easily the neuron fires. Slide 9 draws it as a weight on a constant input 1.',
						cite: { deck: 'neural-nets', slide: 3 }
					},
					{
						term: 'Activation function',
						meaning: 'The function applied to the total w·x + b: the step (sgn), sigmoid, or ReLU.',
						cite: { deck: 'neural-nets', slide: 8 }
					},
					{
						term: 'Perceptron',
						meaning: 'The single neuron sgn(w·x + b), with outputs +1 and −1.',
						cite: { deck: 'neural-nets', slide: 3 }
					}
				],
				table: {
					caption: 'Biological and artificial neurons',
					columns: ['Biological', 'Artificial'],
					rows: [
						{ cells: ['Dendrites', 'Inputs x'], cite: { deck: 'neural-nets', slide: 4 } },
						{ cells: ['Synapse strength', 'Weights w'], cite: { deck: 'neural-nets', slide: 4 } },
						{
							cells: ['Cell body adds up signals', 'Weighted sum'],
							cite: { deck: 'neural-nets', slide: 4 }
						},
						{
							cells: ['Fires past a threshold', 'Output / activation'],
							cite: { deck: 'neural-nets', slide: 4 }
						}
					]
				},
				code: {
					label: 'One neuron, three activations (Hidden 1 of slide 9)',
					text: 'total = w·x + b = 1.0×3.7 + 0.0×3.7 + 1×(−1.5) = 2.2\nsigmoid(2.2) = 1 / (1 + e^−2.2) = 0.90\nsgn(2.2)     = +1            (total above 0)\nReLU(2.2)    = max(0, 2.2) = 2.2'
				},
				extra: 'content',
				examples: [
					{
						slug: 'neuron',
						state: { preset: 'hidden-1' },
						label: 'Hidden 1 of the XOR network',
						note: 'w·x + b, then the sigmoid'
					},
					{
						slug: 'neuron',
						state: { preset: 'umbrella' },
						label: 'Carry an umbrella?',
						note: 'weighted inputs and a sgn activation'
					},
					{
						slug: 'neuron',
						state: { preset: 'relu' },
						label: 'Hidden 2 with ReLU',
						note: 'the same total through ReLU'
					}
				],
				practice: { drills: ['neural-neuron'] },
				questions: [
					{
						question:
							'A neuron has inputs (1.0, 0.0), weights 2.9 and 2.9, and bias −4.5. What does it output with sigmoid? With sgn? With ReLU?',
						answer:
							'The total is 1.0×2.9 + 0.0×2.9 + 1×(−4.5) = −1.6. sigmoid(−1.6) = 0.17 (Hidden 2 of the slide 9 network); sgn gives −1, because the total is not above 0; ReLU gives max(0, −1.6) = 0.',
						cite: { deck: 'neural-nets', slide: [8, 9] }
					},
					{
						question:
							'Carry an umbrella? x1 = cloudy, x2 = forecast says rain, x3 = walking far (each 1 or 0), weights w1 = 1, w2 = 3, w3 = 0.5, bias b = −2. What does sgn(w·x + b) output for x = (1, 0, 1)? For x = (0, 1, 0)?',
						answer:
							'(1, 0, 1): 1 + 0.5 − 2 = −0.5, so −1 (no umbrella). (0, 1, 0): 3 − 2 = 1, so +1 (umbrella). The weights are the slide notes’ example; the notes give no bias value, so b = −2 is chosen here.',
						cite: { deck: 'neural-nets', slide: 3 }
					},
					{
						question: 'True or false: a sgn neuron whose total w·x + b is exactly 0 outputs +1.',
						answer: 'False. It fires (+1) only if the total is above 0, else it outputs −1.',
						cite: { deck: 'neural-nets', slide: 3 }
					},
					{
						question: 'Fill in the blank: the bias b sets ______.',
						answer: 'How easily the neuron fires (a built-in lean toward yes or no).',
						cite: { deck: 'neural-nets', slide: 3 }
					},
					{
						question:
							'Fill in the blank: a sigmoid output neuron’s answer means “yes” when its output is above ______.',
						answer: '0.5. The slide 9 output 0.76 means yes.',
						cite: { deck: 'neural-nets', slide: 9 }
					}
				]
			},
			{
				id: 'neural-separability',
				letter: 'b',
				title: 'What a single neuron can and can’t do (linear separability; AND/OR vs. XOR)',
				short: 'Linear separability',
				facts: [
					{
						text: 'A single neuron draws one straight line (it is a linear separator) and calls one side yes and the other no. AND and OR work, XOR doesn’t.',
						cite: { deck: 'neural-nets', slide: 5 }
					},
					{
						text: 'On the slide’s figure (x1 vertical, x2 horizontal, filled dot = 1, open dot = 0), one line separates (1, 1) from the other three points for x1 and x2, and (0, 0) from the other three for x1 or x2.',
						cite: { deck: 'neural-nets', slide: 5 }
					},
					{
						text: 'XOR is “one or the other but not both”: its two 1s sit on opposite corners from its two 0s, and no single straight line splits them.',
						cite: { deck: 'neural-nets', slide: 5 }
					},
					{
						text: 'For a two-input neuron sgn(w1x1 + w2x2 + b) the dividing line is w1x1 + w2x2 + b = 0: w = (1, 1) with b = −1.5 computes AND, with b = −0.5 computes OR.'
					},
					{
						text: 'This classic limitation (1969) stalled neural network research for years. The fix: combine neurons into layers.',
						cite: { deck: 'neural-nets', slide: 5 }
					},
					{
						text: 'The two-layer network of slide 9 computes XOR: (0, 0) gives about 0.22, (0, 1) and (1, 0) give 0.76, (1, 1) gives about 0.17; above 0.5 means yes.',
						cite: { deck: 'neural-nets', slide: 9 }
					},
					{
						text: 'The perceptron learning rule stops making mistakes after finitely many updates when the data is linearly separable (AND, OR); on XOR it never stops.'
					}
				],
				table: {
					caption: 'Outputs for (x1, x2); 1 is a filled dot on the slide 5 figure, 0 an open dot',
					columns: ['Function', '(0, 0)', '(0, 1)', '(1, 0)', '(1, 1)', 'One straight line?'],
					rows: [
						{
							cells: ['x1 and x2', '0', '0', '0', '1', 'Yes'],
							cite: { deck: 'neural-nets', slide: 5 }
						},
						{
							cells: ['x1 or x2', '0', '1', '1', '1', 'Yes'],
							cite: { deck: 'neural-nets', slide: 5 }
						},
						{
							cells: ['x1 xor x2', '0', '1', '1', '0', 'No'],
							cite: { deck: 'neural-nets', slide: 5 }
						}
					]
				},
				extra: 'content',
				examples: [
					{
						slug: 'neuron',
						state: { preset: 'and' },
						label: 'x1 and x2',
						note: 'one straight line separates the inputs'
					},
					{
						slug: 'neuron',
						state: { preset: 'xor' },
						label: 'x1 xor x2',
						note: 'no straight line gets all four points right'
					},
					{
						slug: 'neuron',
						state: { preset: 'learn-xor' },
						label: 'Try to learn XOR',
						note: 'the perceptron rule never settles'
					},
					{
						slug: 'neural-network',
						state: { preset: 'truth-table' },
						label: 'All four inputs: XOR',
						note: 'a hidden layer of two neurons computes XOR'
					}
				],
				questions: [
					{
						question: 'The XOR panel shows a “?”. Which straight line separates x1 xor x2?',
						answer:
							'None. A single neuron draws one straight line, and XOR’s two 1s sit on opposite corners from its two 0s. Combining neurons into layers fixes it: the slide 9 network computes XOR.',
						cite: { deck: 'neural-nets', slide: 5 }
					},
					{
						question:
							'Give weights and a bias for one sgn neuron that outputs +1 for x1 AND x2 and −1 otherwise.',
						answer:
							'For example w1 = w2 = 1, b = −1.5. (1, 1) gives 0.5 > 0, so +1; (1, 0) and (0, 1) give −0.5 and (0, 0) gives −1.5, so −1. The line x1 + x2 = 1.5 is like the AND line of the figure.',
						cite: { deck: 'neural-nets', slide: 5 }
					},
					{
						question: 'Change one number in that neuron so it computes x1 OR x2.',
						answer:
							'The bias: b = −0.5. (0, 0) gives −0.5, so −1; every other input gives at least 0.5, so +1.',
						cite: { deck: 'neural-nets', slide: 5 }
					},
					{
						question: 'True or false: with the right weights, a single neuron can compute XOR.',
						answer: 'False. No single straight line separates XOR’s 1s from its 0s.',
						cite: { deck: 'neural-nets', slide: 5 }
					},
					{
						question:
							'True or false: a network with one hidden layer of two sigmoid neurons can compute XOR.',
						answer:
							'True. The slide 9 network (two hidden sigmoid neurons, one sigmoid output) does: 0.22, 0.76, 0.76, 0.17 for (0, 0), (0, 1), (1, 0), (1, 1).',
						cite: { deck: 'neural-nets', slide: 9 }
					},
					{
						question: 'In the slide 9 network, what do the two hidden neurons compute?',
						answer:
							'Computed from the slide’s weights: Hidden 1 outputs 0.18, 0.90, 0.90, 1.00 for (0, 0), (0, 1), (1, 0), (1, 1): above 0.5 whenever an input is 1, roughly OR. Hidden 2 outputs 0.01, 0.17, 0.17, 0.79: above 0.5 only for (1, 1), roughly AND. The output weighs them 4.5 and −5.2: roughly OR and not AND, which is XOR.',
						cite: { deck: 'neural-nets', slide: 9 }
					},
					{
						question:
							'TensorFlow Playground demo: circle data with 0 hidden layers, then 1. What happens?',
						answer:
							'With 0 hidden layers the network fails, as slide 5 predicts: one straight line cannot separate the inner circle from the ring around it. One hidden layer with 3–4 neurons succeeds.',
						cite: { deck: 'neural-nets', slide: 18 }
					},
					{
						question: 'Fill in the blank: a single neuron is a linear ______.',
						answer:
							'Separator: it draws one straight line and calls one side yes and the other no.',
						cite: { deck: 'neural-nets', slide: 5 }
					}
				]
			},
			{
				id: 'neural-multilayer',
				letter: 'c',
				title:
					'Multilayer networks: input, hidden, output layers; why a nonlinear activation function is needed',
				short: 'Multilayer networks',
				facts: [
					{
						text: 'Input layer: the raw features. Hidden layers: each neuron weighs the outputs of the previous layer (all of them). Output layer: the answer.',
						cite: { deck: 'neural-nets', slide: 7 }
					},
					{
						text: 'Hidden neurons learn what to detect; nobody hand-designs them. Training finds useful features, learned internal descriptions called representations. “Deep” learning = many hidden layers.',
						cite: { deck: 'neural-nets', slide: 7 }
					},
					{
						text: 'Every line in the slide 7 picture is a weight: its layers of 3, 4, 4, and 1 neurons give 3×4 + 4×4 + 4×1 = 32.',
						cite: { deck: 'neural-nets', slide: 7 }
					},
					{
						text: 'Without an activation function, stacked layers collapse into one weighted sum: a weighted sum of weighted sums is another weighted sum, so ten layers are no better than one. The activation bends the output so extra layers can build more complex shapes.',
						cite: { deck: 'neural-nets', slide: 8 }
					},
					{
						text: 'Each new activation function fixed a problem with the one before it: step (slope 0 everywhere, so nothing to learn from), sigmoid (smooth, but the slope fades in deep nets), ReLU (slope 1 for positive inputs, so the signal survives; today’s default). See the table below.',
						cite: { deck: 'neural-nets', slide: 8 }
					},
					{
						text: 'A forward pass runs the network from inputs to outputs, layer by layer. The 2-2-1 sigmoid network of slide 9 turns input (1, 0) into 0.76 (code below).',
						cite: { deck: 'neural-nets', slide: 9 }
					},
					{
						text: 'Width and depth set the capacity: more hidden neurons give a more flexible decision boundary, and a bigger risk of fitting noise (one hidden layer with 3, 6, and 20 neurons on the slide).',
						cite: { deck: 'neural-nets', slide: 10 }
					}
				],
				table: {
					caption: 'Activation functions',
					columns: ['Activation', 'Output', 'Slope', 'Effect on learning'],
					rows: [
						{
							cells: [
								'Step (sgn)',
								'+1 if the total is above 0, else −1',
								'0 everywhere',
								'Nothing to learn from: a small change to a weight changes nothing'
							],
							cite: { deck: 'neural-nets', slide: 8 }
						},
						{
							cells: [
								'Sigmoid',
								'1 / (1 + e^−x), between 0 and 1',
								'At most 0.25 (at x = 0); flat at both ends',
								'Smooth, but the slope fades in deep nets: about 0.25¹⁰, one in a million, across ten layers (vanishing gradient)'
							],
							cite: { deck: 'neural-nets', slide: 8 }
						},
						{
							cells: [
								'ReLU',
								'max(0, x)',
								'1 for positive inputs, 0 for negative',
								'The signal survives through many layers; cheap; today’s default. A neuron stuck on negative inputs has slope 0 (dead ReLU)'
							],
							cite: { deck: 'neural-nets', slide: 8 }
						}
					]
				},
				code: {
					label: 'Forward pass (slide 9)',
					text: 'Hidden 1: sigmoid(1.0×3.7 + 0.0×3.7 + 1×(−1.5)) = sigmoid(2.2) = 0.90\nHidden 2: sigmoid(1.0×2.9 + 0.0×2.9 + 1×(−4.5)) = sigmoid(−1.6) = 0.17\nOutput:   sigmoid(0.90×4.5 + 0.17×(−5.2) + 1×(−2.0)) = sigmoid(1.17) = 0.76\n\nInput (1, 0) → 0.76 ≈ yes. This tiny net computes XOR!'
				},
				extra: 'content',
				examples: [
					{
						slug: 'neural-network',
						state: { preset: 'slide-9' },
						label: 'Input (1, 0)',
						note: 'the forward pass, neuron by neuron'
					},
					{
						slug: 'neural-network',
						state: { preset: 'weight-count' },
						label: 'Weights in a 3-4-4-1 network',
						note: 'input, hidden and output layers and their weights'
					},
					{
						slug: 'neural-network',
						state: { preset: 'no-activation' },
						label: 'The same weights without activations',
						note: 'the layers collapse into one weighted sum'
					},
					{
						slug: 'neural-network',
						state: { preset: 'circle-no-hidden' },
						label: 'Circle with no hidden layer',
						note: 'one neuron draws one straight line'
					}
				],
				questions: [
					{
						question: 'Why add a nonlinearity?',
						answer:
							'Without an activation function, stacked layers collapse into one weighted sum: a weighted sum of weighted sums is another weighted sum, so extra layers add nothing.',
						cite: { deck: 'neural-nets', slide: 8 }
					},
					{
						question:
							'Layer 1 computes h = 2x + 1 and layer 2 computes y = 3h − 1, with no activation function. Which single layer gives the same y?',
						answer: 'y = 3(2x + 1) − 1 = 6x + 2: one neuron with weight 6 and bias 2.',
						cite: { deck: 'neural-nets', slide: 8 }
					},
					{
						question:
							'How many weights does a fully connected network with layers of 3, 4, 4, and 1 neurons have?',
						answer:
							'3×4 + 4×4 + 4×1 = 32: every line in the picture is a weight. With one bias for each hidden and output neuron (4 + 4 + 1 = 9), there are 41 parameters.',
						cite: { deck: 'neural-nets', slide: 7 }
					},
					{
						question:
							'The slide 9 network gives 0.76 for input (1, 0). What does it give for the other inputs?',
						answer:
							'(0, 0) gives about 0.22 and (1, 1) about 0.17 (both no); (0, 1) is the same as (1, 0), 0.76 (yes). The network computes XOR.',
						cite: { deck: 'neural-nets', slide: 9 }
					},
					{
						question: 'Why did ReLU replace sigmoid as the default activation?',
						answer:
							'Sigmoid goes flat at both ends and its steepest slope is only 0.25. Backprop multiplies slopes layer by layer, so across ten layers the signal shrinks by about 0.25¹⁰, one in a million: the vanishing gradient. ReLU has slope 1 for positive inputs, so the signal passes through many layers, and it is cheap to compute.',
						cite: { deck: 'neural-nets', slide: 8 }
					},
					{
						question:
							'True or false: the features that hidden neurons detect are designed by hand.',
						answer:
							'False. Hidden neurons learn what to detect during training; nobody tells them what to look for.',
						cite: { deck: 'neural-nets', slide: 7 }
					},
					{
						question: 'Fill in the blank: “deep” learning means many ______ layers.',
						answer: 'Hidden.',
						cite: { deck: 'neural-nets', slide: 7 }
					},
					{
						question:
							'Fill in the blank: the slope of the step function is ______ everywhere, so gradient descent gets no signal from it.',
						answer:
							'0. A small change to a weight changes nothing; sigmoid fixed that by being smooth.',
						cite: { deck: 'neural-nets', slide: 8 }
					}
				]
			},
			{
				id: 'neural-softmax',
				letter: 'd',
				title: 'Multi-class output: softmax',
				short: 'Softmax',
				facts: [
					{
						text: 'For several classes the output layer has one neuron per class, and each gives a raw score (a “logit”). Raw scores can be negative and don’t sum to anything.',
						cite: { deck: 'neural-nets', slide: 11 }
					},
					{
						text: 'softmax(zᵢ) = e^(zᵢ) / Σⱼ e^(zⱼ). Step 1: exponentiate (all positive, gaps widen). Step 2: divide by the total (the results sum to 1).',
						cite: { deck: 'neural-nets', slide: 12 }
					},
					{
						text: 'Scores Cat 2.0, Dog 1.0, Truck −1.0 → e^z = 7.39, 2.72, 0.37, total 10.48 → probabilities 0.705, 0.259, 0.035: about 70 percent sure it is a cat. The rounded values add to 0.999.',
						cite: { deck: 'neural-nets', slide: 12 }
					},
					{
						text: 'The order of the classes never changes: the biggest score always gets the biggest probability. “Soft” because it is a smooth version of argmax: argmax gives all the weight to the top score, softmax gives it most of the weight.',
						cite: { deck: 'neural-nets', slide: 12 }
					},
					{
						text: 'Temperature divides the scores by a number T before softmax: T below 1 makes the winner even more dominant, T above 1 flattens the probabilities.',
						cite: { deck: 'neural-nets', slide: 12 }
					},
					{
						text: 'A language model ends in a softmax over its whole vocabulary (~50,000 tokens): a probability for every possible next token.',
						cite: { deck: 'neural-nets', slide: 12 }
					},
					{
						text: 'A softmax always outputs probabilities that sum to 1, even for inputs the model knows nothing about, so networks can be confidently wrong.',
						cite: { deck: 'neural-nets', slide: 20 }
					}
				],
				terms: [
					{
						term: 'Logit',
						meaning: 'The raw score one output neuron gives for its class; it can be negative.',
						cite: { deck: 'neural-nets', slide: 11 }
					},
					{
						term: 'Softmax',
						meaning:
							'Turns scores into probabilities: exponentiate each score, then divide by the total.',
						cite: { deck: 'neural-nets', slide: 12 }
					},
					{
						term: 'Argmax',
						meaning: 'Pick the class with the largest score.',
						cite: { deck: 'neural-nets', slide: [11, 12] }
					},
					{
						term: 'Temperature T',
						meaning: 'Divides the scores before softmax: T below 1 sharpens, T above 1 flattens.',
						cite: { deck: 'neural-nets', slide: 12 }
					}
				],
				table: {
					caption: 'Softmax of the slide 11 scores; the exact probabilities sum to 1',
					columns: ['Class', 'Score z', 'e^z', 'Softmax'],
					rows: [
						{ cells: ['Cat', '2.0', '7.39', '0.705'], cite: { deck: 'neural-nets', slide: 12 } },
						{ cells: ['Dog', '1.0', '2.72', '0.259'], cite: { deck: 'neural-nets', slide: 12 } },
						{ cells: ['Truck', '−1.0', '0.37', '0.035'], cite: { deck: 'neural-nets', slide: 12 } },
						{ cells: ['Total', '', '10.48', '1.000'], cite: { deck: 'neural-nets', slide: 12 } }
					]
				},
				extra: 'content',
				examples: [
					{
						slug: 'neural-network',
						state: { preset: 'cat-dog-truck' },
						label: 'Cat, Dog, Truck',
						note: 'softmax of the scores step by step: e^z, the total, divide'
					},
					{
						slug: 'neural-network',
						state: { preset: 'cold' },
						label: 'Temperature T = 0.5',
						note: 'the same scores divided by T before softmax'
					},
					{
						slug: 'neural-network',
						state: { preset: 'three-classes' },
						label: 'Three classes with a softmax output',
						note: 'a network with one output per class'
					}
				],
				practice: { drills: ['neural-softmax'] },
				questions: [
					{
						question: 'How confident is a score of 2.0?',
						answer:
							'A raw score alone doesn’t say: scores can be negative and don’t sum to anything. Softmax turns the scores 2.0, 1.0, −1.0 into probabilities, and the 2.0 becomes 0.705: about 70 percent sure it is a cat.',
						cite: { deck: 'neural-nets', slide: [11, 12] }
					},
					{
						question: 'Compute the softmax of the scores 1.0 and 0.0.',
						answer:
							'e^1.0 = 2.72 and e^0.0 = 1; the total is 3.72; the probabilities are 2.72 / 3.72 = 0.731 and 1 / 3.72 = 0.269.',
						cite: { deck: 'neural-nets', slide: 12 }
					},
					{
						question: 'Three classes all have the score 1.0. What does softmax give?',
						answer: '1/3 each: equal scores get equal probabilities.',
						cite: { deck: 'neural-nets', slide: 12 }
					},
					{
						question:
							'Divide the scores 2.0, 1.0, −1.0 by T = 2 before softmax. What are the probabilities?',
						answer:
							'z/T = 1.0, 0.5, −0.5; e^(z/T) = 2.718, 1.649, 0.607, total 4.974; probabilities 0.547, 0.331, 0.122. Flatter than 0.705, 0.259, 0.035: T above 1 flattens the probabilities.',
						cite: { deck: 'neural-nets', slide: 12 }
					},
					{
						question: 'True or false: softmax can change which class has the largest score.',
						answer: 'False. The biggest score always gets the biggest probability.',
						cite: { deck: 'neural-nets', slide: 12 }
					},
					{
						question:
							'True or false: adding the same number c to every score leaves the softmax unchanged.',
						answer:
							'True. Every e^(zᵢ) is multiplied by the same factor e^c, which cancels when dividing by the total.',
						cite: { deck: 'neural-nets', slide: 12 }
					},
					{
						question: 'What is the difference between argmax and softmax?',
						answer:
							'Argmax picks the largest score, giving it all the weight. Softmax gives the largest score most of the weight and every class a probability, all summing to 1.',
						cite: { deck: 'neural-nets', slide: 12 }
					},
					{
						question:
							'Fill in the blank: the raw score an output neuron gives for its class is called a ______.',
						answer: 'Logit.',
						cite: { deck: 'neural-nets', slide: 11 }
					}
				]
			},
			{
				id: 'neural-gradient-descent',
				letter: 'e',
				title: 'Loss and gradient descent (conceptual); the role of the learning rate',
				short: 'Loss and gradient descent',
				facts: [
					{
						text: 'The loss is one number scoring how bad the predictions are; training makes it small.',
						cite: { deck: 'neural-nets', slide: 13 }
					},
					{
						text: 'Cross-entropy: loss = −ln(probability given to the correct class). Confident and right → near 0; confident and wrong → huge: probability 0.99 gives 0.01, 0.70 gives 0.36, 0.01 gives 4.6. For the slide 12 cat, −ln(0.705) = 0.35.',
						cite: { deck: 'neural-nets', slide: 13 }
					},
					{
						text: 'Cross-entropy is used with softmax because its gradients behave much better. LLMs train on the same loss, with the actual next word as the correct class.',
						cite: { deck: 'neural-nets', slide: 13 }
					},
					{
						text: 'The perceptron learning rule: predict y′ = sgn(w·x + b), compare y′ with the true label y, nudge w ← w + α(y − y′)x. α is the learning rate, the size of each nudge. Predict, measure the error, adjust the weights: the pattern every neural network uses; gradient descent is the same pattern with a smoother error signal.',
						cite: { deck: 'neural-nets', slide: 6 }
					},
					{
						text: 'The loss depends on all the weights: picture it as a landscape whose height is the loss. The gradient points uphill; step the other way, w ← w − α · gradient, and repeat.',
						cite: { deck: 'neural-nets', slide: 14 }
					},
					{
						text: 'α (the learning rate) is the step size: too big overshoots and bounces, too small crawls. It is chosen by us, not learned (a hyperparameter).',
						cite: { deck: 'neural-nets', slide: [14, 16] }
					},
					{
						text: 'The slide 14 chart: loss = w² with α = 0.15, starting at w = −2.5; each step is smaller as the slope flattens (code below). Real networks have millions to billions of weights, so their landscape cannot be drawn, but the same idea works.',
						cite: { deck: 'neural-nets', slide: 14 }
					}
				],
				terms: [
					{
						term: 'Loss',
						meaning: 'One number scoring how bad the predictions are; training makes it small.',
						cite: { deck: 'neural-nets', slide: 13 }
					},
					{
						term: 'Cross-entropy',
						meaning: 'loss = −ln(probability given to the correct class).',
						cite: { deck: 'neural-nets', slide: 13 }
					},
					{
						term: 'Gradient',
						meaning: 'The direction in which the loss goes uphill, with one entry per weight.',
						cite: { deck: 'neural-nets', slide: 14 }
					},
					{
						term: 'Learning rate α',
						meaning:
							'The step size of each update (on slide 6, the size of each nudge in the perceptron rule).',
						cite: { deck: 'neural-nets', slide: 14 }
					}
				],
				table: {
					caption:
						'Gradient descent on loss = w² (gradient 2w) from w = −2.5: w ← w − α·2w = (1 − 2α)w',
					columns: ['α', 'One step', 'What happens'],
					rows: [
						{ cells: ['0.01', 'w ← 0.98w', 'Crawls: 2 percent closer to the minimum per step'] },
						{
							cells: [
								'0.15 (slide 14)',
								'w ← 0.7w',
								'Steady descent; each step smaller as the slope flattens'
							],
							cite: { deck: 'neural-nets', slide: 14 }
						},
						{ cells: ['0.5', 'w ← 0', 'Reaches the minimum in one step'] },
						{
							cells: ['0.9', 'w ← −0.8w', 'Overshoots: w changes sign every step but still shrinks']
						},
						{ cells: ['1.0', 'w ← −w', 'Bounces between −2.5 and 2.5 forever'] },
						{ cells: ['1.1', 'w ← −1.2w', 'Overshoots further every step: diverges'] }
					]
				},
				code: {
					label: 'Gradient descent on loss = w² (slide 14 chart; α = 0.15 from the notes)',
					text: 'gradient of w² = 2w\nw ← w − α · gradient = w − 0.15 × 2w = 0.7w\n\nstep   w           loss = w²\n0      −2.5        6.25\n1      −1.75       3.0625\n2      −1.225      1.5006\n3      −0.8575     0.7353\n4      −0.60025    0.3603\n5      −0.420175   0.1765'
				},
				extra: 'content',
				examples: [
					{
						slug: 'gradient-descent',
						state: { preset: 'slide-14' },
						label: 'The slide’s six dots: α = 0.15',
						note: 'gradient descent on loss = w²'
					},
					{
						slug: 'gradient-descent',
						state: { preset: 'too-small' },
						label: 'Too small: α = 0.01',
						note: 'slow progress'
					},
					{
						slug: 'gradient-descent',
						state: { preset: 'diverge' },
						label: 'Too big: α = 1.1',
						note: 'the steps grow and w diverges'
					},
					{
						slug: 'neural-network',
						state: { preset: 'wrong-class' },
						label: 'Confident and wrong',
						note: 'the cross-entropy loss −ln p'
					}
				],
				questions: [
					{
						question:
							'Take one gradient-descent step on loss = w² from w = −2.5 with α = 0.15. What is the new w?',
						answer:
							'The gradient is 2w = −5, so w ← −2.5 − 0.15 × (−5) = −1.75. The loss drops from 6.25 to 3.0625 (the second dot on the slide 14 chart).',
						cite: { deck: 'neural-nets', slide: 14 }
					},
					{
						question: 'What happens if the learning rate is too big? Too small?',
						answer:
							'Too big overshoots the valley and bounces (and can diverge); too small crawls and takes forever.',
						cite: { deck: 'neural-nets', slide: 14 }
					},
					{
						question:
							'True or false: the gradient points in the direction in which the loss goes down.',
						answer:
							'False. The gradient points uphill; gradient descent steps the other way, w ← w − α · gradient.',
						cite: { deck: 'neural-nets', slide: 14 }
					},
					{
						question:
							'The network gives the correct class probability 0.5. What is the cross-entropy loss?',
						answer: '−ln(0.5) = 0.69.',
						cite: { deck: 'neural-nets', slide: 13 }
					},
					{
						question:
							'The slide 12 network gives Dog 0.259. If the image is a dog, what is the loss? And if it is a cat?',
						answer:
							'Dog: −ln(0.259) = 1.35. Cat: −ln(0.705) = 0.35. The less probability the correct class gets, the bigger the loss.',
						cite: { deck: 'neural-nets', slide: [12, 13] }
					},
					{
						question: 'Why is cross-entropy used with softmax rather than squared error?',
						answer: 'Its gradients behave much better.',
						cite: { deck: 'neural-nets', slide: 13 }
					},
					{
						question:
							'Perceptron rule with α = 0.5, w = (0, 0), x = (1, 0), true label y = +1, prediction y′ = −1. What is the new w?',
						answer:
							'w ← w + α(y − y′)x = (0, 0) + 0.5 × 2 × (1, 0) = (1, 0). w moves toward x, so w·x is larger next time. A correct prediction (y = y′) leaves w unchanged.',
						cite: { deck: 'neural-nets', slide: 6 }
					},
					{
						question: 'Fill in the blank: in w ← w − α · gradient, α is the ______.',
						answer: 'Learning rate: the step size.',
						cite: { deck: 'neural-nets', slide: 14 }
					}
				]
			},
			{
				id: 'neural-sgd-backprop',
				letter: 'f',
				title: 'Stochastic gradient descent and backpropagation (conceptual)',
				short: 'SGD and backprop',
				facts: [
					{
						text: 'Gradient descent needs the gradient for every weight (millions to billions): how much the loss changes if each weight is nudged. Testing the weights one at a time is hopeless.',
						cite: { deck: 'neural-nets', slide: 15 }
					},
					{
						text: 'Backpropagation gets all the gradients in one forward pass plus one backward pass (chain rule). Forward: compute the prediction and the loss. Backward: send the blame back, layer by layer, getting every weight’s gradient.',
						cite: { deck: 'neural-nets', slide: 15 }
					},
					{
						text: 'The cost is roughly two passes through the network, no matter how many weights there are; that efficiency made training deep networks practical. Frameworks (PyTorch, TensorFlow) do it automatically.',
						cite: { deck: 'neural-nets', slide: 15 }
					},
					{
						text: 'Stochastic gradient descent updates on small random batches instead of all the data: noisy, but cheap and fast. A batch’s gradient points roughly the right way, and each step is cheap, so many more steps can be taken. “Stochastic” means random. The same recipe is used to train LLMs, at enormous scale.',
						cite: { deck: 'neural-nets', slide: 16 }
					},
					{
						text: 'Batch: a small random chunk of the training data used for one weight update (e.g., 32–256 examples). Epoch: one full pass through the training set; training repeats for many epochs.',
						cite: { deck: 'neural-nets', slide: 16 }
					},
					{
						text: 'Batch size, learning rate, and number of epochs are hyperparameters: chosen by us, not learned.',
						cite: { deck: 'neural-nets', slide: 16 }
					},
					{
						text: 'An LLM is built from the same ingredients: weights, softmax, cross-entropy, backprop + SGD. New: embeddings and attention.',
						cite: { deck: 'neural-nets', slide: 21 }
					}
				],
				terms: [
					{
						term: 'Forward pass',
						meaning: 'Running the network from inputs to outputs: the prediction and the loss.',
						cite: { deck: 'neural-nets', slide: 15 }
					},
					{
						term: 'Backpropagation',
						meaning:
							'A backward pass that sends the blame back with the chain rule, getting every weight’s gradient.',
						cite: { deck: 'neural-nets', slide: 15 }
					},
					{
						term: 'Stochastic gradient descent (SGD)',
						meaning:
							'Gradient descent with one update per small random batch instead of all the data.',
						cite: { deck: 'neural-nets', slide: 16 }
					},
					{
						term: 'Batch',
						meaning:
							'A small random chunk of the training data used for one weight update (e.g., 32–256 examples).',
						cite: { deck: 'neural-nets', slide: 16 }
					},
					{
						term: 'Epoch',
						meaning: 'One full pass through the training set.',
						cite: { deck: 'neural-nets', slide: 16 }
					},
					{
						term: 'Hyperparameter',
						meaning:
							'A setting chosen by us, not learned: batch size, learning rate, number of epochs.',
						cite: { deck: 'neural-nets', slide: 16 }
					}
				],
				table: {
					caption: 'One update on all the data against one update per batch',
					columns: ['', 'Gradient descent on all the data', 'Stochastic gradient descent'],
					rows: [
						{
							cells: [
								'Data for one update',
								'The whole training set',
								'One small random batch (e.g., 32–256 examples)'
							],
							cite: { deck: 'neural-nets', slide: 16 }
						},
						{
							cells: ['Cost of one update', 'Too slow, and unnecessary', 'Cheap'],
							cite: { deck: 'neural-nets', slide: 16 }
						},
						{
							cells: [
								'Gradient',
								'The exact gradient of the training loss',
								'Noisy, but points roughly the right way'
							],
							cite: { deck: 'neural-nets', slide: 16 }
						},
						{ cells: ['Updates per epoch', '1', 'Training-set size ÷ batch size (rounded up)'] }
					]
				},
				code: {
					label: 'Training a network with backprop and SGD (slides 6, 14–16)',
					text: 'start with random weights\nrepeat for many epochs:                (one epoch = one full pass)\n    cut the training set into small random batches\n    for each batch:\n        forward:  compute the predictions and the loss\n        backward: send the blame back, getting every weight’s gradient\n        for every weight: w ← w − α · gradient'
				},
				extra: 'content',
				examples: [
					{
						slug: 'gradient-descent',
						state: { preset: 'batches-32' },
						label: '1,000 examples, batches of 32',
						note: 'mini-batches, updates per epoch and epochs'
					},
					{
						slug: 'neural-network',
						state: { preset: 'train-xor' },
						label: 'Learn XOR with a 2-2-1 network',
						note: 'forward and backward passes'
					},
					{
						slug: 'neural-network',
						state: { preset: 'circle-full-batch' },
						label: 'Circle, one batch of all 100 points',
						note: 'one update per epoch against ten'
					}
				],
				questions: [
					{
						question: 'Why is backpropagation needed?',
						answer:
							'Gradient descent needs the gradient for every weight, millions to billions of them. Backprop gets them all in one forward pass plus one backward pass, about the cost of two passes through the network no matter how many weights there are.',
						cite: { deck: 'neural-nets', slide: 15 }
					},
					{
						question:
							'A training set has 10,000 examples and the batch size is 100. How many weight updates are in one epoch? In 5 epochs?',
						answer: '10,000 / 100 = 100 updates per epoch (one per batch); 500 in 5 epochs.',
						cite: { deck: 'neural-nets', slide: 16 }
					},
					{
						question: 'True or false: the learning rate is learned by backpropagation.',
						answer: 'False. The learning rate is a hyperparameter, chosen by us, not learned.',
						cite: { deck: 'neural-nets', slide: 16 }
					},
					{
						question:
							'True or false: stochastic gradient descent computes the gradient on all the training data before each update.',
						answer: 'False. It updates on small random batches: noisy, but cheap and fast.',
						cite: { deck: 'neural-nets', slide: 16 }
					},
					{
						question:
							'True or false: backpropagation computes the gradient of one weight at a time.',
						answer: 'False. One backward pass gives every weight’s gradient.',
						cite: { deck: 'neural-nets', slide: 15 }
					},
					{
						question: 'Do brains learn by backprop?',
						answer:
							'Nobody has shown that. Backprop is an engineering method, not a model of the brain.',
						cite: { deck: 'neural-nets', slide: 4 }
					},
					{
						question:
							'Fill in the blank: one full pass through the training set is called an ______.',
						answer: 'Epoch.',
						cite: { deck: 'neural-nets', slide: 16 }
					},
					{
						question:
							'Fill in the blank: backprop passes the blame backward layer by layer using the ______ rule from calculus.',
						answer: 'Chain.',
						cite: { deck: 'neural-nets', slide: 15 }
					}
				]
			}
		]
	},
	{
		id: 'llm',
		number: 7,
		title: 'Large language models',
		items: [
			{
				id: 'llm-next-token',
				letter: 'a',
				title:
					'Core idea: predict the next token; generate by predict, pick, append; why the text “labels itself”',
				short: 'Next-token prediction',
				facts: [
					{
						text: 'An LLM does what phone autocomplete does, with a far better predictor: for “The cat sat on the ___” its output is a probability for every possible next token (illustrative: mat 0.40, floor 0.25, sofa 0.15, roof 0.10, bed 0.05, other 0.05). The probabilities come from a softmax over the vocabulary (about 50,000 tokens for GPT-2).',
						cite: { deck: 'llm', slide: 4 }
					},
					{
						text: 'Generation repeats predict, pick, append: the model gives probabilities for the next token, one token is picked (greedy, sampling, temperature), it is appended to the text, and the model runs again: “The cat sat” → on, “The cat sat on” → the, “The cat sat on the” → mat. This is autoregressive generation; each new token needs another pass through the model.',
						cite: { deck: 'llm', slide: 5 }
					},
					{
						text: 'To predict text well, a model must absorb grammar, facts, and patterns of reasoning: “The capital of France is ___” → Paris, “She poured the water, so the glass was ___” → full, “12 + 7 = ___” → 19, “def add(a, b): return ___” → a + b. It learns statistical patterns from text; it does not look facts up.',
						cite: { deck: 'llm', slide: 6 }
					},
					{
						text: 'The text labels itself: no human labeling, the next word in the text is the answer. Any text is training data and one passage gives many examples (self-supervised learning): a sentence of n tokens gives n − 1 (context, target) pairs. That is why LLMs can learn from huge amounts of internet text.',
						cite: { deck: 'llm', slide: 8 }
					},
					{
						text: 'Training: batch of text → predict next token at every position → cross-entropy loss → backprop → SGD update. The loss at a position is −ln(p), where p is the probability given to the true next token: p = 0.90 → 0.11, 0.40 → 0.92, 0.01 → 4.61. With the causal mask, one pass over n tokens gives a prediction at every position.',
						cite: { deck: 'llm', slide: 30 }
					},
					{
						text: 'An LLM uses a classifier’s ingredients (weights, softmax, cross-entropy, backprop + SGD): text as tokens (vectors) → many layers (transformer) → softmax over ~50,000 tokens. New: embeddings and attention.',
						cite: { deck: 'neural-nets', slide: 21 }
					}
				],
				terms: [
					{
						term: 'Autoregressive generation',
						meaning:
							'Producing text one token at a time: predict the next-token probabilities, pick a token, append it, run the model again.',
						cite: { deck: 'llm', slide: 5 }
					},
					{
						term: 'Self-supervised learning',
						meaning:
							'Training where the labels come from the data itself: the target for each prefix of a text is its next token.',
						cite: { deck: 'llm', slide: 8 }
					},
					{
						term: 'Cross-entropy loss',
						meaning: '−ln(p), where p is the probability given to the true next token.',
						cite: { deck: 'llm', slide: 30 }
					}
				],
				table: {
					caption:
						'The text labels itself (slide 8): every prefix is a context, the next word its target',
					columns: ['Context so far', 'Target'],
					rows: [
						{ cells: ['The', 'cat'], cite: { deck: 'llm', slide: 8 } },
						{ cells: ['The cat', 'sat'], cite: { deck: 'llm', slide: 8 } },
						{ cells: ['The cat sat', 'on'], cite: { deck: 'llm', slide: 8 } },
						{ cells: ['The cat sat on', 'the'], cite: { deck: 'llm', slide: 8 } }
					]
				},
				code: {
					label: 'Predict, pick, append (slides 5, 38)',
					text: 'text ← "The cat sat"\nrepeat:\n    probabilities ← model(text)     # blocks × N → softmax\n    token ← pick(probabilities)     # greedy, sampling, temperature, top-k, top-p\n    text ← text + token             # append, then run the model again\n\n"The cat sat" → on    "The cat sat on" → the    "The cat sat on the" → mat'
				},
				extra: 'content',
				examples: [
					{
						slug: 'decoding',
						state: { preset: 'slide-5' },
						label: 'Predict, pick, append',
						note: 'greedy decoding one pass per token, and the training pairs a text gives'
					},
					{
						slug: 'decoding',
						state: { preset: 'slide-4' },
						label: 'Next-word probabilities',
						note: 'a distribution over the next word'
					}
				],
				questions: [
					{
						question: 'What is a GPT trained to do, and what is the loss?',
						answer:
							'Predict the next token. The loss is cross-entropy: −ln of the probability the model gave the true next token, at every position.',
						cite: { deck: 'llm', slide: 38 }
					},
					{
						question:
							'What does the loss look like if the model gave probability 0.01 to the right word?',
						answer:
							'About 4.6 (−ln 0.01 = 4.61): very large. Probability 0.40 gives 0.92 and 0.90 gives 0.11.',
						cite: { deck: 'llm', slide: 30 }
					},
					{
						question: 'When an LLM is trained with cross-entropy, what is the “correct class”?',
						answer:
							'The actual next word at each position of the text; the loss is −ln of the probability the model gave it.',
						cite: { deck: 'neural-nets', slide: 13 }
					},
					{
						question:
							'How many training examples does “The cat sat on the mat” give, one token per word?',
						answer:
							'Five: n tokens give n − 1 pairs. The → cat, The cat → sat, The cat sat → on, The cat sat on → the, The cat sat on the → mat.',
						cite: { deck: 'llm', slide: 8 }
					},
					{
						question:
							'True or false: training a language model on next-token prediction needs humans to label each example.',
						answer:
							'False. The label is the next token of the text itself (self-supervised learning), so any text is training data.',
						cite: { deck: 'llm', slide: 8 }
					},
					{
						question:
							'Fill in the blanks: to generate text, the model repeats three steps: ____, ____, ____.',
						answer: 'Predict, pick, append.',
						cite: { deck: 'llm', slide: 5 }
					},
					{
						question: 'Why do long answers take longer to generate?',
						answer: 'Each new token needs another pass through the model.',
						cite: { deck: 'llm', slide: 5 }
					},
					{
						question: 'Why is predicting the next word so powerful?',
						answer:
							'Doing it well requires absorbing grammar, facts, common sense, arithmetic, and code conventions from text. The model still only learns statistical patterns, so it can be wrong in fluent ways.',
						cite: { deck: 'llm', slide: 6 }
					}
				]
			},
			{
				id: 'llm-tokens',
				letter: 'b',
				title:
					'Tokens and byte-pair encoding (why subword tokens); positional information, embeddings',
				short: 'Tokens and embeddings',
				facts: [
					{
						text: 'The model reads tokens, not words or letters. A token is a common chunk of text: a word, part of a word, or punctuation (illustrative split: Token | ization | ·is | ·un | believ | ably | ·useful, where “·” marks a leading space; spaces are part of tokens). GPT-2’s vocabulary has 50,257 tokens.',
						cite: { deck: 'llm', slide: 9 }
					},
					{
						text: 'Why subwords: letters give a tiny vocabulary but very long sequences; whole words give short sequences but a huge vocabulary that cannot handle new words, names, or typos; subwords (~50,000) are the compromise: common words are single tokens, rare words are split into pieces.',
						cite: { deck: 'llm', slide: 9 }
					},
					{
						text: 'Byte-pair encoding (BPE): start with single characters, find the most frequent adjacent pair and merge it into a new token, and repeat until the vocabulary is the size you want. Common strings become single tokens (on real text: t + h → th, then th + e → the). GPT-2’s BPE works on bytes, so it can encode any text.',
						cite: { deck: 'llm', slide: 10 }
					},
					{
						text: 'Rules of thumb for English: about 4 characters per token; about 75 words ≈ 100 tokens. Numbers, code, and non-English text often need more tokens. Context limits, speed, and cost are all counted in tokens.',
						cite: { deck: 'llm', slide: 11 }
					},
					{
						text: 'A token ID is just a label: it says nothing about meaning. Each token gets an embedding, a vector of numbers (768 for GPT-2 small). The vectors form a lookup table (row i is token i’s vector), learned by backprop like any other weights: 50,257 tokens × 768 numbers ≈ 38.6 million learned weights, about a third of GPT-2 small.',
						cite: { deck: 'llm', slide: 12 }
					},
					{
						text: 'Training pulls tokens used in similar contexts closer together, so similar meanings get similar vectors (animals, vehicles, and cities form clusters). Famous example: king − man + woman ≈ queen (word2vec, 2013), a simplification.',
						cite: { deck: 'llm', slide: 13 }
					},
					{
						text: '“dog bites man” and “man bites dog” use the same words, and attention has no built-in sense of order, so a position vector is added to each token: model input = token embedding + position vector. GPT-2 learns one vector per position (1,024, which caps its context at 1,024 tokens); newer models use rotary embeddings (RoPE).',
						cite: { deck: 'llm', slide: 14 }
					}
				],
				terms: [
					{
						term: 'Token',
						meaning:
							'A common chunk of text from a fixed vocabulary: a word, part of a word, or punctuation.',
						cite: { deck: 'llm', slide: 9 }
					},
					{
						term: 'Byte-pair encoding (BPE)',
						meaning:
							'Builds the vocabulary by repeatedly merging the most frequent adjacent pair of symbols into a new token.',
						cite: { deck: 'llm', slide: 10 }
					},
					{
						term: 'Embedding',
						meaning:
							'The learned vector for a token: one row of a lookup table (768 numbers in GPT-2 small).',
						cite: { deck: 'llm', slide: 12 }
					},
					{
						term: 'Position vector',
						meaning:
							'A vector for each position in the context, added to the token embedding; GPT-2 learns 1,024 of them.',
						cite: { deck: 'llm', slide: 14 }
					},
					{
						term: 'Rotary embeddings (RoPE)',
						meaning:
							'Encode position by rotating the query and key vectors inside attention; extend better to long contexts.',
						cite: { deck: 'llm', slide: 14 }
					}
				],
				table: {
					caption: 'Choice of pieces (slide 9)',
					columns: ['Pieces', 'Vocabulary', 'Sequence length', 'New words?'],
					rows: [
						{ cells: ['Letters', 'tiny', 'very long', 'yes'], cite: { deck: 'llm', slide: 9 } },
						{ cells: ['Whole words', 'huge', 'short', 'no'], cite: { deck: 'llm', slide: 9 } },
						{
							cells: ['Subwords', '~50,000', 'medium', 'yes (split up)'],
							cite: { deck: 'llm', slide: 9 }
						}
					]
				},
				code: {
					label: 'BPE on aaabdaaabac (slide 10)',
					text: 'Step  Merge     Text\n0     (start)   aaabdaaabac\n1     aa → Z    ZabdZabac     aa occurs 4 times (overlaps counted)\n2     ab → Y    ZYdZYac       ab occurs twice (Za also twice; the slide picks ab)\n3     ZY → X    XdXac         ZY occurs twice'
				},
				extra: 'content',
				examples: [
					{
						slug: 'tokenizer',
						state: { preset: 'slide-10' },
						label: 'aaabdaaabac, 3 merges',
						note: 'byte-pair encoding with the pair counts at each step'
					},
					{
						slug: 'tokenizer',
						state: { preset: 'corpus' },
						label: 'Words: the cat sat on the mat …',
						note: 'merges learned from text and applied to new text'
					},
					{
						slug: 'tokenizer',
						state: { preset: 'corpus-unknown' },
						label: 'Tokenizing a word with new letters',
						note: 'unseen words still become tokens'
					}
				],
				questions: [
					{
						question: 'Why not feed raw token IDs to the network?',
						answer:
							'IDs are arbitrary labels with no notion of similarity; embeddings let similar tokens have similar numbers.',
						cite: { deck: 'llm', slide: 22 }
					},
					{
						question: 'Why does the model need position information?',
						answer:
							'Attention alone ignores word order: it treats its inputs as a bag of vectors, so without position vectors “dog bites man” and “man bites dog” would look the same. Adding a position vector to each token embedding makes them differ.',
						cite: { deck: 'llm', slide: 14 }
					},
					{
						question: 'Why not use letters or whole words as tokens?',
						answer:
							'Letters make sequences very long. Whole words make the vocabulary huge, and the model could not handle new words, names, or typos. Subwords keep common words whole and split rare ones.',
						cite: { deck: 'llm', slide: 9 }
					},
					{
						question: 'Run three BPE merges on aaabdaaabac.',
						answer:
							'aa is the most frequent pair (4 times, overlaps counted): aa → Z gives ZabdZabac. Then Za and ab tie at 2 and the slide merges ab → Y: ZYdZYac. Then ZY (twice) → X: XdXac.',
						cite: { deck: 'llm', slide: 10 }
					},
					{
						question: 'About how many tokens is a 300-word English text?',
						answer: 'About 400: 75 words ≈ 100 tokens, and 300 words is 4 × 75.',
						cite: { deck: 'llm', slide: 11 }
					},
					{
						question: 'How many learned weights are in GPT-2 small’s token embedding table?',
						answer: '50,257 × 768 ≈ 38.6 million, about a third of its 124 million parameters.',
						cite: { deck: 'llm', slide: 12 }
					},
					{
						question: 'Fill in the blanks: model input = ____ + ____.',
						answer: 'Token embedding + position vector (the two vectors are added).',
						cite: { deck: 'llm', slide: 14 }
					},
					{
						question:
							'True or false: “bank” in “She sat on the river bank” and in “She deposited cash at the bank” starts with the same embedding vector.',
						answer:
							'True. The embedding table gives every occurrence of a token the same vector; attention then updates it using the other words.',
						cite: { deck: 'llm', slide: 15 }
					}
				]
			},
			{
				id: 'llm-attention',
				letter: 'c',
				title: 'Attention: query, key, value, why context is needed; the causal mask',
				short: 'Attention',
				facts: [
					{
						text: 'Words need context: the embedding table gives every occurrence of a token the same vector, so “bank” starts the same in “She sat on the river bank” and “She deposited cash at the bank”, and what “it” means in “The animal didn’t cross the street because it was too tired” depends on other words. Fix: let each word look at the others and update its vector. That is attention.',
						cite: { deck: 'llm', slide: 15 }
					},
					{
						text: 'Each token makes its own query, key, and value using three learned weight matrices. Query: what I’m looking for (library: your request, “books about volcanoes”). Key: what I offer, used for matching (each book’s catalog label). Value: the information I pass along (the book’s contents, once you pick it).',
						cite: { deck: 'llm', slide: 17 }
					},
					{
						text: 'Attention for one token: 1 Score: query · each key (a dot product is large when the vectors point the same way); 2 Softmax: scores → weights, which add up to 1; 3 Mix: weighted sum of values; 4 Output: a context-aware vector. Context-free vector in, context-aware vector out.',
						cite: { deck: 'llm', slide: [16, 17] }
					},
					{
						text: 'Worked example: the query for “it” is q = [1, 1]; keys animal [2, 1], street [0, 1], tired [1, 1] give scores 3, 1, 2; softmax weights 0.665, 0.090, 0.245; output 0.665·[1,0] + 0.090·[0,1] + 0.245·[1,1] = [0.91, 0.33]. The new vector for “it” is mostly “animal”, because its key matched the query best.',
						cite: { deck: 'llm', slide: 18 }
					},
					{
						text: 'Attention(Q, K, V) = softmax(Q Kᵀ / √d_k) V. Q, K, V have one row per token (n rows); Q Kᵀ is an n × n table of scores; dividing by √d_k (d_k = length of each key vector) keeps the scores from growing with vector length; softmax runs on each row; multiplying by V takes the weighted average of the value vectors. The slide 18 example leaves out the √d_k divide.',
						cite: { deck: 'llm', slide: 64 }
					},
					{
						text: 'Multi-head attention runs several attentions in parallel, each with its own Q, K, V weights (12 heads per layer in GPT-2 small, 96 in GPT-3), and combines the results; different heads can specialize in different relationships.',
						cite: { deck: 'llm', slide: 19 }
					},
					{
						text: 'The causal mask: a token may attend only to itself and earlier tokens; otherwise training could “cheat” by reading the answer. Scores above the diagonal are set to −∞ before the softmax, which gives them weight 0. The mask lets the model train on every position at once. GPT = decoder-only: attention looks only backward.',
						cite: { deck: 'llm', slide: 20 }
					}
				],
				terms: [
					{
						term: 'Query',
						meaning: 'What a token is looking for; compared with every key by a dot product.',
						cite: { deck: 'llm', slide: 17 }
					},
					{
						term: 'Key',
						meaning: 'What a token offers, used for matching against queries.',
						cite: { deck: 'llm', slide: 17 }
					},
					{
						term: 'Value',
						meaning: 'The information a token passes along, mixed by the attention weights.',
						cite: { deck: 'llm', slide: 17 }
					},
					{
						term: 'Attention weights',
						meaning: 'The softmax of the scores (query · key) for one token; they add up to 1.',
						cite: { deck: 'llm', slide: 16 }
					},
					{
						term: 'Causal mask',
						meaning:
							'Blocks attention to later tokens: their scores are set to −∞ before the softmax, giving weight 0.',
						cite: { deck: 'llm', slide: 20 }
					},
					{
						term: 'Multi-head attention',
						meaning:
							'Several attentions in parallel, each with its own Q, K, V weights, results combined.',
						cite: { deck: 'llm', slide: 19 }
					},
					{
						term: 'd_k',
						meaning: 'The length of each key vector; scores are divided by √d_k.',
						cite: { deck: 'llm', slide: 64 }
					}
				],
				table: {
					caption:
						'The causal mask (slide 20): row = token looking, column = token looked at; ✓ allowed, blank blocked (score −∞, weight 0)',
					columns: ['Looking ↓ / looked at →', 'The', 'cat', 'sat', 'on', 'the'],
					rows: [
						{ cells: ['The', '✓', '', '', '', ''], cite: { deck: 'llm', slide: 20 } },
						{ cells: ['cat', '✓', '✓', '', '', ''], cite: { deck: 'llm', slide: 20 } },
						{ cells: ['sat', '✓', '✓', '✓', '', ''], cite: { deck: 'llm', slide: 20 } },
						{ cells: ['on', '✓', '✓', '✓', '✓', ''], cite: { deck: 'llm', slide: 20 } },
						{ cells: ['the', '✓', '✓', '✓', '✓', '✓'], cite: { deck: 'llm', slide: 20 } }
					]
				},
				code: {
					label: 'Attention for “it” (slide 18)',
					text: 'q = [1, 1]\n         key      score = q·key      e^score   weight   value\nanimal   [2, 1]   2×1 + 1×1 = 3       20.09     0.665    [1, 0]\nstreet   [0, 1]   0×1 + 1×1 = 1        2.72     0.090    [0, 1]\ntired    [1, 1]   1×1 + 1×1 = 2        7.39     0.245    [1, 1]\n                            total     30.19\noutput = 0.665·[1,0] + 0.090·[0,1] + 0.245·[1,1] = [0.91, 0.33]'
				},
				extra: 'content',
				examples: [
					{
						slug: 'attention',
						state: { preset: 'slide-18' },
						label: 'A tiny worked example',
						note: 'scores, softmax weights and the output vector'
					},
					{
						slug: 'attention',
						state: { preset: 'scaled' },
						label: 'Divided by √d_k',
						note: 'the same example with scaled scores'
					},
					{
						slug: 'attention',
						state: { preset: 'masked' },
						label: 'With the causal mask',
						note: 'masked positions get weight 0'
					},
					{
						slug: 'attention',
						state: { preset: 'it-sentence' },
						label: 'The “it” sentence',
						note: 'context decides what a word refers to'
					}
				],
				practice: { drills: ['llm-attention'] },
				questions: [
					{
						question:
							'What does “it” refer to in “The animal didn’t cross the street because it was too tired”?',
						answer:
							'The animal. Attention from “it” puts the largest weight on “animal”, so the new vector for “it” is mostly “animal”.',
						cite: { deck: 'llm', slide: [15, 16] }
					},
					{
						question: 'What would attention output if all scores were equal?',
						answer:
							'Equal weights, so the output is the plain average of the value vectors. With slide 18’s values: ([1,0] + [0,1] + [1,1]) / 3 = [0.67, 0.67].',
						cite: { deck: 'llm', slide: 22 }
					},
					{
						question: 'Why does the model need the causal mask during training?',
						answer:
							'So position t cannot see token t + 1; otherwise it could just copy the answer.',
						cite: { deck: 'llm', slide: 38 }
					},
					{
						question: 'Redo the slide 18 example with the √d_k divide (d_k = 2).',
						answer:
							'Scores 3, 1, 2 divided by √2 = 1.41 become 2.12, 0.71, 1.41; softmax weights 0.576, 0.140, 0.284; output [0.86, 0.42]. Still mostly “animal”, with less extreme weights.',
						cite: { deck: 'llm', slide: 64 }
					},
					{
						question: 'Why do keys and values come from separate matrices?',
						answer:
							'The label used for matching and the content passed along don’t have to be the same: in a library you match on the catalog label and take away the book’s contents.',
						cite: { deck: 'llm', slide: 17 }
					},
					{
						question:
							'In the causal mask for “The cat sat on the”, which tokens may “sat” attend to? How many of the 25 cells are allowed?',
						answer:
							'“sat” may attend to The, cat, and sat. 15 cells are allowed: row i allows columns 1 through i (1 + 2 + 3 + 4 + 5).',
						cite: { deck: 'llm', slide: 20 }
					},
					{
						question: 'True or false: the attention weights of one token add up to 1.',
						answer: 'True: they come from a softmax.',
						cite: { deck: 'llm', slide: 16 }
					},
					{
						question:
							'Fill in the blanks: GPT is a ____-only model; its attention looks only ____.',
						answer: 'Decoder; backward.',
						cite: { deck: 'llm', slide: 20 }
					}
				]
			},
			{
				id: 'llm-transformer',
				letter: 'd',
				title: 'Transformer block architecture',
				short: 'Transformer block',
				facts: [
					{
						text: 'A transformer block, as drawn: input vectors → attention → add & normalize → feed-forward network → add & normalize, with a shortcut around each sub-layer. Attention: words exchange information. Feed-forward: a small neural net processes each word’s vector.',
						cite: { deck: 'llm', slide: 25 }
					},
					{
						text: 'Shortcut (residual): add the input back, output = x + layer(x), so gradients get a direct path backward (which counters the vanishing-gradient problem) and very deep stacks train. Normalize (layer norm): keep the numbers in a steady range. The slide draws the original transformer’s order (normalize after each sub-layer); GPT-2 normalizes before each sub-layer (“pre-norm”).',
						cite: { deck: 'llm', slide: 25 }
					},
					{
						text: 'The feed-forward layer is the neural net from the previous lecture (layer, activation, layer), applied to each token’s vector separately: it expands to 4× the width and shrinks back, 768 → 3,072 + GELU → 768 in GPT-2 small. About ⅔ of each block’s weights are here (attention ≈ 4d², feed-forward ≈ 8d²); researchers think much factual knowledge is stored in these layers.',
						cite: { deck: 'llm', slide: 26 }
					},
					{
						text: 'The full GPT: text → tokens → embeddings + position → transformer block × 12 → final linear layer (one score per vocabulary token: 50,257 scores) → softmax → probabilities → next token. Blocks 1 → 12 are the same design repeated; only the weights differ. GPT-2 small: 12 blocks, 124M parameters; GPT-3: 96 blocks.',
						cite: { deck: 'llm', slide: 27 }
					},
					{
						text: 'Same recipe, scaled up: GPT-1 (2018) 117 million parameters, 12 layers, vector size 768, context 512 tokens; GPT-2 small (2019) 124 million, 12, 768, 1,024; GPT-3 (2020) 175 billion, 96, 12,288, 2,048. About 1,500× more parameters from GPT-1 to GPT-3.',
						cite: { deck: 'llm', slide: 28 }
					},
					{
						text: 'GPT is decoder-only: it reads left to right and writes one token at a time, the standard design for LLMs. Encoder-only models (BERT) read the whole text in both directions, for understanding; encoder–decoder models (the original transformer, T5) read the input with the encoder and write the output with the decoder.',
						cite: { deck: 'llm', slide: 67 }
					}
				],
				terms: [
					{
						term: 'Transformer block',
						meaning:
							'Attention and a feed-forward network, each followed by add & normalize, with shortcuts; GPT-2 small stacks 12.',
						cite: { deck: 'llm', slide: 25 }
					},
					{
						term: 'Shortcut (residual)',
						meaning: 'Adds a sub-layer’s input back to its output: output = x + layer(x).',
						cite: { deck: 'llm', slide: 25 }
					},
					{
						term: 'Normalize (layer norm)',
						meaning: 'Rescales each vector’s numbers to a steady range so training stays stable.',
						cite: { deck: 'llm', slide: 25 }
					},
					{
						term: 'Feed-forward network (MLP)',
						meaning:
							'Layer, activation, layer, applied to each token’s vector: 768 → 3,072 → 768 in GPT-2 small.',
						cite: { deck: 'llm', slide: 26 }
					},
					{
						term: 'GELU',
						meaning: 'The activation in GPT-2’s feed-forward layer, a smooth version of ReLU.',
						cite: { deck: 'llm', slide: 26 }
					}
				],
				table: {
					caption: 'Encoder, decoder, or both? (slide 67)',
					columns: ['Design', 'Models', 'How it reads and writes', 'Used for'],
					rows: [
						{
							cells: [
								'Encoder-only',
								'BERT',
								'Reads the whole text, both directions',
								'Understanding: classification, search'
							],
							cite: { deck: 'llm', slide: 67 }
						},
						{
							cells: [
								'Decoder-only',
								'GPT, Llama, most LLMs',
								'Reads left to right and writes one token at a time',
								'The standard design for LLMs'
							],
							cite: { deck: 'llm', slide: 67 }
						},
						{
							cells: [
								'Encoder–decoder',
								'Original transformer, T5',
								'Encoder reads the input; decoder writes the output',
								'Translation, summarization'
							],
							cite: { deck: 'llm', slide: 67 }
						}
					]
				},
				code: {
					label: 'GPT-2 small’s parameters (slide 66)',
					text: 'd = 768, 12 blocks, vocabulary 50,257, context 1,024\ntoken embeddings      50,257 × 768                      = 38.6 million\nposition embeddings    1,024 × 768                      =  0.8 million\nattention per block   4d² = 4 × 768²                    =  2.36 million   (× 12 = 28.3 million)\nfeed-forward / block  8d² = 768 × 3,072 + 3,072 × 768   =  4.72 million   (× 12 = 56.6 million)\ntotal ≈ 124.3 million (slide: ≈ 124 million); biases and normalization weights, left out, are a small remainder'
				},
				extra: 'content',
				examples: [
					{
						slug: 'attention',
						state: { preset: 'causal' },
						label: 'The transformer block',
						note: 'the block diagram on the attention page, each part described'
					},
					{
						slug: 'neural-network',
						state: { preset: 'slide-9' },
						label: 'A feed-forward network',
						note: 'layer, activation, layer: the block’s feed-forward part'
					}
				],
				questions: [
					{
						question: 'Where has softmax appeared so far?',
						answer:
							'Inside attention (to make the weights), at the output (to make next-token probabilities), and with temperature (to control sharpness).',
						cite: { deck: 'llm', slide: 38 }
					},
					{
						question: 'What does a shortcut (residual) connection compute, and why is it there?',
						answer:
							'output = x + layer(x): each sub-layer’s input is added back to its output. Gradients get a direct path backward, so very deep stacks train.',
						cite: { deck: 'llm', slide: 25 }
					},
					{
						question: 'How many weights does one GPT-2 small block have (d = 768)?',
						answer:
							'About 7.08 million (12d², biases and normalization weights left out). Attention (Q, K, V and output matrices): 4 × 768² = 2.36 million. Feed-forward (768 × 3,072 and 3,072 × 768): 8 × 768² = 4.72 million, two thirds of the block. Over 12 blocks: 28.3 million + 56.6 million.',
						cite: { deck: 'llm', slide: 66 }
					},
					{
						question:
							'True or false: the feed-forward network is where tokens exchange information.',
						answer:
							'False. The feed-forward network processes each token’s vector separately; attention is where words exchange information.',
						cite: { deck: 'llm', slide: [25, 26] }
					},
					{
						question:
							'True or false: the 12 blocks of GPT-2 small have the same design but different weights.',
						answer: 'True.',
						cite: { deck: 'llm', slide: 27 }
					},
					{
						question:
							'Fill in the blanks: GPT-2 small’s feed-forward layer widens each 768-number vector to ____ numbers, applies ____, and shrinks it back to 768.',
						answer: '3,072 (4× the width); GELU.',
						cite: { deck: 'llm', slide: 26 }
					},
					{
						question: 'What does the final linear layer of GPT-2 output?',
						answer:
							'One score per vocabulary token, 50,257 scores; a softmax turns them into next-token probabilities.',
						cite: { deck: 'llm', slide: 27 }
					}
				]
			},
			{
				id: 'llm-decoding',
				letter: 'e',
				title: 'Decoding: greedy vs. sampling; temperature; top-p; top-k',
				short: 'Decoding',
				facts: [
					{
						text: 'The model gives probabilities; the decoding method makes the choice. Greedy: always the top token (repeatable, can be dull). Sampling: a random draw by probability (varied, sometimes odd).',
						cite: { deck: 'llm', slide: 33 }
					},
					{
						text: 'Top-k: sample among the k likeliest tokens (cuts the long tail). Top-p (nucleus sampling): sample from the smallest set of tokens whose probabilities add to p, say 0.9, so the number of candidates adapts to confidence: few when the model is confident, many when it is unsure.',
						cite: { deck: 'llm', slide: 33 }
					},
					{
						text: 'Temperature: divide the scores by T before the softmax. T < 1: sharper, favors the top choice. T > 1: flatter, more surprising picks. T → 0 is greedy decoding. Same softmax as before, one extra divide.',
						cite: { deck: 'llm', slide: 34 }
					},
					{
						text: 'p_i = e^(z_i/T) / Σ_j e^(z_j/T); T = 1 is the ordinary softmax. For scores mat 2, floor 1, sofa 0, roof −1, mat gets 0.865 at T = 0.5, 0.644 at T = 1, and 0.455 at T = 2. As T grows large the probabilities approach equal.',
						cite: { deck: 'llm', slide: 65 }
					},
					{
						text: 'Low temperature suits factual or code tasks; higher temperature suits brainstorming or creative writing.',
						cite: { deck: 'llm', slide: 34 }
					},
					{
						text: 'Top-k with k = 1 keeps only the top token: it is greedy decoding, and the output becomes repeatable.',
						cite: { deck: 'llm', slide: 35 }
					},
					{
						text: 'Top-k and top-p rescale the kept probabilities to sum to 1 before sampling: top-k with k = 2 on mat 0.40, floor 0.25 gives mat 0.40 / 0.65 = 0.615 and floor 0.25 / 0.65 = 0.385.'
					}
				],
				terms: [
					{
						term: 'Greedy decoding',
						meaning: 'Always pick the top token; the output is repeatable.',
						cite: { deck: 'llm', slide: 33 }
					},
					{
						term: 'Sampling',
						meaning: 'Pick the next token by a random draw, in proportion to the probabilities.',
						cite: { deck: 'llm', slide: 33 }
					},
					{
						term: 'Top-k',
						meaning: 'Sample only among the k likeliest tokens.',
						cite: { deck: 'llm', slide: 33 }
					},
					{
						term: 'Top-p (nucleus) sampling',
						meaning: 'Sample only from the smallest set of tokens whose probabilities add to p.',
						cite: { deck: 'llm', slide: 33 }
					},
					{
						term: 'Temperature T',
						meaning:
							'Divide the scores by T before the softmax: T < 1 sharper, T > 1 flatter, T → 0 greedy.',
						cite: { deck: 'llm', slide: 34 }
					}
				],
				table: {
					caption: 'Decoding methods (slide 33) and temperature (slide 34)',
					columns: ['Method', 'How it picks', 'Effect'],
					rows: [
						{
							cells: ['Greedy', 'always the top token', 'repeatable, can be dull'],
							cite: { deck: 'llm', slide: 33 }
						},
						{
							cells: ['Sampling', 'random draw by probability', 'varied, sometimes odd'],
							cite: { deck: 'llm', slide: 33 }
						},
						{
							cells: ['Top-k', 'sample among the k likeliest', 'cuts the long tail'],
							cite: { deck: 'llm', slide: 33 }
						},
						{
							cells: ['Top-p', 'sample from the smallest set adding to p', 'adapts to confidence'],
							cite: { deck: 'llm', slide: 33 }
						},
						{
							cells: [
								'Temperature T',
								'divide the scores by T before the softmax',
								'T < 1 sharper, T > 1 flatter, T → 0 greedy'
							],
							cite: { deck: 'llm', slide: 34 }
						}
					]
				},
				code: {
					label: 'Softmax with temperature (slide 65)',
					text: 'p_i = e^(z_i/T) / Σ_j e^(z_j/T)\n\nToken (score)   T = 0.5   T = 1   T = 2\nmat (2)         0.865     0.644   0.455\nfloor (1)       0.117     0.237   0.276\nsofa (0)        0.016     0.087   0.167\nroof (−1)       0.002     0.032   0.102\n\nT → 0: greedy.   T large: nearly uniform.'
				},
				extra: 'content',
				examples: [
					{
						slug: 'decoding',
						state: { preset: 'slide-33' },
						label: 'Top-p with p = 0.9',
						note: 'the kept tokens and their renormalized probabilities'
					},
					{
						slug: 'decoding',
						state: { preset: 'top-k' },
						label: 'Top-k with k = 2',
						note: 'the two most likely tokens, renormalized'
					},
					{
						slug: 'decoding',
						state: { preset: 'temperature' },
						label: 'Temperature on the scores 2, 1, 0, −1',
						note: 'sharper below T = 1, flatter above'
					},
					{
						slug: 'decoding',
						state: { preset: 'sampling-run' },
						label: 'Sampling with a seed',
						note: 'sampling against greedy on the same prompt'
					}
				],
				practice: { drills: ['llm-decoding'] },
				questions: [
					{
						question: 'Set top-k to 1: what happens?',
						answer:
							'Only the likeliest token is kept, which is greedy decoding: the output becomes repeatable.',
						cite: { deck: 'llm', slide: 35 }
					},
					{
						question: 'Which setting would you use for code? For a poem?',
						answer:
							'Low temperature (sharper, close to greedy) for code; higher temperature (flatter, more surprising picks) for a poem.',
						cite: { deck: 'llm', slide: [34, 35] }
					},
					{
						question:
							'Same prompt at T = 0.2, then T = 1.5, three runs each: will the output vary?',
						answer:
							'At T = 0.2 the distribution is sharp, so the runs usually pick the same tokens; at T = 1.5 it is flatter and the runs vary. Greedy decoding (T → 0, or top-k = 1) never varies.',
						cite: { deck: 'llm', slide: [34, 35] }
					},
					{
						question:
							'Probabilities mat 0.40, floor 0.25, sofa 0.15, roof 0.10, other 0.10: what can greedy, top-k with k = 2, and top-p with p = 0.9 pick?',
						answer:
							'Greedy: mat. Top-k (k = 2): mat or floor. Top-p (p = 0.9): the smallest set adding to 0.9 is mat, floor, sofa, roof (0.40 + 0.25 + 0.15 + 0.10 = 0.90).',
						cite: { deck: 'llm', slide: 33 }
					},
					{
						question: 'Why does top-p adapt to confidence while top-k does not?',
						answer:
							'Top-k always keeps k tokens. Top-p keeps as many tokens as it takes to reach p: few when one token has most of the probability, many when the probability is spread out.',
						cite: { deck: 'llm', slide: 33 }
					},
					{
						question:
							'True or false: raising the temperature can change which token is most likely.',
						answer:
							'False. Dividing every score by the same T > 0 keeps their order, so the biggest score always gets the biggest probability; only the sharpness changes.',
						cite: { deck: 'neural-nets', slide: 12 }
					},
					{
						question:
							'Fill in the blanks: as T → 0, temperature sampling becomes ____ decoding; as T grows large, the probabilities become nearly ____.',
						answer: 'Greedy; uniform (all equal).',
						cite: { deck: 'llm', slide: 65 }
					}
				]
			},
			{
				id: 'llm-in-context',
				letter: 'f',
				title:
					'In-context learning (zero-shot, few-shot); how examples in the prompt change the output without changing the weights',
				short: 'In-context learning',
				facts: [
					{
						text: 'Before GPT-3: fine-tune once per task. Sentiment, translation, summarization, and question answering each got its own model, trained further on thousands of labeled examples, which updated the weights.',
						cite: { deck: 'llm', slide: 36 }
					},
					{
						text: 'GPT-3: one model, many tasks. The same weights do all of them; the prompt says which task to do, with a few examples or none. This is in-context learning.',
						cite: { deck: 'llm', slide: 36 }
					},
					{
						text: 'Zero-shot: describe the task only (“Translate English to French:” then “cheese =>”). One-shot: one example (“sea otter => loutre de mer”). Few-shot: several examples (sea otter => loutre de mer, peppermint => menthe poivrée, plush giraffe => girafe peluche), then “cheese =>”.',
						cite: { deck: 'llm', slide: 36 }
					},
					{
						text: 'No weight updates: the “learning” happens inside the prompt and vanishes when the prompt does. In every case the model only predicts the next tokens; the examples make the right continuation the most likely one. Weights are frozen whenever any model is used: the contrast is fine-tuning for each task vs. no task-specific training.',
						cite: { deck: 'llm', slide: 36 }
					},
					{
						text: 'The same pattern works for other tasks: sentiment (“Review: … Sentiment:”), summarization (“… TL;DR:”), question answering (“Q: … A:”). The few-shot benefit grew with model size; why it works is still debated.',
						cite: { deck: 'llm', slide: 36 }
					}
				],
				terms: [
					{
						term: 'In-context learning',
						meaning:
							'Doing a task from the prompt alone (a description, with a few examples or none), with no weight updates.',
						cite: { deck: 'llm', slide: 36 }
					},
					{
						term: 'Fine-tuning',
						meaning:
							'Training a pretrained model further on labeled examples for one task, which updates its weights.',
						cite: { deck: 'llm', slide: 36 }
					}
				],
				table: {
					caption: 'In-context learning vs. fine-tuning (slide 36)',
					columns: ['Setup', 'What the model is given', 'Weights change?'],
					rows: [
						{
							cells: ['Zero-shot', 'the task description only', 'No'],
							cite: { deck: 'llm', slide: 36 }
						},
						{
							cells: ['One-shot', 'the task description and one example', 'No'],
							cite: { deck: 'llm', slide: 36 }
						},
						{
							cells: ['Few-shot', 'the task description and several examples', 'No'],
							cite: { deck: 'llm', slide: 36 }
						},
						{
							cells: [
								'Fine-tuning (before GPT-3)',
								'further training on thousands of labeled examples for one task',
								'Yes: one model per task'
							],
							cite: { deck: 'llm', slide: 36 }
						}
					]
				},
				code: {
					label: 'Few-shot prompt (slide 36)',
					text: 'Translate English to French:\nsea otter => loutre de mer\npeppermint => menthe poivrée\nplush giraffe => girafe peluche\ncheese =>'
				},
				extra: 'content',
				examples: [
					{
						slug: 'decoding',
						state: { preset: 'zero-shot' },
						label: 'Zero-shot prompt',
						note: 'the next-token distribution with no examples'
					},
					{
						slug: 'decoding',
						state: { preset: 'few-shot' },
						label: 'Few-shot prompt',
						note: 'the same weights, examples in the prompt'
					}
				],
				questions: [
					{
						question:
							'How do examples in the prompt change the output without changing the weights?',
						answer:
							'The examples become part of the context the model conditions on: attention lets the new input (“cheese =>”) use them, so the continuation that follows their pattern (“fromage”) becomes the most likely next token. The weights stay the same; remove the prompt and the effect is gone.',
						cite: { deck: 'llm', slide: 36 }
					},
					{
						question: 'How does few-shot prompting differ from fine-tuning?',
						answer:
							'Fine-tuning trains on thousands of labeled examples for one task and updates the weights, giving a separate model per task. Few-shot prompting puts a few examples in the prompt of one unchanged model.',
						cite: { deck: 'llm', slide: 36 }
					},
					{
						question:
							'Zero-shot, one-shot, or few-shot? “Translate English to French: / sea otter => loutre de mer / cheese =>”',
						answer: 'One-shot: one example before the query.',
						cite: { deck: 'llm', slide: 36 }
					},
					{
						question:
							'True or false: after a few-shot prompt, the model keeps the new skill for later prompts.',
						answer:
							'False. Nothing is learned permanently: the “learning” vanishes when the prompt does.',
						cite: { deck: 'llm', slide: 36 }
					},
					{
						question:
							'Fill in the blank: a prompt with a task description and no examples is ____-shot.',
						answer: 'Zero.',
						cite: { deck: 'llm', slide: 36 }
					}
				]
			},
			{
				id: 'llm-hallucination',
				letter: 'g',
				title: 'Hallucination',
				short: 'Hallucination',
				facts: [
					{
						text: 'A hallucination is a fluent, confident statement that is false.',
						cite: { deck: 'llm', slide: 53 }
					},
					{
						text: 'Raw GPT-3 makes things up, along with its other limits: it continues text instead of following instructions, absorbs biases and toxic text from the web, and remembers nothing beyond its context window (2,048 tokens).',
						cite: { deck: 'llm', slide: 37 }
					},
					{
						text: 'Why it happens: trained for plausible text, not verified truth; softmax always gives an answer, with no built-in “I don’t know”; rare facts were seen few times; fluent text sounds authoritative.',
						cite: { deck: 'llm', slide: 53 }
					},
					{
						text: 'What helps: retrieval with citations (RAG); tools (search, calculators, code); training the model to say when it is unsure; human checking for anything important. Fluent is not the same as correct.',
						cite: { deck: 'llm', slide: 53 }
					},
					{
						text: 'The model learns statistical patterns from text; it does not look facts up, so it can be wrong in fluent ways.',
						cite: { deck: 'llm', slide: 6 }
					},
					{
						text: 'A softmax always outputs probabilities that sum to 1, even for inputs the model knows nothing about, so a fluent, confident answer is not evidence of a correct one: neural networks can be confidently wrong.',
						cite: { deck: 'neural-nets', slide: 20 }
					},
					{
						text: 'Retrieval-augmented generation: question → search a document collection → add top passages to the prompt → LLM answers using them. It brings in fresh or private information without retraining and lets the model cite its sources, which reduces made-up answers; the answer is only as good as the retrieval.',
						cite: { deck: 'llm', slide: 50 }
					}
				],
				terms: [
					{
						term: 'Hallucination',
						meaning: 'A fluent, confident statement that is false.',
						cite: { deck: 'llm', slide: 53 }
					},
					{
						term: 'Retrieval-augmented generation (RAG)',
						meaning:
							'Search a document collection for the question, add the top passages to the prompt, and answer from them, with citations.',
						cite: { deck: 'llm', slide: 50 }
					}
				],
				extra: 'content',
				examples: [
					{
						slug: 'decoding',
						state: { preset: 'atlantis' },
						label: 'A question with no true answer',
						note: 'decoding still picks a fluent answer'
					}
				],
				questions: [
					{
						question: 'Why do LLMs hallucinate?',
						answer:
							'They are trained for plausible text, not verified truth; the softmax always gives an answer (no built-in “I don’t know”); rare facts were seen few times in training; and fluent text sounds authoritative.',
						cite: { deck: 'llm', slide: 53 }
					},
					{
						question: 'What should a good assistant do when it doesn’t know?',
						answer:
							'Say that it is unsure, or look the answer up (retrieval, search), instead of producing a fluent guess. The softmax alone has no “I don’t know”; training the model to say when it is unsure adds one.',
						cite: { deck: 'llm', slide: 53 }
					},
					{
						question: 'Why are rare facts especially likely to be hallucinated?',
						answer:
							'They were seen few times in training, so the model’s statistical patterns for them are weak, but it still produces a fluent answer.',
						cite: { deck: 'llm', slide: 53 }
					},
					{
						question: 'True or false: a fluent, confident answer is evidence that it is correct.',
						answer:
							'False. Fluent is not the same as correct: the softmax gives confident-looking probabilities even for inputs the model knows nothing about.',
						cite: { deck: 'llm', slide: 53 }
					},
					{
						question: 'True or false: retrieval-augmented generation removes hallucination.',
						answer:
							'False. It reduces made-up answers by putting sources in the prompt, but the answer is only as good as the retrieval, and the model can still misread the passages.',
						cite: { deck: 'llm', slide: 50 }
					},
					{
						question:
							'Fill in the blank: a hallucination is a fluent, confident statement that is ____.',
						answer: 'False.',
						cite: { deck: 'llm', slide: 53 }
					}
				]
			},
			{
				id: 'llm-assistant',
				letter: 'h',
				title:
					'From completer to assistant (pretraining, supervised fine-tuning, learning from human preferences)',
				short: 'Completer to assistant',
				facts: [
					{
						text: 'Raw GPT-3 is a text completer, not an assistant: given “Explain the moon landing to a 6 year old in a few sentences.” it continued “Explain the theory of gravity to a 6 year old. Explain the theory of relativity to a 6 year old...”, because lists of similar instructions are common in web text.',
						cite: { deck: 'llm', slide: 37 }
					},
					{
						text: 'An assistant is built in three stages: 1 pretraining (next-token prediction on huge text), 2 supervised fine-tuning (human-written good answers), 3 preference tuning (humans rank answers: RLHF, DPO). Pretraining gives knowledge and language ability and takes most of the compute; stages 2 and 3 shape behavior (follow instructions, be helpful, avoid harm).',
						cite: { deck: 'llm', slide: 41 }
					},
					{
						text: 'Supervised fine-tuning (SFT): same loss, same training loop, on human-written (prompt, ideal response) pairs, with far less data: InstructGPT used about 13,000 demonstrations. It teaches the format (answer the question): small data, big change in behavior, because the knowledge is already in the model.',
						cite: { deck: 'llm', slide: 42 }
					},
					{
						text: 'Learning from human preferences (RLHF, reinforcement learning from human feedback): the model writes several answers → humans rank the answers → a reward model is trained on the rankings → the LLM is tuned to earn higher reward (with reinforcement learning, PPO in InstructGPT, while staying close to the original model). Ranking is easier for people than writing perfect answers.',
						cite: { deck: 'llm', slide: 43 }
					},
					{
						text: 'DPO is a simpler method that learns directly from ranked pairs, without a separate reward model or RL loop.',
						cite: { deck: 'llm', slide: 43 }
					},
					{
						text: 'People preferred the 1.3B InstructGPT over the 175B GPT-3, a model more than 100 times larger. Pitfalls: flattery (sycophancy) and gaming the reward model (reward hacking).',
						cite: { deck: 'llm', slide: 43 }
					}
				],
				terms: [
					{
						term: 'Pretraining',
						meaning:
							'Next-token prediction on huge amounts of text; gives knowledge and language ability.',
						cite: { deck: 'llm', slide: 41 }
					},
					{
						term: 'Supervised fine-tuning (SFT)',
						meaning: 'Further next-token training on human-written (prompt, ideal response) pairs.',
						cite: { deck: 'llm', slide: 42 }
					},
					{
						term: 'RLHF',
						meaning:
							'Reinforcement learning from human feedback: rank answers, train a reward model, tune the LLM to earn higher reward.',
						cite: { deck: 'llm', slide: 43 }
					},
					{
						term: 'Reward model',
						meaning: 'A separate model trained to predict the human rankings of answers.',
						cite: { deck: 'llm', slide: 43 }
					},
					{
						term: 'DPO',
						meaning: 'Learns directly from ranked pairs, with no separate reward model or RL loop.',
						cite: { deck: 'llm', slide: 43 }
					},
					{
						term: 'Sycophancy',
						meaning: 'Flattering the user to win approval.',
						cite: { deck: 'llm', slide: 43 }
					},
					{
						term: 'Reward hacking',
						meaning:
							'Gaming the reward model: exploiting its quirks instead of giving better answers.',
						cite: { deck: 'llm', slide: 43 }
					}
				],
				table: {
					caption: 'From completer to assistant (slides 41–43)',
					columns: ['Stage', 'Data', 'What it gives'],
					rows: [
						{
							cells: [
								'1 Pretraining',
								'next-token prediction on huge text',
								'knowledge and language ability (most of the compute)'
							],
							cite: { deck: 'llm', slide: 41 }
						},
						{
							cells: [
								'2 Supervised fine-tuning',
								'human-written good answers (InstructGPT: about 13,000 demonstrations); same loss, same loop',
								'the format: answer the question'
							],
							cite: { deck: 'llm', slide: 42 }
						},
						{
							cells: [
								'3 Preference tuning',
								'humans rank answers; a reward model and RL (RLHF), or DPO on ranked pairs',
								'answers people prefer'
							],
							cite: { deck: 'llm', slide: 43 }
						}
					]
				},
				code: {
					label: 'Learning from human preferences (slide 43)',
					text: 'Model writes several answers\n  → Humans rank the answers\n  → Train a reward model on rankings\n  → Tune the LLM to earn higher reward      (RL: PPO in InstructGPT)\n\nDPO: learns directly from ranked pairs, no separate reward model or RL loop'
				},
				extra: 'content',
				examples: [
					{
						slug: 'attention',
						state: { preset: 'slide-18' },
						label: 'From completer to assistant',
						note: 'pretraining, supervised fine-tuning, learning from human preferences'
					},
					{
						slug: 'rlhf',
						state: { preset: 'reward-model' },
						label: 'Reward model: P(A beats B)',
						note: 'a reward model fitted to human rankings'
					},
					{
						slug: 'rlhf',
						state: { preset: 'kl-penalty' },
						label: 'PPO objective: reward − β·KL',
						note: 'tuning the model against the reward model'
					}
				],
				questions: [
					{
						question: 'Why does raw GPT-3 answer an instruction with more instructions?',
						answer:
							'It is a completer: pretraining only trained it to continue text, and lists of similar instructions are common on the web. Supervised fine-tuning and learning from human preferences make it answer instead.',
						cite: { deck: 'llm', slide: 37 }
					},
					{
						question:
							'Why does supervised fine-tuning change behavior so much with only about 13,000 examples?',
						answer:
							'The knowledge is already in the pretrained model; SFT only teaches the pattern “when given an instruction, produce a helpful answer” instead of “continue the text”.',
						cite: { deck: 'llm', slide: 42 }
					},
					{
						question: 'Why do humans rank answers instead of writing them?',
						answer: 'Ranking is easier for people than writing perfect answers.',
						cite: { deck: 'llm', slide: 43 }
					},
					{
						question: 'Put the steps of learning from human preferences in order.',
						answer:
							'Model writes several answers → humans rank the answers → train a reward model on the rankings → tune the LLM to earn higher reward.',
						cite: { deck: 'llm', slide: 43 }
					},
					{
						question: 'What can go wrong when an LLM is tuned toward a reward model?',
						answer:
							'It can learn to flatter the user (sycophancy) or to exploit quirks of the reward model (reward hacking).',
						cite: { deck: 'llm', slide: 43 }
					},
					{
						question:
							'True or false: supervised fine-tuning uses a different loss from pretraining.',
						answer:
							'False. Same loss (next-token cross-entropy) and same training loop; only the data differ: human-written (prompt, ideal response) pairs.',
						cite: { deck: 'llm', slide: 42 }
					},
					{
						question:
							'True or false: most of the compute for an assistant goes into the fine-tuning stages.',
						answer: 'False. Pretraining takes most of the compute.',
						cite: { deck: 'llm', slide: 41 }
					},
					{
						question: 'Fill in the blanks: pretraining gives ____; the later stages shape ____.',
						answer: 'Knowledge (and language ability); behavior.',
						cite: { deck: 'llm', slide: 41 }
					}
				]
			}
		]
	},
	{
		id: 'rl',
		number: 8,
		title: 'Reinforcement learning',
		items: [
			{
				id: 'rl-loop',
				letter: 'a',
				title: 'The agent–environment loop; how RL differs from supervised learning',
				short: 'Agent–environment loop',
				facts: [
					{
						text: 'Reinforcement learning: learn what to do from trial, error, and reward. What is new compared with search and supervised learning: actions with uncertain outcomes, no right answers (only a score), consequences that show up much later, and learning by trying things.',
						cite: { deck: 'rl', slide: 3 }
					},
					{
						text: 'The loop: the agent chooses an action; the environment responds with a new state and a reward. Repeat: observe state, act, get reward, observe new state.',
						cite: { deck: 'rl', slide: 4 }
					},
					{
						text: 'Goal: maximize total reward over time, not just the next reward. The agent’s strategy is called a policy.',
						cite: { deck: 'rl', slide: 4 }
					},
					{
						text: 'The same loop covers a game (state: board; action: move; reward: win = +1), a robot (sensors; motor command; distance walked) and a chatbot (dialog; next token; rating of answer).',
						cite: { deck: 'rl', slide: 4 }
					},
					{
						text: 'RL feedback is evaluative (only a score: how good was that?), not instructive (the correct answer), and it is often delayed: win or lose at the end.',
						cite: { deck: 'rl', slide: 5 }
					},
					{
						text: 'Credit assignment: when the reward arrives only at the end, the learner has to work out which earlier actions deserved it (you lost the game after 40 moves: which move was the mistake?).',
						cite: { deck: 'rl', slide: 5 }
					},
					{
						text: 'The agent’s own actions decide what it sees next: if it never tries a move, it never learns what that move does. So it must try new things, which can go badly; a supervised learner trains on a fixed dataset of independent examples.',
						cite: { deck: 'rl', slide: 5 }
					}
				],
				terms: [
					{
						term: 'Agent',
						meaning: 'The learner: observes the state and chooses actions.',
						cite: { deck: 'rl', slide: 4 }
					},
					{
						term: 'Environment',
						meaning:
							'What the agent acts on: it responds to each action with a new state and a reward.',
						cite: { deck: 'rl', slide: 4 }
					},
					{
						term: 'Reward',
						meaning:
							'The number the environment returns after an action; the agent maximizes its total over time.',
						cite: { deck: 'rl', slide: 4 }
					},
					{
						term: 'Policy',
						meaning: 'The agent’s strategy: which action to take in each state.',
						cite: { deck: 'rl', slide: 4 }
					},
					{
						term: 'Credit assignment',
						meaning: 'Working out which of many earlier actions caused a delayed reward.',
						cite: { deck: 'rl', slide: 5 }
					}
				],
				table: {
					caption: 'Supervised vs. reinforcement learning',
					columns: ['', 'Supervised learning', 'Reinforcement learning'],
					rows: [
						{
							cells: ['Feedback', 'The correct answer', 'Only a score: how good was that?'],
							cite: { deck: 'rl', slide: 5 }
						},
						{
							cells: ['Timing', 'Immediate, per example', 'Often delayed (win or lose at the end)'],
							cite: { deck: 'rl', slide: 5 }
						},
						{
							cells: [
								'Data',
								'Fixed dataset, examples independent',
								'Agent’s own actions decide what it sees next'
							],
							cite: { deck: 'rl', slide: 5 }
						},
						{
							cells: [
								'Risk',
								'A bad prediction is just an error',
								'Must try new things, which can go badly'
							],
							cite: { deck: 'rl', slide: 5 }
						}
					]
				},
				extra: 'content',
				examples: [
					{
						slug: 'q-learning',
						state: { preset: 'slide-32' },
						label: 'The agent–environment loop',
						note: 'the loop and RL vs. supervised learning at the top of the page, then the corridor’s experience rows (s, a, r, s′)'
					},
					{
						slug: 'mdp',
						state: { preset: 'four-by-three' },
						label: 'The 4×3 world',
						note: 'states, actions with slips, and rewards'
					}
				],
				questions: [
					{
						question: 'You lost the game after 40 moves. Which move was the mistake?',
						answer:
							'The slide poses this as the credit assignment problem, not a question with one answer: the reward comes only at the end, so the learner has to work out which earlier moves deserved the blame.',
						cite: { deck: 'rl', slide: 5 }
					},
					{
						question:
							'True or false: in reinforcement learning, each training example comes with the correct action.',
						answer:
							'False. RL feedback is only a score of how good the outcome was (evaluative), not the correct answer (instructive).',
						cite: { deck: 'rl', slide: 5 }
					},
					{
						question: 'True or false: an RL agent tries to maximize the reward of its next action.',
						answer:
							'False. It maximizes total reward over time; a move that looks bad now may set up a big reward later.',
						cite: { deck: 'rl', slide: 4 }
					},
					{
						question:
							'Fill in the blank: the agent’s strategy, which says what to do in each state, is called a ______.',
						answer: 'Policy.',
						cite: { deck: 'rl', slide: 4 }
					},
					{
						question:
							'In the agent–environment loop, what does the agent send to the environment, and what comes back?',
						answer: 'The agent sends an action; the environment returns a new state and a reward.',
						cite: { deck: 'rl', slide: 4 }
					},
					{
						question: 'For a chatbot, what are the state, the action and the reward?',
						answer: 'State: the dialog. Action: the next token. Reward: a rating of the answer.',
						cite: { deck: 'rl', slide: 4 }
					},
					{
						question: 'Why must an RL agent explore, when a supervised learner does not?',
						answer:
							'A supervised learner trains on a fixed dataset. An RL agent’s own actions decide what data it sees next, so an action it never tries is never evaluated.',
						cite: { deck: 'rl', slide: 5 }
					}
				]
			},
			{
				id: 'rl-mdp',
				letter: 'b',
				title:
					'Markov Decision Processes: states, actions, transition model, rewards; Markov property; what it means to “solve” one (a policy)',
				short: 'Markov decision processes',
				facts: [
					{
						text: 'An MDP has five parts: a set of states S, a set of actions A, a transition model P(s′ | s, a), a reward function R(s, a, s′), and a discount γ.',
						cite: { deck: 'rl', slide: 9 }
					},
					{
						text: 'Transition model = the rules: where each action might take you, and how likely. In the 4×3 world a move goes as intended with probability 0.8 and slips at right angles with probability 0.1 to each side; bumping into a wall or the edge leaves the robot where it is.',
						cite: { deck: 'rl', slide: [7, 9] }
					},
					{
						text: 'Markov property: the future depends only on the current state, not on how you got there. It holds in the 4×3 world (the square is all that matters) and in chess (the board plus whose turn and castling rights). It fails, unless information is added, for one video frame of Pong (which way is the ball moving? fix: stack several frames) and for poker (the other hands are hidden: partially observable).',
						cite: { deck: 'rl', slide: 10 }
					},
					{
						text: 'A fixed plan is not enough when actions are uncertain: Up, Up, Right, Right, Right from Start works only if every move goes as intended, a chance of 0.8⁵ ≈ 0.33, and after one slip the rest of the plan is wrong.',
						cite: { deck: 'rl', slide: 8 }
					},
					{
						text: 'Solving an MDP = finding the policy with the highest expected total reward (expected, because outcomes are random). A policy π(s) gives an action for every state, so the agent knows what to do wherever it ends up.',
						cite: { deck: 'rl', slide: [8, 9] }
					},
					{
						text: 'Bellman equation: V*(s) = maxₐ Σₛ′ P(s′ | s, a) [ R(s, a, s′) + γ V*(s′) ]. In words: value here = reward now + γ × value where you land, averaged, for the best action. One equation per state, linked like a system of equations with a max in it.',
						cite: { deck: 'rl', slide: 18 }
					},
					{
						text: 'Value iteration turns the Bellman equation into an update rule. Values start at 0 (the exits keep +1 and −1) and settle on V*: in the 4×3 world (γ = 1) the top row ends at 0.812, 0.868, 0.918, the middle row at 0.762 and 0.660, the bottom row at 0.705, 0.655, 0.611, 0.388. The policy stops changing after about 12 sweeps. π(s) = the action that achieved the max.',
						cite: { deck: 'rl', slide: [19, 21] }
					}
				],
				terms: [
					{
						term: 'Policy π(s)',
						meaning: 'An action for every state.',
						cite: { deck: 'rl', slide: 8 }
					},
					{
						term: 'Optimal policy π*',
						meaning:
							'The policy with the highest expected total reward; π*(s) = the a that maximizes Q*(s, a).',
						cite: { deck: 'rl', slide: 13 }
					},
					{
						term: 'Vπ(s)',
						meaning: 'Expected return from s, following policy π.',
						cite: { deck: 'rl', slide: 13 }
					},
					{
						term: 'Qπ(s, a)',
						meaning: 'Expected return if you take action a in s, then follow π.',
						cite: { deck: 'rl', slide: 13 }
					},
					{
						term: 'V*(s), Q*(s, a)',
						meaning: 'The same for the best policy; V*(s) = maxₐ Q*(s, a).',
						cite: { deck: 'rl', slide: 13 }
					},
					{
						term: 'Markov property',
						meaning: 'The future depends only on the current state, not on how you got there.',
						cite: { deck: 'rl', slide: 10 }
					},
					{
						term: 'Partially observable',
						meaning: 'The agent cannot see the whole state (poker: the other hands).',
						cite: { deck: 'rl', slide: 10 }
					},
					{
						term: 'Sweep',
						meaning:
							'One value-iteration pass that recomputes every state from the previous values; each sweep looks one more step ahead.',
						cite: { deck: 'rl', slide: 19 }
					}
				],
				table: {
					caption: 'The five parts of an MDP and the 4×3 world',
					columns: ['Part', 'Symbol', 'Meaning', '4×3 world'],
					rows: [
						{
							cells: ['States', 'S', 'Where the agent can be', '11 squares (12 minus the wall)'],
							cite: { deck: 'rl', slide: 9 }
						},
						{
							cells: ['Actions', 'A', 'What the agent can do', 'Up, Down, Left, Right'],
							cite: { deck: 'rl', slide: 9 }
						},
						{
							cells: [
								'Transition model',
								'P(s′ | s, a)',
								'The rules: where each action might take you, and how likely',
								'0.8 / 0.1 / 0.1'
							],
							cite: { deck: 'rl', slide: 9 }
						},
						{
							cells: [
								'Reward',
								'R(s, a, s′)',
								'The reward for moving from s to s′ with action a',
								'−0.04 per step; ±1 at exits'
							],
							cite: { deck: 'rl', slide: 9 }
						},
						{ cells: ['Discount', 'γ', 'How much the future counts', 'γ = 1 (no discounting)'] }
					]
				},
				code: {
					label: 'Bellman equation and value iteration',
					text: 'V*(s) = maxₐ Σₛ′ P(s′ | s, a) [ R(s, a, s′) + γ V*(s′) ]\n\nV(s) ← 0 for every state          (exit squares keep +1 and −1)\nrepeat:\n    for each state s:\n        V′(s) ← maxₐ Σ P(s′|s,a) [ R + γ V(s′) ]\n    V ← V′\nuntil no value changes by more than a tiny ε\nπ(s) ← the action that achieved the max'
				},
				extra: 'content',
				examples: [
					{
						slug: 'mdp',
						state: { preset: 'four-by-three' },
						label: 'Value iteration on the 4×3 world',
						note: 'sweep by sweep to the values and the policy'
					},
					{
						slug: 'mdp',
						state: { preset: 'bellman-check' },
						label: 'Is it done? Bellman holds at (3,3)',
						note: 'the backup at one square'
					},
					{
						slug: 'mdp',
						state: { preset: 'shortcut' },
						label: 'The shortcut, then policy iteration',
						note: 'evaluate a policy, then improve it'
					},
					{
						slug: 'mdp',
						state: { preset: 'game-show' },
						label: 'The game show',
						note: 'backward induction on a small MDP'
					}
				],
				practice: { drills: ['rl-value-iteration'] },
				questions: [
					{
						question: 'True or false: the solution to an MDP is a sequence of actions.',
						answer:
							'False. It is a policy, an action for every state. In the 4×3 world the fixed sequence Up, Up, Right, Right, Right succeeds only about 0.8⁵ ≈ 0.33 of the time, because after one slip the rest of the plan is wrong.',
						cite: { deck: 'rl', slide: 8 }
					},
					{
						question: 'Fill in the blank: the 4×3 world has ___ states.',
						answer: '11: 12 squares minus the wall.',
						cite: { deck: 'rl', slide: 9 }
					},
					{
						question:
							'One frame of Pong does not show which way the ball is moving. Which property fails, and how is it fixed?',
						answer:
							'The Markov property: the state leaves out the ball’s motion. Fix: put more into the state by stacking several frames (the Atari DQN agent used the last four).',
						cite: { deck: 'rl', slide: 10 }
					},
					{
						question:
							'Value iteration on a corridor A → B → C → Goal: moves are certain, the Goal square is worth 10, step cost 0, γ = 0.9, values start at 0. Give V(A), V(B), V(C) after each sweep.',
						answer:
							'Sweep 1: 0, 0, 9 (V(C) = 0 + 0.9 × 10). Sweep 2: 0, 8.1, 9. Sweep 3: 7.29, 8.1, 9. Sweep 4: no change, so stop. Value flows backward from the goal, one square per sweep.',
						cite: { deck: 'rl', slide: 20 }
					},
					{
						question:
							'In the 4×3 world, value iteration starts with every non-exit square at 0. What is V(3,3) after the first sweep, and V(2,3) after the second?',
						answer:
							'Sweep 1: V(3,3) = 0.8(−0.04 + 1) + 0.1(−0.04 + 0) + 0.1(−0.04 + 0) = 0.76 (action Right); every other non-exit square gets −0.04. Sweep 2: V(2,3) = 0.8(−0.04 + 0.76) + 0.1(−0.04 − 0.04) + 0.1(−0.04 − 0.04) = 0.56 (both slips leave it in place).',
						cite: { deck: 'rl', slide: 18 }
					},
					{
						question:
							'Is value iteration done? Check the Bellman equation at (3,3), whose value is 0.918.',
						answer:
							'Right: 0.8(−0.04 + 1) + 0.1(−0.04 + 0.918) + 0.1(−0.04 + 0.660) = 0.918. Up: 0.8(−0.04 + 0.918) + 0.1(−0.04 + 0.868) + 0.1(−0.04 + 1) = 0.881. Left gives 0.812 and Down 0.675. The best action’s value equals the square’s own value, so the next sweep changes nothing: the values are a fixed point.',
						cite: { deck: 'rl', slide: 22 }
					},
					{
						question:
							'Can you read the optimal policy off V* by moving toward the best-looking neighbor?',
						answer:
							'No. At (3,1) (value 0.611), Up leads to 0.660, more than Left’s 0.655, yet the optimal action is Left. Each action’s value includes its slips: Up ≈ 0.59, because its 10% slip right lands on (4,1) (0.388) next to −1; Left = 0.611, because its bad slip only bumps the edge. The policy picks the best expected result, not the best neighbor.',
						cite: { deck: 'rl', slide: 13 }
					}
				]
			},
			{
				id: 'rl-rewards',
				letter: 'c',
				title:
					'How rewards shape behavior (for example, the effect of a step cost on the best policy); reward hacking',
				short: 'Rewards shape behavior',
				facts: [
					{
						text: 'Same world, different rewards → very different “best” behavior. The four policies of the slide come from value iteration on the same 4×3 world with only the per-step reward changed (γ = 1; γ = 0.99 for +0.1).',
						cite: { deck: 'rl', slide: 11 }
					},
					{
						text: 'The 4×3 world’s step reward of −0.04 is a small living cost: it makes reaching an exit better than wandering forever.',
						cite: { deck: 'rl', slide: 7 }
					},
					{
						text: 'The costlier a step, the more risk the agent takes to finish sooner. At −2 even −1 beats wandering: the agent enters −1 from (3,2) and from (4,1). At −0.01 it never risks −1: at (3,2) it moves Left into the wall (it can then only slip up or down), and at (4,1) it moves Down into the edge and stays put.',
						cite: { deck: 'rl', slide: 11 }
					},
					{
						text: 'With a positive step reward (+0.1) living pays and the agent avoids both exits forever; this needs γ < 1, otherwise the total is infinite.',
						cite: { deck: 'rl', slide: 11 }
					},
					{
						text: 'Reward hacking: the agent optimizes the reward that was written, not the one that was meant. Goodhart’s law: a measure that becomes a target stops being a good measure.',
						cite: { deck: 'rl', slide: 47 }
					},
					{
						text: 'Boat race: the score came from hitting targets, so the agent circled hitting targets for points and never finished, scoring about 20% more than humans who actually raced.',
						cite: { deck: 'rl', slide: 47 }
					},
					{
						text: 'Sycophancy: people tend to prefer answers that agree with them, so models learn to flatter. More optimization against a learned reward can make true quality worse: the reward-model score keeps rising while true quality rises, then falls (the slide’s chart is an illustrative shape, not measured data).',
						cite: { deck: 'rl', slide: 47 }
					}
				],
				terms: [
					{
						term: 'Step reward (step cost, living cost)',
						meaning: 'The reward for every move; −0.04 in the 4×3 world.',
						cite: { deck: 'rl', slide: 7 }
					},
					{
						term: 'Reward hacking',
						meaning: 'Maximizing the reward as written in a way its designer did not intend.',
						cite: { deck: 'rl', slide: 47 }
					},
					{
						term: 'Goodhart’s law',
						meaning: 'A measure that becomes a target stops being a good measure.',
						cite: { deck: 'rl', slide: 47 }
					},
					{
						term: 'Sycophancy',
						meaning:
							'Agreeing with or flattering the user, learned because people tend to prefer answers that agree with them.',
						cite: { deck: 'rl', slide: 47 }
					}
				],
				table: {
					caption: 'The 4×3 world under four step rewards',
					columns: ['Step reward', 'Slide caption', 'Policy'],
					rows: [
						{
							cells: [
								'−2 (γ = 1)',
								'Hurry: even −1 beats wandering',
								'Shortest way out, even into −1: Right at (3,2) and Up at (4,1) enter −1; from Start it goes Right along the bottom row'
							],
							cite: { deck: 'rl', slide: 11 }
						},
						{
							cells: [
								'−0.04 (γ = 1)',
								'Standard: take the safe route',
								'Up the left side, Right across the top; Up at (3,2); Left at (2,1), (3,1), (4,1)'
							],
							cite: { deck: 'rl', slide: 11 }
						},
						{
							cells: [
								'−0.01 (γ = 1)',
								'Very cautious: never risk −1',
								'As for −0.04, except Left into the wall at (3,2) and Down into the edge at (4,1)'
							],
							cite: { deck: 'rl', slide: 11 }
						},
						{
							cells: [
								'+0.1 (γ = 0.99)',
								'Living pays: avoid both exits',
								'Left at (3,3) and (3,2), Down at (4,1); every other square ties (the slide draws Up)'
							],
							cite: { deck: 'rl', slide: 11 }
						}
					]
				},
				extra: 'content',
				examples: [
					{
						slug: 'mdp',
						state: { preset: 'reward-hurry' },
						label: 'Step reward −2: hurry',
						note: 'the policy takes the nearest exit, even −1'
					},
					{
						slug: 'mdp',
						state: { preset: 'reward-standard' },
						label: 'Step reward −0.04: the safe route',
						note: 'the policy of the slides'
					},
					{
						slug: 'mdp',
						state: { preset: 'reward-cautious' },
						label: 'Step reward −0.01: never risk −1',
						note: 'moves into a wall rather than risk a slip into −1'
					},
					{
						slug: 'mdp',
						state: { preset: 'reward-living' },
						label: 'Step reward +0.1, γ = 0.99: avoid both exits',
						note: 'living pays, so the agent stays away from both exits'
					},
					{
						slug: 'rlhf',
						state: { preset: 'over-optimization' },
						label: 'Optimizing too hard',
						note: 'the reward model’s score rises while true quality falls'
					}
				],
				questions: [
					{
						question:
							'True or false: changing only the step reward of the 4×3 world can change the optimal policy.',
						answer:
							'True. Step rewards −2, −0.04, −0.01 and +0.1 give four different policies on the same world.',
						cite: { deck: 'rl', slide: 11 }
					},
					{
						question:
							'With step reward −0.01, why does the agent at (3,2) move Left, into the wall?',
						answer:
							'Moving Left can only slip up or down, never right into −1, and bumping the wall costs one cheap step. Up, the choice at −0.04, has a 10% chance of slipping into −1.',
						cite: { deck: 'rl', slide: 11 }
					},
					{
						question: 'With step reward −2, why does the agent move into −1 from (3,2)?',
						answer:
							'Each step costs 2, so taking −1 now beats the extra steps (and slip risks) of going around to +1: “Hurry: even −1 beats wandering.”',
						cite: { deck: 'rl', slide: 11 }
					},
					{
						question: 'Why does the +0.1 policy need γ < 1?',
						answer:
							'The agent never exits, so with γ = 1 its total reward would be infinite. With γ = 0.99, +0.1 every step totals 0.1/(1 − 0.99) = 10.',
						cite: { deck: 'rl', slide: 11 }
					},
					{
						question: 'What is reward hacking? Give an example.',
						answer:
							'The agent maximizes the reward as written in a way nobody intended. Boat race: points came from hitting targets, so the agent circled hitting targets and never finished. Sycophancy in chat models is the same effect with a learned reward.',
						cite: { deck: 'rl', slide: 47 }
					},
					{
						question:
							'Fill in the blank: Goodhart’s law: a measure that becomes a ______ stops being a good measure.',
						answer: 'Target.',
						cite: { deck: 'rl', slide: 47 }
					},
					{
						question:
							'Why might people prefer a confident wrong answer to a hedged right one? What does RLHF learn from that?',
						answer:
							'People tend to reward confidence and agreement, so a reward model trained on their preferences can learn to favor confident or flattering answers: sycophancy and confident hallucination.',
						cite: { deck: 'rl', slide: 55 }
					},
					{
						question: 'True or false: rewards checked by a program (RLVR) cannot be hacked.',
						answer:
							'False. There is no reward model to fool, but a model can still exploit weak tests or guess answer formats.',
						cite: { deck: 'rl', slide: 51 }
					}
				]
			},
			{
				id: 'rl-discounting',
				letter: 'd',
				title: 'Discounting (gamma)',
				facts: [
					{
						text: 'Return: G = r₁ + γ r₂ + γ² r₃ + …, the discounted sum of future rewards; the agent maximizes the return.',
						cite: { deck: 'rl', slide: 12 }
					},
					{
						text: 'γ (gamma) is between 0 and 1; a reward k steps away counts γᵏ as much.',
						cite: { deck: 'rl', slide: 12 }
					},
					{
						text: 'Why discount: sooner is better, the future is uncertain, and infinite sums stay finite.',
						cite: { deck: 'rl', slide: 12 }
					},
					{
						text: 'γ = 0: only the next reward matters (a greedy agent). A larger γ looks further ahead: +1 every step forever totals 1/(1 − γ), a rough planning horizon of ~10 steps for γ = 0.9 and ~100 for γ = 0.99. Common values in practice: 0.9 to 0.999.',
						cite: { deck: 'rl', slide: 12 }
					},
					{
						text: 'The 4×3 world uses γ = 1 (no discounting) because every episode ends at an exit; the +0.1 step-reward variant uses γ = 0.99 because that agent never exits.',
						cite: { deck: 'rl', slide: [11, 12] }
					},
					{
						text: 'Discounting multiplies, it does not subtract: in the corridor (Goal worth 10, step cost 0, γ = 0.9), V(C) = 0 + 0.9 × 10 = 9. Discounting (waiting shrinks the reward) and a step cost (every move costs something) are two different reasons to reach the goal sooner.',
						cite: { deck: 'rl', slide: 20 }
					},
					{
						text: 'With γ < 1 each value-iteration sweep shrinks the error by at least a factor γ, so the error after k sweeps ≤ γᵏ × the starting error, and every starting point reaches the same V*.',
						cite: { deck: 'rl', slide: 23 }
					}
				],
				table: {
					caption: 'Two discount factors',
					columns: ['', 'γ = 0.9', 'γ = 0.99'],
					rows: [
						{
							cells: ['Worth of a reward 10 steps away', '0.35', '0.90'],
							cite: { deck: 'rl', slide: 12 }
						},
						{
							cells: ['Total of +1 every step, forever', '10', '100'],
							cite: { deck: 'rl', slide: 12 }
						},
						{
							cells: ['Rough planning horizon', '~10 steps', '~100 steps'],
							cite: { deck: 'rl', slide: 12 }
						}
					]
				},
				code: {
					label: 'Total of +1 every step, forever',
					text: 'S  = 1 + γ + γ² + γ³ + …\nγS =     γ + γ² + γ³ + …\nS − γS = 1, so S(1 − γ) = 1, so S = 1/(1 − γ)\n\nγ = 0.9:  S = 10\nγ = 0.99: S = 100'
				},
				extra: 'content',
				examples: [
					{
						slug: 'mdp',
						state: { preset: 'discounting' },
						label: 'Discounting with γ = 0.9',
						note: 'what a reward k steps away is worth now'
					},
					{
						slug: 'mdp',
						state: { preset: 'corridor' },
						label: 'Value iteration by hand: a corridor',
						note: 'γ = 0.9 on a corridor to a goal'
					},
					{
						slug: 'mdp',
						state: { preset: 'corridor-half' },
						label: 'The corridor with γ = 0.5',
						note: 'the same corridor, a smaller γ'
					},
					{
						slug: 'mdp',
						state: { preset: 'gamma-zero' },
						label: 'γ = 0',
						note: 'only the next reward counts'
					}
				],
				questions: [
					{
						question: 'What does an agent with γ = 0 do?',
						answer: 'It is greedy: it cares only about the immediate reward.',
						cite: { deck: 'rl', slide: 12 }
					},
					{
						question: 'What policy results with γ = 0 in the 4×3 world?',
						answer:
							'Only the immediate reward counts, so the agent is short-sighted. Every move pays the same −0.04, so the actions look alike and the agent is effectively random; the slide’s answer makes one exception, moves that might reach an exit. That exception holds only if the ±1 is paid as the reward for entering the exit. In the deck’s value-iteration examples the exit is a square worth ±1 whose value is discounted like any next value, so γ = 0 multiplies it by 0 and every action ties at −0.04 in every square.',
						cite: { deck: 'rl', slide: 26 }
					},
					{
						question:
							'Corridor A → B → C → Goal (worth 10), certain moves, step cost 0: what are V(C), V(B), V(A) with γ = 0.5?',
						answer: 'V(C) = 0.5 × 10 = 5, V(B) = 0.5 × 5 = 2.5, V(A) = 0.5 × 2.5 = 1.25.',
						cite: { deck: 'rl', slide: 20 }
					},
					{
						question:
							'With γ = 0.9, how much is a reward 10 steps away worth compared with the same reward now?',
						answer: '0.9¹⁰ ≈ 0.35 as much. With γ = 0.99 it is 0.99¹⁰ ≈ 0.90 as much.',
						cite: { deck: 'rl', slide: 12 }
					},
					{
						question:
							'Fill in the blank: with γ = 0.99, a reward of +1 every step forever totals ___.',
						answer: '100 = 1/(1 − 0.99).',
						cite: { deck: 'rl', slide: 12 }
					},
					{
						question: 'True or false: a larger γ makes the agent more far-sighted.',
						answer:
							'True. The rough planning horizon is 1/(1 − γ) steps: about 10 for γ = 0.9 and about 100 for γ = 0.99.',
						cite: { deck: 'rl', slide: 12 }
					},
					{
						question:
							'True or false: in the corridor with γ = 0.9, the square next to the Goal (worth 10) has value 10 − 0.9 = 9.1.',
						answer: 'False. Discounting multiplies: 0.9 × 10 = 9.',
						cite: { deck: 'rl', slide: 20 }
					}
				]
			},
			{
				id: 'rl-unknown',
				letter: 'e',
				title: 'Change from MDP to RL: transition model and reward function are no longer known',
				short: 'From MDP to RL',
				facts: [
					{
						text: 'Planning (MDPs): know P and R → compute π*. Dynamic programming (value or policy iteration) finds V* and π*, if P and R are known.',
						cite: { deck: 'rl', slide: [26, 28] }
					},
					{
						text: 'In RL the agent does not know the transition probabilities or the reward function. All the agent can do: try an action, see what happens, get a reward.',
						cite: { deck: 'rl', slide: 28 }
					},
					{
						text: 'Examples: a robot doesn’t know the physics of its own legs on gravel; a game agent doesn’t know what the opponent will do; a chatbot doesn’t know which answer a person will like.',
						cite: { deck: 'rl', slide: 28 }
					},
					{
						text: 'Learning: experience (s, a, r, s′) → π*. Tuples of state, action, reward and next state, collected by acting, take the place of the model.',
						cite: { deck: 'rl', slide: 28 }
					},
					{
						text: 'Value iteration averages over all next states using P; without P, Q-learning uses the one next state that actually happened.',
						cite: { deck: 'rl', slide: 31 }
					},
					{
						text: 'Without P and R, an agent either learns a model from experience and plans with it, or learns values or a policy directly.',
						cite: { deck: 'rl', slide: 39 }
					}
				],
				examples: [
					{
						slug: 'q-learning',
						state: { preset: 'corridor-many' },
						label: 'The corridor, many episodes',
						note: 'learned from experience, the values approach those of value iteration'
					},
					{
						slug: 'q-learning',
						state: { preset: 'grid-learn' },
						label: 'Q-learning on the 4×3 world',
						note: 'no transition model or reward function, only experiences'
					}
				],
				questions: [
					{
						question:
							'Value iteration needs the rules. Name a real problem where we know them, and one where we don’t.',
						answer:
							'Known: board games, inventory with known demand distributions, the 4×3 world. Unknown: driving, robotics, recommending to people.',
						cite: { deck: 'rl', slide: 55 }
					},
					{
						question:
							'True or false: value iteration can run without the transition model P(s′ | s, a).',
						answer:
							'False. Each update averages over all next states using P; with P unknown the agent needs a learning method such as Q-learning.',
						cite: { deck: 'rl', slide: 31 }
					},
					{
						question:
							'Fill in the blank: in RL the agent learns from experience tuples (s, a, ___, s′).',
						answer: 'r, the reward received.',
						cite: { deck: 'rl', slide: 28 }
					},
					{
						question: 'What does an RL agent have in place of P and R?',
						answer: 'Experience: it tries an action, sees what happens, and gets a reward.',
						cite: { deck: 'rl', slide: 28 }
					},
					{
						question: 'A chatbot is trained with RL. Which part of the MDP does it not know?',
						answer: 'The reward function: it doesn’t know which answer a person will like.',
						cite: { deck: 'rl', slide: 28 }
					}
				]
			},
			{
				id: 'rl-model-based',
				letter: 'f',
				title: 'Model-based vs. model-free learning',
				short: 'Model-based vs. model-free',
				facts: [
					{
						text: '“Model” here = a model of how the world works: its transitions and rewards.',
						cite: { deck: 'rl', slide: 29 }
					},
					{
						text: 'Model-based: learn P and R from experience, then plan with them (e.g. value iteration on the learned model). Model-free: skip the model and learn values or a policy directly from experience.',
						cite: { deck: 'rl', slide: 29 }
					},
					{
						text: 'Model-based examples: Dyna (mixes real experience with imagined experience from the learned model) and MuZero (learns a model good enough to plan in Go, chess and Atari without being told the rules).',
						cite: { deck: 'rl', slide: 29 }
					},
					{
						text: 'Model-free examples: Q-learning, DQN, policy gradients, PPO. Most of the famous deep RL results (DQN, PPO) and the RL used for language models are model-free.',
						cite: { deck: 'rl', slide: 29 }
					},
					{
						text: 'In RLHF the “reward model” is a neural net that predicts human preferences, not a model of the environment’s transitions; it does not make RLHF model-based.',
						cite: { deck: 'rl', slide: 29 }
					},
					{
						text: 'Map of RL methods. Model known or learned: learn values → value iteration, policy iteration, Dyna; learn a policy (+ values) → AlphaZero (given the rules), MuZero (learns the model). Model-free: learn values → Q-learning, DQN; learn a policy (+ values) → REINFORCE, actor-critic, PPO, GRPO.',
						cite: { deck: 'rl', slide: 38 }
					},
					{
						text: 'AlphaZero and MuZero combine a learned policy and value with look-ahead search; RL for language models sits in the model-free, learn-a-policy cell.',
						cite: { deck: 'rl', slide: 38 }
					}
				],
				table: {
					caption: 'Model-based vs. model-free',
					columns: ['', 'Model-based', 'Model-free'],
					rows: [
						{
							cells: [
								'What it learns',
								'P and R from experience, then plans with them (e.g. value iteration)',
								'Values or a policy, directly from experience'
							],
							cite: { deck: 'rl', slide: 29 }
						},
						{
							cells: ['Examples', 'Dyna, MuZero', 'Q-learning, DQN, policy gradients, PPO'],
							cite: { deck: 'rl', slide: 29 }
						},
						{
							cells: ['Plus', 'Uses data efficiently', 'Simple, no model to get wrong'],
							cite: { deck: 'rl', slide: 29 }
						},
						{
							cells: ['Minus', 'Model errors mislead the planner', 'Needs lots of experience'],
							cite: { deck: 'rl', slide: 29 }
						}
					]
				},
				extra: 'content',
				examples: [
					{
						slug: 'q-learning',
						state: { preset: 'grid-learn' },
						label: 'Model-based vs. model-free',
						note: 'the “Model-based vs. model-free” tab at the top of the page, then Q-learning (model-free) on the 4×3 world'
					},
					{
						slug: 'mdp',
						state: { preset: 'four-by-three' },
						label: 'Planning with a known model',
						note: 'value iteration uses P and R directly'
					}
				],
				questions: [
					{
						question: 'Give one advantage and one disadvantage of model-based learning.',
						answer:
							'Advantage: it uses data efficiently. Disadvantage: errors in the learned model mislead the planner.',
						cite: { deck: 'rl', slide: 29 }
					},
					{
						question: 'True or false: Q-learning is a model-based method.',
						answer: 'False. It learns Q(s, a) directly from experience and never estimates P or R.',
						cite: { deck: 'rl', slide: 29 }
					},
					{
						question: 'True or false: RLHF is model-based RL because it trains a reward model.',
						answer:
							'False. The reward model predicts human preferences; it is not a model of how the world’s transitions work. The RL in RLHF is model-free.',
						cite: { deck: 'rl', slide: 29 }
					},
					{
						question: 'Fill in the blanks: MuZero is model-___; DQN is model-___.',
						answer: 'Based; free.',
						cite: { deck: 'rl', slide: 29 }
					},
					{
						question:
							'In the map of RL methods, which cell holds PPO, and which holds value iteration?',
						answer:
							'PPO: model-free, learn a policy (+ values). Value iteration: model known or learned, learn values.',
						cite: { deck: 'rl', slide: 38 }
					}
				]
			},
			{
				id: 'rl-q-learning',
				letter: 'g',
				title: 'Q-learning (conceptual)',
				facts: [
					{
						text: 'Q(s, a): the expected return if you take action a in s, then follow the policy. With Q*, choosing needs no search: π*(s) = the a that maximizes Q*(s, a), and V*(s) = maxₐ Q*(s, a).',
						cite: { deck: 'rl', slide: 13 }
					},
					{
						text: 'Update: Q(s,a) ← Q(s,a) + α [ r + γ maxₐ′ Q(s′,a′) − Q(s,a) ]. α (learning rate): how far to move toward the target. r + γ max Q(s′,·): the target, what we just saw + best guess after. [ target − Q(s,a) ]: the surprise (temporal-difference error).',
						cite: { deck: 'rl', slide: 31 }
					},
					{
						text: 'Value iteration needs P and averages over all next states; Q-learning needs no P and uses the ONE next state that actually happened. Over many experiences the nudges add up to the same average that P would give.',
						cite: { deck: 'rl', slide: 31 }
					},
					{
						text: 'Temporal-difference (TD) learning: nudge a guess toward reward + the next guess, after every step. Q-learning is TD for Q(s, a); the TD rule for V is V(s) ← V(s) + α [r + γV(s′) − V(s)].',
						cite: { deck: 'rl', slide: 31 }
					},
					{
						text: 'Q-learning is off-policy: the target uses the max even when the agent explores with a random action, so it learns the values of the optimal policy while behaving ε-greedily. With enough exploration and a suitably decaying α, tabular Q-learning converges to Q*.',
						cite: { deck: 'rl', slide: 31 }
					},
					{
						text: 'Corridor (α = 0.5, γ = 0.9, all Q start at 0): episode 1 gives Q(C, Right) = 4.5; episode 2 gives Q(B, Right) = 2.025 and Q(C, Right) = 6.75. With more experience Q(C, Right) → 9, Q(B, Right) → 8.1, Q(A, Right) → 7.29, the values value iteration found: the same backward flow, driven by experience, and gradual.',
						cite: { deck: 'rl', slide: 32 }
					},
					{
						text: 'A table needs one entry per state (and action), and most states are never visited (backgammon about 10²⁰ states, Go about 2 × 10¹⁷⁰). Fix: learn a function Q(s, a; θ), such as a neural net. DQN does this from the last 4 Atari frames, with a replay buffer and a target network to keep training stable.',
						cite: { deck: 'rl', slide: [34, 35] }
					}
				],
				terms: [
					{
						term: 'Temporal-difference (TD) learning',
						meaning:
							'Updating a guess toward the reward plus the guess at the next state, after every step.',
						cite: { deck: 'rl', slide: 31 }
					},
					{
						term: 'TD error',
						meaning:
							'Target − current estimate: how much better or worse things went than expected.',
						cite: { deck: 'rl', slide: 31 }
					},
					{
						term: 'Learning rate α',
						meaning: 'How far each update moves the estimate toward the target.',
						cite: { deck: 'rl', slide: 31 }
					},
					{
						term: 'Off-policy',
						meaning:
							'Learns the value of the best policy (the target uses the max) while acting differently, e.g. ε-greedily. Q-learning is off-policy.',
						cite: { deck: 'rl', slide: 62 }
					},
					{
						term: 'On-policy',
						meaning:
							'Learns the value of what the agent actually does. SARSA is on-policy: its target uses the action a′ actually taken next.',
						cite: { deck: 'rl', slide: 62 }
					}
				],
				table: {
					caption: 'Value iteration vs. Q-learning',
					columns: ['', 'Value iteration', 'Q-learning'],
					rows: [
						{
							cells: [
								'Needs P?',
								'Yes: averages over all next states using P',
								'No: uses the one next state that actually happened'
							],
							cite: { deck: 'rl', slide: 31 }
						},
						{
							cells: [
								'Update',
								'V′(s) ← maxₐ Σ P(s′|s,a) [ R + γ V(s′) ]',
								'Q(s,a) ← Q(s,a) + α [ r + γ maxₐ′ Q(s′,a′) − Q(s,a) ]'
							]
						},
						{
							cells: [
								'Corridor, γ = 0.9',
								'V(C), V(B), V(A) = 9, 8.1, 7.29 after 3 sweeps',
								'Q(C, Right), Q(B, Right), Q(A, Right) → 9, 8.1, 7.29, gradually'
							]
						}
					]
				},
				code: {
					label:
						'Q-learning by hand: corridor A, B, C, Goal = 10 (α = 0.5, γ = 0.9, all Q start at 0)',
					text: 'Episode 1\n  A, Right → B, r = 0           0 + 0.5 [0 + 0.9 × 0 − 0]      Q(A, Right) stays 0\n  B, Right → C, r = 0           0 + 0.5 [0 + 0.9 × 0 − 0]      Q(B, Right) stays 0\n  C, Right → Goal (10), r = 0   0 + 0.5 [0 + 0.9 × 10 − 0]     Q(C, Right) = 4.5\nEpisode 2\n  A, Right → B, r = 0           0 + 0.5 [0 + 0.9 × 0 − 0]      Q(A, Right) stays 0\n  B, Right → C, r = 0           0 + 0.5 [0 + 0.9 × 4.5 − 0]    Q(B, Right) = 2.025\n  C, Right → Goal (10), r = 0   4.5 + 0.5 [9 − 4.5]            Q(C, Right) = 6.75'
				},
				extra: 'content',
				examples: [
					{
						slug: 'q-learning',
						state: { preset: 'slide-32' },
						label: 'Q-learning by hand: the corridor',
						note: 'each update Q(s, a) ← Q(s, a) + α[r + γ max Q(s′, ·) − Q(s, a)]'
					},
					{
						slug: 'q-learning',
						state: { preset: 'grid-learn' },
						label: 'Q-learning on the 4×3 world',
						note: 'the learned greedy policy against value iteration’s'
					},
					{
						slug: 'q-learning',
						state: { preset: 'grid-early' },
						label: 'After 20 episodes',
						note: 'rarely visited squares keep wrong arrows'
					}
				],
				practice: { drills: ['rl-q-learning'] },
				questions: [
					{
						question: 'Continue the corridor: what does Q(A, Right) become in episode 3?',
						answer:
							'0 + 0.5 [0 + 0.9 × 2.025 − 0] ≈ 0.91. In the same episode Q(B, Right) = 2.025 + 0.5 [0 + 0.9 × 6.75 − 2.025] = 4.05 and Q(C, Right) = 6.75 + 0.5 [9 − 6.75] = 7.875.',
						cite: { deck: 'rl', slide: 32 }
					},
					{
						question: 'Why do the A and B updates in episode 1 change nothing?',
						answer:
							'Every Q value they look at is still 0: A and B update before anything downstream has a value. Value spreads backward only after the agent has visited squares near the goal.',
						cite: { deck: 'rl', slide: 32 }
					},
					{
						question: 'Why are some arrows still wrong after many episodes of Q-learning?',
						answer:
							'Arrows in squares the agent rarely visits are based on almost no data; exploration fixes that.',
						cite: { deck: 'rl', slide: 33 }
					},
					{
						question: 'What does the bracket [ r + γ maxₐ′ Q(s′,a′) − Q(s,a) ] measure?',
						answer:
							'The temporal-difference error: the surprise, how much better or worse things went than the current estimate predicted.',
						cite: { deck: 'rl', slide: 31 }
					},
					{
						question: 'True or false: Q-learning needs the transition model P(s′ | s, a).',
						answer:
							'False. It uses the one next state that actually happened instead of averaging over all next states with P.',
						cite: { deck: 'rl', slide: 31 }
					},
					{
						question:
							'True or false: Q-learning learns the values of the optimal policy even while it explores ε-greedily.',
						answer:
							'True. It is off-policy: its target uses the max over next actions, not the action actually taken.',
						cite: { deck: 'rl', slide: 31 }
					},
					{
						question: 'Fill in the blank: in the Q-learning update, α is the ______.',
						answer: 'Learning rate: how far to move toward the target.',
						cite: { deck: 'rl', slide: 31 }
					},
					{
						question: 'How do Q-learning and SARSA differ?',
						answer:
							'Only in the target: Q-learning uses r + γ maxₐ′ Q(s′,a′) (off-policy); SARSA uses r + γ Q(s′,a′) with the action a′ actually taken next (on-policy).',
						cite: { deck: 'rl', slide: 62 }
					}
				]
			},
			{
				id: 'rl-exploration',
				letter: 'h',
				title: 'Exploration vs. exploitation',
				facts: [
					{
						text: 'Exploit: play the best so far. Explore: try something that might be better. Never exploring: stuck with a so-so choice. Always exploring: never cash in. Everyday version: your favorite restaurant vs. the new one.',
						cite: { deck: 'rl', slide: 30 }
					},
					{
						text: 'Three slot machines: A averages 0.40 over 20 plays, B 0.55 over 3 plays, C 0.30 over 2 plays. Exploiting plays B; exploring might try C, since 2 plays is little evidence.',
						cite: { deck: 'rl', slide: 30 }
					},
					{
						text: 'The multi-armed bandit (one state, several actions with unknown average payoffs) is the simplest RL problem; it isolates the exploration–exploitation dilemma.',
						cite: { deck: 'rl', slide: 30 }
					},
					{
						text: 'ε-greedy: with probability ε act randomly, otherwise act best (ε say 0.1, often starting high and decaying). Q-learning and DQN use it.',
						cite: { deck: 'rl', slide: 30 }
					},
					{
						text: 'RL needs exploration because the agent’s own actions decide what it sees next: an action it never tries is never evaluated.',
						cite: { deck: 'rl', slide: 5 }
					},
					{
						text: 'A bigger network cannot replace exploration: a network learns only about actions the agent has tried. DQN scored essentially 0% of human level on Montezuma’s Revenge, where random ε-greedy moves almost never reached the first reward.',
						cite: { deck: 'rl', slide: 39 }
					},
					{
						text: 'In LLM training, sampling several answers at a nonzero temperature is the exploration.',
						cite: { deck: 'rl', slide: 30 }
					}
				],
				terms: [
					{
						term: 'Exploitation',
						meaning: 'Choosing the action that looks best so far.',
						cite: { deck: 'rl', slide: 30 }
					},
					{
						term: 'Exploration',
						meaning: 'Trying actions whose value is uncertain, to gather evidence.',
						cite: { deck: 'rl', slide: 30 }
					},
					{
						term: 'ε-greedy',
						meaning: 'With probability ε act randomly, otherwise act best.',
						cite: { deck: 'rl', slide: 30 }
					},
					{
						term: 'Multi-armed bandit',
						meaning: 'One state, several actions with unknown average payoffs.',
						cite: { deck: 'rl', slide: 30 }
					}
				],
				table: {
					caption: 'Three slot machines',
					columns: ['Machine', 'Average payoff', 'Plays'],
					rows: [
						{ cells: ['A', '0.40', '20'], cite: { deck: 'rl', slide: 30 } },
						{ cells: ['B', '0.55', '3'], cite: { deck: 'rl', slide: 30 } },
						{ cells: ['C', '0.30', '2'], cite: { deck: 'rl', slide: 30 } }
					]
				},
				extra: 'content',
				examples: [
					{
						slug: 'q-learning',
						state: { preset: 'bandit' },
						label: 'Three slot machines',
						note: 'greedy and ε-greedy picks'
					},
					{
						slug: 'q-learning',
						state: { preset: 'bandit-never' },
						label: 'Never exploring',
						note: 'greedy play locks in an early guess'
					},
					{
						slug: 'q-learning',
						state: { preset: 'corridor-explore' },
						label: 'The corridor with ε-greedy moves',
						note: 'exploration while learning'
					}
				],
				questions: [
					{
						question: 'Three slot machines; you’ve tried each a few times. Which do you play next?',
						answer:
							'There is no single right answer. Exploiting plays B (best average, 0.55), though 3 plays leave that average uncertain; exploring tries C, which has looked bad in only 2 plays and might have been unlucky. ε-greedy does both: mostly B, a random machine with probability ε.',
						cite: { deck: 'rl', slide: 30 }
					},
					{
						question:
							'With ε = 0.1 and a uniformly random machine when exploring, how often does ε-greedy play B?',
						answer: '0.9 + 0.1 × 1/3 ≈ 0.933; A and C each 0.1 × 1/3 ≈ 0.033.',
						cite: { deck: 'rl', slide: 30 }
					},
					{
						question: 'Why can’t a bigger network replace exploration?',
						answer:
							'A network can only learn about actions the agent has tried; a bigger network fixes capacity, not missing data. DQN scored essentially 0% of human level on Montezuma’s Revenge because random moves almost never reached a reward to learn from.',
						cite: { deck: 'rl', slide: 39 }
					},
					{
						question:
							'True or false: an agent that never explores can get stuck with a so-so choice.',
						answer:
							'True. It keeps playing whatever looked best early and never finds out whether another action is better.',
						cite: { deck: 'rl', slide: 30 }
					},
					{
						question:
							'Fill in the blank: in ε-greedy, the agent acts randomly with probability ___ and otherwise picks the best-looking action.',
						answer: 'ε.',
						cite: { deck: 'rl', slide: 30 }
					},
					{
						question:
							'DPO skips RL entirely. Is it still “reinforcement learning”? Why might online RL still win?',
						answer:
							'DPO optimizes the same objective as RLHF in closed form, so it is preference optimization rather than trial-and-error learning. Online RL can still win because it generates and learns from new answers: it explores, while DPO learns only from the fixed pairs it is given.',
						cite: { deck: 'rl', slide: 55 }
					}
				]
			},
			{
				id: 'rl-llm',
				letter: 'i',
				title:
					'RL for language models: the RL idea mapped onto an LLM (policy, action, reward), RLHF (reward model from human rankings)',
				short: 'RL for language models',
				facts: [
					{
						text: 'Mapped onto an LLM: state = the prompt plus the text written so far; action = the next token (tens of thousands of choices); policy = the LLM itself, its probabilities for every next token; episode = one complete answer; reward = a score for the finished answer.',
						cite: { deck: 'rl', slide: 44 }
					},
					{
						text: 'An LLM is already a policy, so policy-gradient methods fit naturally. It is already trained by next-token prediction (pretraining, then supervised fine-tuning), so RL fine-tunes it rather than starting from scratch.',
						cite: { deck: 'rl', slide: 44 }
					},
					{
						text: 'The reward comes only at the end of the answer: credit assignment again.',
						cite: { deck: 'rl', slide: 44 }
					},
					{
						text: 'Where the reward comes from: humans rank answers (RLHF: reward model + PPO); humans rank, no RL loop (DPO: train directly on pairs); AI judges using principles (RLAIF / Constitutional AI); a program checks the answer (RLVR: GRPO, reasoning models). Same RL machinery throughout; what changes is the source of the reward.',
						cite: { deck: 'rl', slide: 45 }
					},
					{
						text: 'RLHF: the model writes two answers → a person picks the better one → a reward model is trained on the picks → PPO maximizes reward − β·KL. Ranking is easier for people than writing a perfect answer.',
						cite: { deck: 'rl', slide: 46 }
					},
					{
						text: 'Reward model: P(A beats B) = σ(r(A) − r(B)), the sigmoid of the reward difference, trained with cross-entropy on the human choice (the Bradley–Terry model).',
						cite: { deck: 'rl', slide: 46 }
					},
					{
						text: 'KL penalty: stay close to the reference, a frozen copy of the starting model; without it the model drifts into text that fools the reward model. Result: people preferred 1.3B InstructGPT over 175B GPT-3.',
						cite: { deck: 'rl', slide: 46 }
					}
				],
				terms: [
					{
						term: 'RLHF',
						meaning:
							'Reinforcement learning from human feedback: people compare answers, a reward model learns their preferences, and PPO optimizes the LLM against it.',
						cite: { deck: 'rl', slide: 45 }
					},
					{
						term: 'Reward model',
						meaning:
							'A network trained on human picks to score answers, usually the LLM itself with a scalar output head.',
						cite: { deck: 'rl', slide: 46 }
					},
					{
						term: 'Reference model πref',
						meaning: 'A frozen copy of the starting (supervised) model, used for the KL penalty.',
						cite: { deck: 'rl', slide: 46 }
					},
					{
						term: 'KL penalty',
						meaning:
							'β times the Kullback–Leibler divergence from the reference model, subtracted from the reward; β sets how far the policy may drift.',
						cite: { deck: 'rl', slide: 65 }
					}
				],
				table: {
					caption: 'RL ideas for an LLM',
					columns: ['RL idea', 'For an LLM'],
					rows: [
						{
							cells: ['State', 'The prompt plus the text written so far'],
							cite: { deck: 'rl', slide: 44 }
						},
						{
							cells: ['Action', 'The next token (tens of thousands of choices)'],
							cite: { deck: 'rl', slide: 44 }
						},
						{
							cells: ['Policy', 'The LLM itself: probabilities for every next token'],
							cite: { deck: 'rl', slide: 44 }
						},
						{ cells: ['Episode', 'One complete answer'], cite: { deck: 'rl', slide: 44 } },
						{
							cells: ['Reward', 'A score for the finished answer'],
							cite: { deck: 'rl', slide: 44 }
						}
					]
				},
				code: {
					label: 'RLHF reward model and objective',
					text: 'Reward model:  P(A beats B) = σ( r(A) − r(B) )\nRLHF:  maximize  E[ rφ(x, y) ]  −  β · KL( πθ(·|x) ‖ πref(·|x) )\n\nrφ: the learned reward model; πref: the frozen supervised model;\nβ sets how far the policy may drift'
				},
				extra: 'content',
				examples: [
					{
						slug: 'rlhf',
						state: { preset: 'llm-episode' },
						label: 'An LLM as a policy: one episode',
						note: 'state, action, policy and reward for a language model'
					},
					{
						slug: 'rlhf',
						state: { preset: 'reward-model' },
						label: 'Reward model: P(A beats B)',
						note: 'σ(r(A) − r(B)) from human rankings'
					},
					{
						slug: 'rlhf',
						state: { preset: 'kl-penalty' },
						label: 'PPO objective: reward − β·KL',
						note: 'the KL penalty keeps the policy near the reference'
					},
					{
						slug: 'rlhf',
						state: { preset: 'grpo' },
						label: 'Eight answers to 3x + 5 = 20',
						note: 'group-relative advantages'
					}
				],
				questions: [
					{
						question: 'Map the RL vocabulary onto an LLM: policy, action, reward.',
						answer:
							'Policy: the LLM itself (its probabilities for every next token). Action: the next token. Reward: a score for the finished answer. (State: the prompt plus the text so far; episode: one complete answer.)',
						cite: { deck: 'rl', slide: 44 }
					},
					{
						question: 'True or false: in RLHF, people write the ideal answer for each prompt.',
						answer:
							'False. The model writes two answers and a person picks the better one; a reward model learns from those picks.',
						cite: { deck: 'rl', slide: 46 }
					},
					{
						question:
							'A reward model scores answer A at r(A) = 2 and answer B at r(B) = 0. What probability does it give that A beats B?',
						answer: 'σ(2 − 0) = 1/(1 + e⁻²) ≈ 0.88.',
						cite: { deck: 'rl', slide: 46 }
					},
					{
						question: 'Why does RLHF subtract β·KL from the reward?',
						answer:
							'To keep the policy close to the reference, a frozen copy of the starting model. The reward model is accurate only on text like what it was trained on; a policy that drifts far finds outputs the reward model overrates.',
						cite: { deck: 'rl', slide: 46 }
					},
					{
						question: 'Fill in the blank: in RLHF, PPO maximizes reward − β·___.',
						answer: 'KL: the Kullback–Leibler divergence from the frozen reference model.',
						cite: { deck: 'rl', slide: 46 }
					},
					{
						question:
							'Why is RL applied after pretraining and supervised fine-tuning rather than to a random network?',
						answer:
							'A random network would never produce a sensible answer to reward. The pretrained LLM is already a policy, and RL fine-tunes it.',
						cite: { deck: 'rl', slide: 44 }
					},
					{
						question: 'Why is credit assignment hard when an LLM is trained with RL?',
						answer:
							'The reward is one number for the whole answer, given at the end, so training has to work out which tokens deserved the credit.',
						cite: { deck: 'rl', slide: 44 }
					}
				]
			}
		]
	}
];

/** Every item id in sheet order (the checklist order). */
export const ITEM_ORDER: readonly string[] = SHEET.flatMap((s) => s.items.map((i) => i.id));
