/**
 * Statements and questions from Reinforcement Learning (Part 1, slides 3–26) shown on the
 * MDP tool, each with its slide.
 */
import type { Citation } from '$lib/lectures';

export interface NoteSection {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
	/** A preset that shows the section. */
	preset?: { id: string; label: string };
}

export const NOTES: readonly NoteSection[] = [
	{
		id: 'mdp',
		title: 'The Markov decision process',
		cite: { deck: 'rl', slide: 9 },
		points: [
			'S: the states (11 squares in the 4×3 world). A: the actions (Up, Down, Left, Right).',
			'P(s′ | s, a): the transition model, the rules: where each action might take you, and how likely (0.8 / 0.1 / 0.1).',
			'R(s, a, s′): the reward (−0.04 per step; ±1 at exits). γ: the discount, how much the future counts.',
			'Solving an MDP = finding the policy with the highest expected total reward.'
		],
		preset: { id: 'four-by-three', label: 'Value iteration on the 4×3 world' }
	},
	{
		id: 'policy',
		title: 'Why a fixed plan isn’t enough',
		cite: { deck: 'rl', slide: 8 },
		points: [
			'Plan: Up, Up, Right, Right, Right. It works only if every move goes as intended: 0.8⁵ ≈ 0.33 (0.32776 with lucky slips).',
			'After one slip, the rest of the plan is wrong.',
			'Policy π(s): an action for every state, so the agent knows what to do wherever it ends up.'
		]
	},
	{
		id: 'markov',
		title: 'The Markov property',
		cite: { deck: 'rl', slide: 10 },
		points: [
			'The future depends only on the current state, not on how you got there.',
			'Holds: the 4×3 world (your square is all that matters); chess (the board, plus whose turn and castling rights).',
			'Fails unless you add information: one video frame of Pong (which way is the ball moving? stack several frames); poker (you can’t see the other hands: partially observable).'
		]
	},
	{
		id: 'values',
		title: 'Value functions',
		cite: { deck: 'rl', slide: 13 },
		points: [
			'Vπ(s): expected return from s, following policy π. Qπ(s, a): expected return if you take action a in s, then follow π.',
			'V*(s), Q*(s, a): the same for the best policy; V*(s) = maxₐ Q*(s, a), and π*(s) = the a that maximizes Q*(s, a).',
			'Vπ(s) ≤ V*(s) in every square (slide 14).'
		],
		preset: { id: 'shortcut', label: 'The shortcut, then policy iteration' }
	},
	{
		id: 'bellman',
		title: 'The Bellman equation',
		cite: { deck: 'rl', slide: [17, 18] },
		points: [
			'V*(s) = maxₐ Σₛ′ P(s′ | s, a) [ R(s, a, s′) + γ V*(s′) ]: value here = reward now + γ × value where you land, averaged, for the best action.',
			'As a game tree: a max node (you pick the action) over chance nodes (the world picks the outcome; take the average), like expectimax. The tree never ends, so we solve for V directly.',
			'One equation per state; the values are linked, like a system of equations with a max in it.'
		],
		preset: { id: 'bellman-check', label: 'Is it done? Bellman holds at (3,3)' }
	},
	{
		id: 'vi',
		title: 'Value iteration',
		cite: { deck: 'rl', slide: [19, 23] },
		points: [
			'Turn the Bellman equation into an update rule; each sweep looks one more step ahead. Cost per sweep: states × actions × next states.',
			'The policy stops changing after about 12 sweeps; values keep creeping toward V*.',
			'π(s) = the action with the best one-step lookahead. With γ < 1, each sweep shrinks the error by at least a factor γ, so the answer is V* no matter where you start.',
			'Stop when values change by less than ε; then the policy is (near-)optimal.'
		],
		preset: { id: 'four-by-three', label: 'Value iteration on the 4×3 world' }
	},
	{
		id: 'pi',
		title: 'Policy iteration',
		cite: { deck: 'rl', slide: 24 },
		points: [
			'1 Evaluate: compute V for the current policy. 2 Improve: switch each state to its best action. Repeat until the policy stops changing.',
			'Value iteration: one cheap sweep per step, many steps, ends with near-optimal values. Policy iteration: a full evaluation per step (more work), few steps (often a handful), ends with the exactly optimal policy.'
		],
		preset: { id: 'shortcut', label: 'The shortcut, then policy iteration' }
	},
	{
		id: 'rewards',
		title: 'Rewards shape behavior',
		cite: { deck: 'rl', slide: 11 },
		points: [
			'Same world, different rewards → very different “best” behavior.',
			'−2: hurry, even −1 beats wandering. −0.04: take the safe route. −0.01: very cautious, never risk −1. +0.1 (γ = 0.99): living pays, avoid both exits.'
		],
		preset: { id: 'reward-hurry', label: 'Step reward −2: hurry' }
	},
	{
		id: 'discount',
		title: 'Return and discounting',
		cite: { deck: 'rl', slide: 12 },
		points: [
			'Return: G = r₁ + γ r₂ + γ² r₃ + …, with γ between 0 and 1; a reward k steps away counts γᵏ as much.',
			'Why: sooner is better, the future is uncertain, and infinite sums stay finite. γ = 0: only the next reward matters.'
		],
		preset: { id: 'discounting', label: 'Discounting with γ = 0.9' }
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
		id: 'gamma-zero-agent',
		question: 'What does an agent with γ = 0 do?',
		cite: { deck: 'rl', slide: 12 },
		answer: 'It is greedy: it only cares about the immediate reward.'
	},
	{
		id: 'best-neighbor',
		question: 'Can you read the policy off the values by moving toward the best-looking neighbor?',
		cite: { deck: 'rl', slide: 13 },
		answer:
			'No. At (3,1), worth 0.611, Up leads to 0.660, which beats Left’s 0.655, yet the optimal policy goes Left. Up: −0.04 + 0.8 × 0.660 + 0.1 × 0.655 + 0.1 × 0.388 = 0.592 (0.593 from the unrounded values, as this tool shows); Left: −0.04 + 0.8 × 0.655 + 0.1 × 0.660 + 0.1 × 0.611 = 0.611. Up loses because its slip lands next to −1; each value already prices in the risks of the best move from that square.',
		preset: { id: 'best-neighbor', label: 'Reading the policy off the values at (3,1)' }
	},
	{
		id: 'q4',
		question: 'You reached Q4 with $11,100. Go for it?',
		cite: { deck: 'rl', slide: 15 },
		answer: 'Go on: 0.1 × $61,100 + 0.9 × $0 = $6,110. Quit: $11,100. So quit.',
		preset: { id: 'game-show', label: 'The game show' }
	},
	{
		id: 'corridor-half',
		question: 'Corridor: V(A) with γ = 0.5?',
		cite: { deck: 'rl', slide: 20 },
		answer:
			'V(C) = 0 + 0.5 × 10 = 5, V(B) = 0.5 × 5 = 2.5, V(A) = 0.5 × 2.5 = 1.25. Discounting multiplies (0.9 × 10 = 9); it does not subtract.',
		preset: { id: 'corridor-half', label: 'The corridor with γ = 0.5' }
	},
	{
		id: 'up-row',
		question: 'At (3,3), what is the Up row worth?',
		cite: { deck: 'rl', slide: 22 },
		answer:
			'0.8 × (−0.04 + 0.918) + 0.1 × (−0.04 + 0.868) + 0.1 × (−0.04 + 1) = 0.7024 + 0.0828 + 0.096 = 0.881: 0.8 stays (bumps the top edge), 0.1 slips left to (2,3), worth 0.868, and 0.1 slips right into +1. (The slide’s notes write 0.812, the value of (1,3), for the left slip; with it the sum would be 0.876.)',
		preset: { id: 'bellman-check', label: 'Is it done? Bellman holds at (3,3)' }
	},
	{
		id: 'gamma-zero-policy',
		question: 'What policy results with γ = 0?',
		cite: { deck: 'rl', slide: 26 },
		answer:
			'Only the immediate reward matters, so the agent is short-sighted. In this tool’s convention (the exit value enters as γ × V(exit), as in every slide example) every action is worth −0.04 in every square, so all actions tie. The slide’s notes add “except moves that might reach an exit”, which holds when the exit payoff is counted as a reward on the move into the exit.',
		preset: { id: 'gamma-zero', label: 'γ = 0' }
	},
	{
		id: 'no-slip',
		question: 'If moves never slipped, how would the 4×3 policy change?',
		cite: { deck: 'rl', slide: 26 },
		answer:
			'The risk of falling into −1 disappears, so the agent takes the shortest path: from Start, Up-Up-Right-Right-Right and Right-Right-Up-Up-Right are equally good, and from (3,1) it goes Up past −1 without fear.',
		preset: { id: 'no-slip', label: 'Moves never slip' }
	}
];

/** The four step rewards of slide 11 with the slide's captions and preset ids. */
export const REWARD_VARIANTS: readonly {
	stepReward: number;
	gamma: number;
	caption: string;
	preset: string;
}[] = [
	{ stepReward: -2, gamma: 1, caption: 'Hurry: even −1 beats wandering', preset: 'reward-hurry' },
	{
		stepReward: -0.04,
		gamma: 1,
		caption: 'Standard: take the safe route',
		preset: 'reward-standard'
	},
	{
		stepReward: -0.01,
		gamma: 1,
		caption: 'Very cautious: never risk −1',
		preset: 'reward-cautious'
	},
	{
		stepReward: 0.1,
		gamma: 0.99,
		caption: 'Living pays: avoid both exits',
		preset: 'reward-living'
	}
];
