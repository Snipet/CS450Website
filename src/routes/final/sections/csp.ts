/** Final review sheet, part 1: Constraint satisfaction. The text format is described in ../sheet.ts. */
import type { FinalSection } from '../sheet-types';

export const section: FinalSection = {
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
					text: '**Search for assignment**: assign values to variables while respecting certain constraints. The goal (a complete, consistent assignment) is the important thing.',
					cite: { deck: 'csp', slide: 2 }
				},
				{
					text: '**Map coloring**: one variable per region of Australia, each with domain {red, green, blue}. Adjacent regions must have different colors, e.g., WA ≠ NT.',
					cite: { deck: 'csp', slide: 4 }
				},
				{
					text: '**N-queens**: n queens on an n × n board, no two on the same row, column, or diagonal. Variables: one 0/1 variable X_{ij} per square, or one variable Q_{i} per row.',
					cite: { deck: 'csp', slide: [6, 8] }
				},
				{
					text: '**Sudoku**: one variable X_{ij} per cell with domain {1, 2, …, 9}. The constraint is Alldiff(X_{ij} in the same unit). A unit is a row, a column, or a 3 × 3 box.',
					cite: { deck: 'csp', slide: 10 }
				},
				{
					text: '**Scheduling activities**: variables A to E are the starting times of activities, each with domain {1, 2, 3, 4}. The constraints are one conjunction: (B ≠ 3) ∧ (C ≠ 2) ∧ (A ≠ B) ∧ …',
					cite: { deck: 'csp-pm', slide: 3 }
				}
			],
			details: [
				{
					text: '**Search for planning**: the other of the two classes of search problems. There, the path to the goal is the important thing.',
					cite: { deck: 'csp', slide: 2 }
				},
				{
					text: '**Allowed pairs**: WA ≠ NT can also be written as (WA, NT) in {(red, green), (red, blue), (green, red), (green, blue), (blue, red), (blue, green)}.',
					cite: { deck: 'csp', slide: 4 }
				},
				{
					text: '**Map coloring solution**: solutions are complete and consistent assignments, e.g., WA = red, NT = green, Q = red, NSW = green, V = red, SA = blue, T = green.',
					cite: { deck: 'csp', slide: 5 }
				},
				{
					text: '**N-queens, alternative**: Q_{i} has domain {1, …, N}. The constraint is non-threatening(Q_{i}, Q_{j}) for all i, j. With one variable per row, one queen per row needs no constraint.',
					cite: { deck: 'csp', slide: 8 }
				},
				{
					text: '**4-queens**: the board on the slide is the solution Q_{1} = 2, Q_{2} = 4, Q_{3} = 1, Q_{4} = 3.',
					cite: { deck: 'csp', slide: 8 }
				},
				{
					text: '**Real-world CSPs**: assignment problems (who teaches what class), timetable problems (which class is offered when and where), transportation scheduling, factory scheduling.',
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
							'X_{ij}, one per square',
							'{0, 1}',
							'`Σ_{i,j} X_{ij} = N`; (X_{ij}, X_{ik}), (X_{ij}, X_{kj}), (X_{ij}, X_{i+k, j+k}), (X_{ij}, X_{i+k, j−k}) ∈ {(0, 0), (0, 1), (1, 0)}'
						],
						cite: { deck: 'csp', slide: 7 }
					},
					{
						cells: [
							'N-queens, alternative',
							'Q_{i}, the queen in row i',
							'{1, …, N}',
							'∀ i, j non-threatening(Q_{i}, Q_{j})'
						],
						cite: { deck: 'csp', slide: 8 }
					},
					{
						cells: [
							'Cryptarithmetic: TWO + TWO = FOUR',
							'T, W, O, F, U, R; carries X_{1}, X_{2}',
							'{0, 1, 2, …, 9}',
							'`O + O = R + 10 * X_{1}`; `W + W + X_{1} = U + 10 * X_{2}`; `T + T + X_{2} = O + 10 * F`; Alldiff(T, W, O, F, U, R); T ≠ 0, F ≠ 0'
						],
						cite: { deck: 'csp', slide: 9 }
					},
					{
						cells: [
							'Sudoku',
							'X_{ij}, one per cell',
							'{1, 2, …, 9}',
							'Alldiff(X_{ij} in the same unit)'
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
						'Variables: Q_{1}, Q_{2}, Q_{3}, Q_{4}, where Q_{i} is the column of the queen in row i. Domains: {1, 2, 3, 4}. Constraints: non-threatening(Q_{i}, Q_{j}) for every pair i ≠ j. That means `Q_{i} ≠ Q_{j}` (different columns) and `|Q_{i} − Q_{j}| ≠ |i − j|` (different diagonals).',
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
						'True or false: in the Q_{i} formulation of N-queens, a constraint is needed to keep two queens out of the same row.',
					answer:
						'False. Each row has exactly one variable, so there is one queen per row by construction. The constraints only rule out shared columns and diagonals.',
					cite: { deck: 'csp', slide: 8 }
				},
				{
					question:
						'Fill in the blank: in the Sudoku formulation the constraint is Alldiff(X_{ij} in the same ____).',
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
					text: '**CSP**: the state is defined by variables X_{i} with values from domain D_{i}. The goal test is a set of constraints. A solution is a complete, consistent assignment.',
					cite: { deck: 'csp', slide: 3 }
				},
				{
					text: '**Constraint network**: an oval node per variable with its domain, a rectangular node per constraint, and an arc from X to each constraint that involves X.',
					cite: { deck: 'csp-pm', slide: 9 }
				},
				{
					text: '**Constraint graph**: a node for each variable and an edge between two variables that share a constraint.',
					cite: { deck: 'csp', slide: 48 }
				},
				{
					text: '**Domain consistent**: no value in the variable’s domain is ruled impossible by any of the constraints.',
					cite: { deck: 'csp-pm', slide: [7, 8] }
				},
				{
					text: '**Arc consistent**: an arc ⟨X, r(X, Ȳ)⟩ where each value x ∈ dom(X) has some value ȳ ∈ dom(Ȳ) that satisfies r(x, ȳ). A network is arc consistent if all its arcs are.',
					cite: { deck: 'csp-pm', slide: 11 }
				},
				{
					text: '**Arc consistent, two variables**: X → Y is consistent iff for every value of X there is some allowed value of Y.',
					cite: { deck: 'csp', slide: 34 }
				}
			],
			details: [
				{
					text: '**Posing a CSP**: variables V_{1}, V_{2}, …, V_{n}, each with a domain D_{V_{i}} of possible values. Hard constraints on subsets of the variables specify legal combinations of values.',
					cite: { deck: 'csp-pm', slide: 2 }
				},
				{
					text: '**Scheduling network**: 5 variable nodes, 9 constraint nodes, 18 arcs. Its unary constraints are already applied: B {1, 2, 4} and C {1, 3, 4}.',
					cite: { deck: 'csp-pm', slide: 10 }
				},
				{
					text: '**Australia constraint graph**: 9 edges, 5 of them at SA. T has none.',
					cite: { deck: 'csp', slide: 48 }
				},
				{
					text: '**Scheduling example**: D_{B} = {1, 2, 3, 4} is not domain consistent, because B = 3 violates B ≠ 3.',
					cite: { deck: 'csp-pm', slide: [7, 8] }
				},
				{
					text: '**Constraint propagation**: arc consistency is its simplest form. It makes each pair of variables consistent.',
					cite: { deck: 'csp', slide: 34 }
				}
			],
			terms: [
				{
					term: 'Variable',
					meaning:
						'An unknown of the problem, X_{i} (or V_{i}), that takes a value from its domain.',
					cite: { deck: 'csp', slide: 3 }
				},
				{
					term: 'Domain',
					meaning: 'The set of possible values of a variable: D_{i}, D_{V_{i}}, or dom(X).',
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
						'Hard constraints must be satisfied (satisfiability problems). Soft constraints give each assignment a cost to minimize (optimization problems). A mix is a constrained optimization problem.',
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
						'`D_{V_{1}} × D_{V_{2}} × … × D_{V_{n}}`, every total assignment. Generate-and-test checks each one against the constraints.',
					cite: { deck: 'csp-pm', slide: 4 }
				},
				{
					term: 'Constraint network',
					meaning:
						'Oval variable nodes with their domains, rectangular constraint nodes, and an arc from each variable to each constraint that involves it.',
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
						'⟨X, r(X, Ȳ)⟩: a variable X and a constraint r on X and the other variables Ȳ. Also X → Y, an ordered pair of variables that share a constraint (Constraint Satisfaction Problems, slide 34).',
					cite: { deck: 'csp-pm', slide: 11 }
				},
				{
					term: 'Arc consistent',
					meaning:
						'For each value x ∈ dom(X) there is some ȳ ∈ dom(Ȳ) such that r(x, ȳ) is satisfied. A network is arc consistent if all its arcs are.',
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
							'X_{i} with values from domain D_{i}',
							'V_{1}, …, V_{n} with domain D_{V_{i}}, also written dom(X)'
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
						'It is a more explicit representation for states and goal test. That allows for more efficient specialized search algorithms.',
					cite: { deck: 'csp', slide: 3 }
				},
				{
					question: 'Is the scheduling example domain consistent?',
					answer:
						'No. B = 3 violates B ≠ 3, and C = 2 violates C ≠ 2. Deleting those values gives B {1, 2, 4} and C {1, 3, 4}, the domains drawn in the example constraint network.',
					cite: { deck: 'csp-pm', slide: [8, 10] }
				},
				{
					question:
						'How many assignments need to be tested for n variables each with domain size d?',
					answer:
						'd^{n}. Generate-and-test checks every assignment in `D_{V_{1}} × … × D_{V_{n}}`. The scheduling example has `4^{5} = 1024` (computed; the slide asks the question without answering it).',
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
					text: '**Making an arc consistent**: for an arc ⟨X, r(X, Ȳ)⟩, delete from dom(X) every value of X with no corresponding value in dom(Ȳ). Only dom(X) changes.',
					cite: { deck: 'csp-pm', slide: 12 }
				},
				{
					text: '**Arc consistency algorithm**: the arcs can be considered in turn, making each arc consistent.',
					cite: { deck: 'csp-pm', slide: [13, 14] }
				},
				{
					text: '**Revisiting an arc**: an arc ⟨X, r(X, Ȳ)⟩ needs to be revisited if the domain of one of the Y’s is reduced.',
					cite: { deck: 'csp-pm', slide: [13, 14] }
				},
				{
					text: '**AC-3**: a queue starts with all the arcs in the CSP. If checking arc (X_{i}, X_{j}) deletes a value of X_{i}, the arc (X_{k}, X_{i}) is added to the queue for each neighbor X_{k} of X_{i}.',
					cite: { deck: 'csp', slide: 41 }
				},
				{
					text: '**Three outcomes**: after arc consistency, an empty domain ⟹ no solution. A single value per domain ⟹ unique solution. More than one value in some domains ⟹ there may or may not be a solution.',
					cite: { deck: 'csp-pm', slide: 15 }
				},
				{
					text: '**Limits**: arc consistency does not always detect the lack of a solution. On the ring map every arc is consistent, yet there is no solution.',
					cite: { deck: 'csp', slide: 42 }
				}
			],
			details: [
				{
					text: '**Checking X → Y**: throw out any values of X for which there isn’t an allowed value of Y. If X loses a value, all pairs Z → X need to be rechecked.',
					cite: { deck: 'csp', slide: 36 }
				},
				{
					text: '**Australia trace, start**: after WA = red and Q = green, the forward-checking domains are NT {blue}, NSW {red, blue}, V {red, green, blue}, SA {blue}.',
					cite: { deck: 'csp', slide: [33, 40] }
				},
				{
					text: '**Australia trace, steps**: SA → NSW is consistent. NSW → SA deletes blue from NSW. V → NSW deletes red from V. SA → NT deletes blue from SA, which leaves SA empty.',
					cite: { deck: 'csp', slide: [33, 40] }
				},
				{
					text: '**Forward checking**: arc consistency detects failure earlier than forward checking. After WA = red and Q = green, forward checking had not detected the failure: NT and SA cannot both be blue.',
					cite: { deck: 'csp', slide: [33, 40] }
				},
				{
					text: '**Use during search**: arc consistency can be run before or after each assignment.',
					cite: { deck: 'csp', slide: 40 }
				},
				{
					text: '**Ring map**: A, B, C, D are all adjacent, with A {green} and B, C, D {blue, red}. Every arc is consistent and nothing is deleted, yet B, C and D would need three different colors.',
					cite: { deck: 'csp', slide: 42 }
				},
				{
					text: '**Stronger consistency**: path consistency and k-consistency are stronger notions of consistency.',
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
				label: 'AC-3',
				kind: 'pseudocode',
				text: 'function AC-3(csp) returns the CSP, possibly with reduced domains\n   inputs: csp, a binary CSP with variables {X_{1}, X_{2}, …, X_{n}}\n   local variables: queue, a queue of arcs, initially all the arcs in csp\n\n   while queue is not empty\n      (X_{i}, X_{j}) ← REMOVE-FIRST(queue)\n      if REMOVE-INCONSISTENT-VALUES(X_{i}, X_{j}) then\n         for each X_{k} in NEIGHBORS[X_{i}] do\n            add (X_{k}, X_{i}) to queue\n\nfunction REMOVE-INCONSISTENT-VALUES(X_{i}, X_{j}) returns true iff succeeds\n   removed ← false\n   for each x in DOMAIN[X_{i}]\n      if no value y in DOMAIN[X_{j}] allows (x,y) to satisfy the constraint X_{i} ↔ X_{j}\n         then delete x from DOMAIN[X_{i}];  removed ← true\n   return removed',
				note: 'Pseudocode from Constraint Satisfaction Problems, slide 41.'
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
						'Every value of X that has no corresponding value in dom(Ȳ) can be deleted from dom(X). That makes the arc consistent.',
					cite: { deck: 'csp-pm', slide: 12 }
				},
				{
					question:
						'When an arc has been made arc consistent, does it ever need to be checked again?',
					answer:
						'Yes. An arc ⟨X, r(X, Ȳ)⟩ needs to be revisited if the domain of one of the Y’s is reduced. A value of X may have lost its only supporting value.',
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
						'No. The ring map has A {green} and B, C, D {blue, red}, with every pair adjacent. Every arc is consistent, but there is no solution: B, C and D need three colors.',
					cite: { deck: 'csp', slide: 42 }
				},
				{
					question:
						'In the scheduling network, dom(C) = {1, 3, 4} and dom(D) = {1, 2, 3, 4}. Make ⟨C, C < D⟩ arc consistent. Which arcs must be revisited?',
					answer:
						'dom(C) = {1, 3}: C = 4 is deleted, because no value of D satisfies 4 < D. Revisit the arcs with C among their other variables: ⟨B, B ≠ C⟩, ⟨E, E < C⟩ and ⟨D, C < D⟩. The last cannot lose a value from this change, because the deleted C = 4 supported no value of D.',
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
					question: 'True or false: arc consistency detects failure earlier than forward checking.',
					answer:
						'True. After WA = red and Q = green, forward checking leaves NT {blue} and SA {blue}. Arc consistency empties SA.',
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
						'In AC-3, `REMOVE-INCONSISTENT-VALUES(X_{i}, X_{j})` has deleted a value. Which arcs are added to the queue?',
					answer: '(X_{k}, X_{i}) for each X_{k} in `NEIGHBORS[X_{i}]`.',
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
					text: '**Domain splitting**: when arc consistency finishes with more than one element in some domains, search is needed. Split a domain, then recursively solve each half.',
					cite: { deck: 'csp-pm', slide: 16 }
				},
				{
					text: '**Need for search**: more than one value in some domains means there may or may not be a solution. Arc consistency alone cannot tell.',
					cite: { deck: 'csp-pm', slide: 15 }
				},
				{
					text: '**Split point**: it is often best to split a domain in half.',
					cite: { deck: 'csp-pm', slide: 16 }
				},
				{
					text: '**Each half**: a smaller CSP. Arc consistency runs again on it, starting from the arc-consistent domains.'
				},
				{
					text: '**End of the recursion**: a half is finished when arc consistency leaves one of two results. An empty domain: no solution in that half. A single value in every domain: a solution.'
				}
			],
			details: [
				{
					text: '**Arcs to recheck**: a split changes only the domain of the split variable X. So only the arcs ⟨Z, c⟩ can have become inconsistent, where c is a constraint on X and Z ≠ X.'
				},
				{
					text: '**All solutions**: solving both halves finds all solutions. Stopping at the first solution finds one.'
				},
				{
					text: '**Backtracking search**: splitting a domain into single values, one branch per value, is backtracking search. It is depth-first search that assigns a single variable at each level.',
					cite: { deck: 'csp', slide: 14 }
				},
				{
					text: '**Use during search**: arc consistency can be run before or after each assignment.',
					cite: { deck: 'csp', slide: 40 }
				}
			],
			code: {
				label: 'Domain splitting on the crossword',
				text: "one variable per word slot; domains = the words of the slot's length\n  1-across, 4-across  {ant, big, bus, car, has}\n  1-down, 3-across    {book, buys, hold, lane, year}\n  2-down              {ginger, search, symbol, syntax}   (beast fits no slot)\n\nafter arc consistency (some domains have more than one value):\n  1-across {bus, has}     1-down   {buys, hold}\n  2-down   {search, syntax}\n  3-across {lane, year}   4-across {ant, car}\n\nsplit 2-down:\n  {search} → AC → 1-across bus, 1-down buys, 3-across year, 4-across car\n  {syntax} → AC → 1-across has, 1-down hold, 3-across lane, 4-across ant",
				note: 'Computed. The crossword is from CSPs and Arc Consistency, slide 17, which gives only the grid and the word list.'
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
						'No (textbook answer; the slides leave it open). Each half starts from the arc-consistent domains. Only the arcs ⟨Z, c⟩ need to be checked again, where c is a constraint on the split variable X and Z ≠ X.',
					cite: { deck: 'csp-pm', slide: 16 }
				},
				{
					question:
						'Solve the crossword with one variable per word slot. What do arc consistency and domain splitting give?',
					answer:
						'Two solutions (computed; the slide gives only the grid and the word list). Arc consistency leaves two words in each slot. Splitting 2-down: {search} gives bus, buys, search, year, car. {syntax} gives has, hold, syntax, lane, ant.',
					cite: { deck: 'csp-pm', slide: 17 }
				},
				{
					question:
						'True or false: if arc consistency finishes with more than one value in some domains, the CSP has more than one solution.',
					answer:
						'False. There may or may not be a solution. The crossword has two. The ring map (Constraint Satisfaction Problems, slide 42) keeps two values in B, C and D and has none.',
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
					text: '**Variable and value order**: backtracking search leaves two choices open: which variable is assigned next, and in what order its values are tried.',
					cite: { deck: 'csp', slide: 19 }
				},
				{
					text: '**MRV**: minimum remaining values. Choose the most constrained variable, the one with the fewest legal values.',
					cite: { deck: 'csp', slide: 20 }
				},
				{
					text: '**Degree heuristic**: choose the most constraining variable, the one that imposes the most constraints on the remaining variables. It is the tie-breaker among most constrained variables.',
					cite: { deck: 'csp', slide: 22 }
				},
				{
					text: '**Least constraining value**: try first the value that rules out the fewest values in the remaining variables.',
					cite: { deck: 'csp', slide: [24, 25] }
				}
			],
			details: [
				{
					text: '**Backtracking search**: depth-first search for CSPs with single-variable assignments.',
					cite: { deck: 'csp', slide: 14 }
				},
				{
					text: '**Two functions**: in `RECURSIVE-BACKTRACKING`, `SELECT-UNASSIGNED-VARIABLE` picks the next variable and `ORDER-DOMAIN-VALUES` orders its values.',
					cite: { deck: 'csp', slide: 19 }
				},
				{
					text: '**Search tree size**: with n variables every solution is at depth n. With m values per variable the incremental search tree has `n! · m^{n}` paths.',
					cite: { deck: 'csp', slide: 13 }
				},
				{
					text: '**Commutative assignments**: variable assignments are commutative, so backtracking search assigns a single variable at each level. Then there are only m^{n} leaves.',
					cite: { deck: 'csp', slide: 14 }
				},
				{
					text: '**MRV on Australia**: after WA = red, NT and SA each have 2 legal values (green, blue). After NT = green, SA has 1 (blue), so MRV assigns SA next.',
					cite: { deck: 'csp', slide: 21 }
				},
				{
					text: '**Degree on Australia**: on the empty map every region has 3 legal values, so the tie-breaker decides. SA shares constraints with 5 regions (WA, NT, Q, NSW, V) and goes first.',
					cite: { deck: 'csp', slide: [22, 23] }
				},
				{
					text: '**Value order on Australia**: after WA = red and NT = green, Q = red allows 1 value for SA and Q = blue allows 0, so Q = red is tried first.',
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
				label: 'RECURSIVE-BACKTRACKING',
				kind: 'pseudocode',
				text: 'function RECURSIVE-BACKTRACKING(assignment, csp)\n   if assignment is complete then return assignment\n   var ← SELECT-UNASSIGNED-VARIABLE(VARIABLES[csp], assignment, csp)\n   for each value in ORDER-DOMAIN-VALUES(var, assignment, csp)\n      if value is consistent with assignment given CONSTRAINTS[csp]\n         add {var = value} to assignment\n         result ← RECURSIVE-BACKTRACKING(assignment, csp)\n         if result ≠ failure then return result\n         remove {var = value} from assignment\n   return failure',
				note: 'Pseudocode from Constraint Satisfaction Problems, slide 19.'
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
						'Q = red, the least constraining value. With WA = red and NT = green, Q = red allows 1 value for SA (blue). Q = blue allows 0 values for SA.',
					cite: { deck: 'csp', slide: 25 }
				},
				{
					question: 'Which variable should be assigned next?',
					answer:
						'The most constrained variable: the one with the fewest legal values (MRV). Ties go to the most constraining variable.',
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
					answer: 'SA, with 1 legal value (blue). Q has 2 (red, blue). NSW, V and T have 3.',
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
						'Every variable must be assigned eventually, so the one most likely to fail goes first. That prunes the search tree early. Only one solution is needed. The value that leaves the most options for the remaining variables is the most likely to lead to one (textbook answer).',
					cite: { deck: 'csp', slide: [20, 24] }
				}
			]
		}
	]
};
