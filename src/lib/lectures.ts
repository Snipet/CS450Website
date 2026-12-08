/**
 * Lecture decks the site's presets cite. Citations use the deck title plus a
 * slide number, e.g. "Uninformed Search · slide 4". Add a deck here when a
 * new lecture is posted; ids are short topic slugs, listed in lecture order.
 */
export type DeckId =
	| 'intro'
	| 'agents'
	| 'search'
	| 'uninformed'
	| 'informed'
	| 'adversarial'
	| 'csp'
	| 'csp-pm'
	| 'probability'
	| 'bayes-inference'
	| 'bayes-nets'
	| 'ml-intro'
	| 'decision-trees'
	| 'ensembles'
	| 'clustering'
	| 'neural-nets'
	| 'llm'
	| 'rl';

export interface Deck {
	id: DeckId;
	title: string;
	/** Short topic line shown under the title. */
	topic: string;
	/** Textbook chapter or sections the deck covers, when the deck names them. */
	chapter?: string;
	/** Number of slides, for validating citations. */
	slides: number;
}

export const decks: Record<DeckId, Deck> = {
	intro: {
		id: 'intro',
		title: 'Introduction to AI',
		topic: 'Definitions of AI, the Turing test, foundations, and history',
		chapter: 'Chapter 1',
		slides: 27
	},
	agents: {
		id: 'agents',
		title: 'Rational Agents',
		topic: 'Agents, PEAS, and environment types',
		chapter: 'Chapter 2',
		slides: 21
	},
	search: {
		id: 'search',
		title: 'Solving Problems by Searching',
		topic: 'Search problems, state spaces, and tree search',
		chapter: 'Chapter 3',
		slides: 44
	},
	uninformed: {
		id: 'uninformed',
		title: 'Uninformed Search',
		topic: 'Breadth-first, depth-first, iterative deepening, and uniform-cost search',
		chapter: 'Section 3.4',
		slides: 46
	},
	informed: {
		id: 'informed',
		title: 'Informed Search',
		topic: 'Heuristics, greedy best-first search, and A*',
		chapter: 'Sections 3.5–3.6',
		slides: 44
	},
	adversarial: {
		id: 'adversarial',
		title: 'Games and Adversarial Search',
		topic: 'Game trees, minimax, alpha-beta pruning, and evaluation functions',
		chapter: 'Chapter 5',
		slides: 28
	},
	csp: {
		id: 'csp',
		title: 'Constraint Satisfaction Problems',
		topic: 'CSP formulation, backtracking search, ordering heuristics, forward checking, and AC-3',
		chapter: 'Chapter 6',
		slides: 61
	},
	'csp-pm': {
		id: 'csp-pm',
		title: 'CSPs and Arc Consistency',
		topic: 'Constraint networks, domain and arc consistency, and domain splitting',
		chapter: 'Poole & Mackworth, Lecture 4.1',
		slides: 18
	},
	probability: {
		id: 'probability',
		title: 'Probability Review',
		topic: 'Random variables, joint, marginal, and conditional distributions, and independence',
		chapter: 'Chapter 13',
		slides: 30
	},
	'bayes-inference': {
		id: 'bayes-inference',
		title: 'Bayesian Inference and Naïve Bayes',
		topic: 'Bayes’ rule, worked Bayes problems, and the naïve Bayes model',
		chapter: 'Chapter 13',
		slides: 32
	},
	'bayes-nets': {
		id: 'bayes-nets',
		title: 'Bayesian Networks',
		topic: 'Network structure, conditional independence, CPTs, and parameter counts',
		chapter: 'Chapter 13',
		slides: 38
	},
	'ml-intro': {
		id: 'ml-intro',
		title: 'Machine Learning',
		topic: 'Supervised learning, classifiers, generalization, and evaluation',
		slides: 47
	},
	'decision-trees': {
		id: 'decision-trees',
		title: 'Decision Trees',
		topic: 'Tree structure, ID3, entropy and information gain, overfitting, and pruning',
		slides: 98
	},
	ensembles: {
		id: 'ensembles',
		title: 'Ensemble Methods',
		topic: 'Why ensembles work, bagging, boosting, and random forests',
		slides: 47
	},
	clustering: {
		id: 'clustering',
		title: 'Clustering',
		topic: 'Unsupervised learning, k-means, and hierarchical clustering',
		slides: 52
	},
	'neural-nets': {
		id: 'neural-nets',
		title: 'Neural Networks',
		topic: 'Neurons, multilayer networks, softmax, and gradient descent',
		slides: 23
	},
	llm: {
		id: 'llm',
		title: 'Large Language Models',
		topic: 'Next-token prediction, tokens, attention, decoding, and fine-tuning',
		slides: 67
	},
	rl: {
		id: 'rl',
		title: 'Reinforcement Learning',
		topic: 'MDPs, value iteration, Q-learning, exploration, and RL for language models',
		slides: 66
	}
};

/** Decks in lecture order. */
export const deckOrder: DeckId[] = [
	'intro',
	'agents',
	'search',
	'uninformed',
	'informed',
	'adversarial',
	'csp',
	'csp-pm',
	'probability',
	'bayes-inference',
	'bayes-nets',
	'ml-intro',
	'decision-trees',
	'ensembles',
	'clustering',
	'neural-nets',
	'llm',
	'rl'
];

export interface Citation {
	deck: DeckId;
	/** A single slide (8) or an inclusive range ([17, 19]). */
	slide?: number | readonly [number, number];
}

/** "Uninformed Search · slide 4", "Rational Agents · slides 6–8". */
export function formatCitation(c: Citation): string {
	const title = decks[c.deck].title;
	if (c.slide === undefined) return title;
	if (typeof c.slide === 'number') return `${title} · slide ${c.slide}`;
	return `${title} · slides ${c.slide[0]}–${c.slide[1]}`;
}
