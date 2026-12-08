/**
 * Practice drills for the final review's "Markov decision processes and reinforcement
 * learning" topics (Reinforcement Learning deck): a Bellman update of value iteration on a
 * grid world or the corridor, and Q-learning updates for a list of experiences with the
 * greedy and ε-greedy choice afterwards. Each drill is a component with no required props;
 * the metadata says what it asks.
 */

export interface DrillMeta {
	id: string;
	title: string;
	/** One line: what the drill asks. */
	description: string;
}

export const VALUE_ITERATION_DRILL: DrillMeta = {
	id: 'rl-value-iteration',
	title: 'Practice: a Bellman update in value iteration',
	description:
		'The values after k sweeps on a grid world with slips (or the slide 20 corridor): the expected value of each action at one square, the greedy action, and Vₖ₊₁ there (or the next row of the sweep table).'
};

export const Q_LEARNING_DRILL: DrillMeta = {
	id: 'rl-q-learning',
	title: 'Practice: Q-learning updates and ε-greedy',
	description:
		'A Q table and three experiences (s, a, r, s′) in the corridor or the 4×3 world: Q(s, a) after each update with α and γ, then the greedy action in a state and the probabilities ε-greedy gives its actions.'
};
