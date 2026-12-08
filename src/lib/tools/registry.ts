import type { Topic, ToolMeta } from './types';

/**
 * Each tool registers itself by adding `src/lib/tools/catalog/<slug>.ts` that
 * exports `const tool: ToolMeta`. No shared file needs editing.
 */
const modules = import.meta.glob<{ tool: ToolMeta }>('./catalog/*.ts', { eager: true });

export const tools: ToolMeta[] = Object.values(modules)
	.map((m) => m.tool)
	.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

export function toolBySlug(slug: string): ToolMeta | undefined {
	return tools.find((t) => t.slug === slug);
}

/**
 * Topics in course order. `chapter` names the textbook part a lecture deck
 * covers; topics without lectures yet leave it out.
 */
export const topics: { id: Topic; title: string; blurb: string; chapter?: string }[] = [
	{
		id: 'intro',
		title: 'Introduction',
		blurb: 'Definitions of AI, the Turing test, and AI history',
		chapter: 'Chapter 1'
	},
	{
		id: 'lisp',
		title: 'Lisp',
		blurb: 'Reading and writing basic Lisp functions'
	},
	{
		id: 'agents',
		title: 'Rational agents',
		blurb: 'Agents, PEAS, and environment types',
		chapter: 'Chapter 2'
	},
	{
		id: 'search',
		title: 'Solving problems by searching',
		blurb: 'State spaces, tree search, and uninformed strategies',
		chapter: 'Chapter 3'
	},
	{
		id: 'informed',
		title: 'Informed search',
		blurb: 'Heuristics, greedy best-first search, and A*',
		chapter: 'Sections 3.5–3.6'
	},
	{
		id: 'games',
		title: 'Games and adversarial search',
		blurb: 'Game trees, minimax, and alpha-beta pruning',
		chapter: 'Chapter 5'
	},
	{
		id: 'csp',
		title: 'Constraint satisfaction',
		blurb: 'Variables, domains, and constraints; arc consistency and backtracking search',
		chapter: 'Chapter 6'
	},
	{
		id: 'planning',
		title: 'Classical planning',
		blurb: 'Actions with preconditions and effects'
	},
	{
		id: 'bayes',
		title: 'Probabilistic reasoning',
		blurb: 'Probability, Bayes’ rule, naïve Bayes, and Bayesian networks',
		chapter: 'Chapter 13'
	},
	{
		id: 'ml',
		title: 'Machine learning',
		blurb: 'Supervised and unsupervised learning, evaluation, overfitting, and clustering'
	},
	{
		id: 'trees',
		title: 'Decision trees and ensembles',
		blurb: 'ID3, entropy and information gain, pruning, bagging, boosting, and random forests'
	},
	{
		id: 'neural',
		title: 'Neural networks',
		blurb: 'Neurons, multilayer networks, softmax, and gradient descent'
	},
	{
		id: 'llm',
		title: 'Large language models',
		blurb: 'Next-token prediction, tokens, attention, and decoding'
	},
	{
		id: 'mdp',
		title: 'Markov decision processes',
		blurb: 'States, actions, rewards, discounting, and value iteration'
	},
	{
		id: 'rl',
		title: 'Reinforcement learning',
		blurb: 'Q-learning, exploration, and reinforcement learning for language models'
	}
];

export function toolsForTopic(topic: Topic): ToolMeta[] {
	return tools.filter((t) => t.topic === topic);
}
