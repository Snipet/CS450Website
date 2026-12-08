import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'mdp',
	title: 'Markov decision processes',
	summary:
		'Runs value iteration on the 4×3 grid world sweep by sweep with the Bellman backup of any square, evaluates and improves policies (policy iteration), shows how the step reward changes the optimal policy, and solves the corridor and game-show examples.',
	topic: 'mdp',
	order: 10,
	cites: [
		{ deck: 'rl', slide: [7, 14] },
		{ deck: 'rl', slide: [15, 24] },
		{ deck: 'rl', slide: 26 }
	],
	keywords: [
		'MDP',
		'Markov decision process',
		'Markov property',
		'4×3 world',
		'4x3 world',
		'grid world',
		'gridworld',
		'policy',
		'optimal policy',
		'value iteration',
		'policy iteration',
		'policy evaluation',
		'Bellman equation',
		'Bellman backup',
		'expectimax',
		'value function',
		'V*',
		'Q*',
		'discount',
		'gamma',
		'return',
		'step reward',
		'living cost',
		'transition model',
		'reward',
		'backward induction',
		'game show',
		'corridor',
		'dynamic programming'
	]
};
