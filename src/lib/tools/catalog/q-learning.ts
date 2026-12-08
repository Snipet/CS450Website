import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'q-learning',
	title: 'Q-learning',
	summary:
		'Steps through Q-learning (and SARSA) one experience at a time on the corridor and the 4×3 world, with the update Q(s,a) ← Q(s,a) + α[r + γ max Q(s′,·) − Q(s,a)], ε-greedy exploration from a seeded random generator, and the learned policy next to value iteration’s; plus ε-greedy on three slot machines.',
	topic: 'rl',
	order: 10,
	cites: [
		{ deck: 'rl', slide: [3, 5] },
		{ deck: 'rl', slide: [27, 35] },
		{ deck: 'rl', slide: 38 },
		{ deck: 'rl', slide: 62 }
	],
	keywords: [
		'Q-learning',
		'reinforcement learning',
		'model-free',
		'model-based',
		'temporal difference',
		'TD error',
		'TD learning',
		'SARSA',
		'off-policy',
		'on-policy',
		'Q table',
		'learning rate',
		'alpha',
		'epsilon-greedy',
		'ε-greedy',
		'exploration',
		'exploitation',
		'multi-armed bandit',
		'slot machines',
		'agent–environment loop',
		'supervised learning',
		'credit assignment',
		'episode',
		'corridor',
		'4×3 world',
		'DQN'
	]
};
