/**
 * Statements, tables and questions from Reinforcement Learning (slides 3–5 and Part 2,
 * slides 27–39 and 62) shown on the Q-learning tool, each with its slide.
 */
import type { Citation } from '$lib/lectures';

/** The agent–environment loop table (slide 4). */
export const LOOP_TABLE = {
	cite: { deck: 'rl', slide: 4 } as Citation,
	columns: ['State', 'Action', 'Reward'],
	rows: [
		['Game', 'Board', 'Move', 'Win = +1'],
		['Robot', 'Sensors', 'Motor command', 'Distance walked'],
		['Chatbot', 'Dialog', 'Next token', 'Rating of answer']
	]
} as const;

/** How RL differs from supervised learning (slide 5). */
export const SUPERVISED_TABLE = {
	cite: { deck: 'rl', slide: 5 } as Citation,
	columns: ['Supervised learning', 'Reinforcement learning'],
	rows: [
		['Feedback', 'The correct answer', 'Only a score: how good was that?'],
		['Timing', 'Immediate, per example', 'Often delayed (win or lose at the end)'],
		['Data', 'Fixed dataset, examples independent', 'Agent’s own actions decide what it sees next'],
		['Risk', 'A bad prediction is just an error', 'Must try new things, which can go badly']
	]
} as const;

/** Model-based vs. model-free (slide 29). */
export const MODEL_COLUMNS = [
	{
		title: 'Model-based',
		points: [
			'Learn P and R from experience, then plan with them (e.g. value iteration)',
			'Examples: Dyna, MuZero',
			'Plus: uses data efficiently',
			'Minus: model errors mislead the planner'
		]
	},
	{
		title: 'Model-free',
		points: [
			'Skip the model: learn values or a policy directly from experience',
			'Examples: Q-learning, DQN, policy gradients, PPO',
			'Plus: simple, no model to get wrong',
			'Minus: needs lots of experience'
		]
	}
] as const;

/** A map of RL methods (slide 38). */
export const METHOD_MAP = {
	cite: { deck: 'rl', slide: 38 } as Citation,
	columns: ['Learn values', 'Learn a policy (+ values)'],
	rows: [
		[
			'Model known or learned',
			'Value iteration, policy iteration, Dyna',
			'AlphaZero (given the rules), MuZero (learns the model)'
		],
		['Model-free', 'Q-learning, DQN', 'REINFORCE, actor-critic, PPO, GRPO']
	]
} as const;

export interface NoteSection {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
	preset?: { id: string; label: string };
}

export const NOTES: readonly NoteSection[] = [
	{
		id: 'q-learning',
		title: 'Q-learning: value iteration from samples',
		cite: { deck: 'rl', slide: 31 },
		points: [
			'Value iteration (needs P) averages over all next states using P; Q-learning (no P needed) uses the ONE next state that actually happened.',
			'Q(s,a) ← Q(s,a) + α [ r + γ maxₐ′ Q(s′,a′) − Q(s,a) ]: α, the learning rate, is how far to move toward the target r + γ max Q(s′,·); [target − Q(s,a)] is the surprise (temporal-difference error).',
			'Temporal-difference (TD) learning: nudge a guess toward reward + the next guess. Q-learning is TD for Q(s, a).'
		],
		preset: { id: 'slide-32', label: 'Q-learning by hand: same corridor' }
	},
	{
		id: 'sarsa',
		title: 'Q-learning and SARSA',
		cite: { deck: 'rl', slide: 62 },
		points: [
			'Q-learning is the sampled version of the Q* equation (off-policy: uses the max).',
			'SARSA: Q(s,a) ← Q(s,a) + α [ r + γ Q(s′,a′) − Q(s,a) ] uses the action a′ actually taken next (on-policy: learns the value of what it does).'
		],
		preset: { id: 'grid-sarsa', label: 'SARSA on the 4×3 world' }
	},
	{
		id: 'explore',
		title: 'Exploration vs. exploitation',
		cite: { deck: 'rl', slide: 30 },
		points: [
			'Exploit: play the best so far. Explore: try what might be better; a few plays are little evidence.',
			'ε-greedy: with probability ε act randomly, otherwise act best.',
			'Never exploring: stuck with a so-so choice. Always exploring: never cash in.'
		],
		preset: { id: 'bandit', label: 'Three slot machines' }
	},
	{
		id: 'tables',
		title: 'When tables break',
		cite: { deck: 'rl', slide: 34 },
		points: [
			'A table needs one entry per state (and action): 11 states in the 4×3 world, about 10²⁰ in backgammon, about 2 × 10¹⁷⁰ in Go (19×19); Atari from pixels: too many to count.',
			'Most states are never visited even once. Fix: learn a function Q(s, a; θ), such as a neural net, so similar states get similar values (generalization).'
		]
	},
	{
		id: 'dqn',
		title: 'Deep Q-networks (DQN)',
		cite: { deck: 'rl', slide: 35 },
		points: [
			'Last 4 frames (pixels) → convolutional neural net → one Q value per joystick action → pick the max (ε-greedy).',
			'One network, one set of settings, 49 games; learned from pixels and the score, nothing else.',
			'Two tricks that made it stable: a replay buffer (train on shuffled old experiences) and a target network (a slowly updated copy computes targets).'
		]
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
		id: 'credit',
		question: 'You lost the game after 40 moves. Which move was the mistake?',
		cite: { deck: 'rl', slide: 5 },
		answer:
			'The reward came only at the end, so the agent must work out which moves deserved the blame: the credit assignment problem.'
	},
	{
		id: 'which-machine',
		question: 'Three slot machines. You’ve tried each a few times. Which do you play next?',
		cite: { deck: 'rl', slide: 30 },
		answer:
			'Exploit: B, the best average so far (0.55). Explore: C might be great; 2 plays is little evidence. ε-greedy mixes the two: with ε = 0.1, B is played with probability 0.9 + 0.1/3 ≈ 0.933.',
		preset: { id: 'bandit', label: 'Three slot machines' }
	},
	{
		id: 'wrong-arrows',
		question: 'Why are some arrows still wrong after many episodes?',
		cite: { deck: 'rl', slide: 33 },
		answer:
			'Arrows in squares the agent rarely visits are based on almost no data. Exploration is what fixes that.',
		preset: { id: 'grid-early', label: 'After 20 episodes' }
	},
	{
		id: 'bigger-network',
		question: 'Why can’t a bigger network replace exploration?',
		cite: { deck: 'rl', slide: 39 },
		answer:
			'A network can only learn about actions the agent has tried. A bigger network fixes capacity, not missing data: in the DQN paper the agent scored about 0% of human level on Montezuma’s Revenge, where random moves almost never reach the first reward.'
	},
	{
		id: 'rules',
		question:
			'Value iteration needs the rules. Name a real problem where we know them, and one where we don’t.',
		cite: { deck: 'rl', slide: 55 },
		answer:
			'Known: board games, inventory with known demand, the 4×3 world. Unknown: driving, robotics, recommending to people.'
	}
];
