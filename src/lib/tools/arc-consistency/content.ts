/**
 * Statements and questions from both decks shown under the arc-consistency
 * tool.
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
		id: 'arc',
		title: 'Arc consistency',
		cite: { deck: 'csp-pm', slide: [11, 12] },
		points: [
			'An arc ⟨X, r(X, Ȳ)⟩ is arc consistent if, for each value x ∈ dom(X), there is some value ȳ ∈ dom(Ȳ) such that r(x, ȳ) is satisfied.',
			'A network is arc consistent if all its arcs are arc consistent.',
			'If an arc is not arc consistent, all values of X in dom(X) for which there is no corresponding value in dom(Ȳ) can be deleted from dom(X) to make it consistent.'
		],
		preset: { id: 'scheduling', label: 'Scheduling: a unique solution' }
	},
	{
		id: 'algorithm',
		title: 'Arc consistency algorithm',
		cite: { deck: 'csp-pm', slide: [13, 15] },
		points: [
			'The arcs can be considered in turn making each arc consistent.',
			'An arc ⟨X, r(X, Ȳ)⟩ needs to be revisited if the domain of one of the Y’s is reduced.',
			'Three possible outcomes when all arcs are made arc consistent: one domain is empty ⟹ no solution; each domain has a single value ⟹ unique solution; some domains have more than one value ⟹ there may or may not be a solution.'
		],
		preset: { id: 'scheduling-slide-14', label: 'Scheduling, revisit rule as written' }
	},
	{
		id: 'splitting',
		title: 'Finding solutions when AC finishes',
		cite: { deck: 'csp-pm', slide: 16 },
		points: [
			'If some domains have more than one element ⟹ search.',
			'Split a domain, then recursively solve each half.',
			'It is often best to split a domain in half.'
		],
		preset: { id: 'crossword', label: 'Crossword: splitting finds two solutions' }
	},
	{
		id: 'ac3',
		title: 'Arc consistency (the X → Y notation)',
		cite: { deck: 'csp', slide: [34, 41] },
		points: [
			'Simplest form of propagation: makes each pair of variables consistent. X → Y is consistent iff for every value of X there is some allowed value of Y.',
			'When checking X → Y, throw out any values of X for which there isn’t an allowed value of Y. If X loses a value, all pairs Z → X need to be rechecked.',
			'Arc consistency detects failure earlier than forward checking, and can be run before or after each assignment.',
			'AC-3 keeps a queue of arcs, initially all the arcs of the CSP; when REMOVE-INCONSISTENT-VALUES(Xi, Xj) deletes a value, (Xk, Xi) is added for each Xk in NEIGHBORS[Xi].'
		],
		preset: { id: 'ac3-slides', label: 'The arcs of slides 34–40' }
	},
	{
		id: 'limits',
		title: 'Limits',
		cite: { deck: 'csp', slide: 42 },
		points: [
			'Arc consistency does not always detect the lack of a solution: a network can be arc consistent with no solution.',
			'There exist stronger notions of consistency (path consistency, k-consistency).'
		],
		preset: { id: 'no-solution', label: 'Arc consistent, no solution' }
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
		id: 'again',
		question: 'When an arc has been made arc consistent, does it ever need to be checked again?',
		cite: { deck: 'csp-pm', slide: [13, 14] },
		answer:
			'Yes: an arc ⟨X, r(X, Ȳ)⟩ needs to be revisited if the domain of one of the Y’s is reduced, since a value of X may have lost its only support. The arcs of the constraint that just reduced the domain need no revisit (the textbook’s c′ ≠ c): the deleted values supported nothing there.',
		preset: { id: 'scheduling-slide-14', label: 'Scheduling, revisit rule as written' }
	},
	{
		id: 'outcomes',
		question: 'Three possible outcomes when all arcs are made arc consistent: is there a solution?',
		cite: { deck: 'csp-pm', slide: [14, 15] },
		answer:
			'One domain is empty ⟹ no solution. Each domain has a single value ⟹ unique solution. Some domains have more than one value ⟹ there may or may not be a solution (the crossword has two; the slide 42 network has none).',
		preset: { id: 'crossword', label: 'Crossword: splitting finds two solutions' }
	},
	{
		id: 'restart',
		question: 'Do we need to restart from scratch?',
		cite: { deck: 'csp-pm', slide: 16 },
		answer:
			'No (the slide leaves the question open; this is the textbook’s answer). After splitting dom(X), the other arcs were consistent and stay consistent except those whose Ȳ contains X: only the arcs ⟨Z, c⟩ of X’s constraints need to go back on the to-do list. Turn on “Put every arc back” to compare the number of arc checks.',
		preset: { id: 'crossword', label: 'Crossword: splitting finds two solutions' }
	},
	{
		id: 'detect',
		question: 'Does arc consistency always detect the lack of a solution?',
		cite: { deck: 'csp', slide: 42 },
		answer:
			'No. With A = {green} and B, C, D = {blue, red}, every arc is consistent, but B, C and D are pairwise adjacent and have only two colors. Stronger notions of consistency (path consistency, k-consistency) exist.',
		preset: { id: 'ac3-k4', label: 'Does arc consistency always detect the lack of a solution?' }
	}
];
