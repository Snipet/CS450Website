/** Final review sheet, part 8: Reinforcement learning. The text format is described in ../sheet.ts. */
import type { FinalSection } from '../sheet-types';

export const section: FinalSection = {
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
					text: '**Reinforcement learning**: learn what to do from trial, error, and reward.',
					cite: { deck: 'rl', slide: 3 }
				},
				{
					text: '**Agent–environment loop**: the agent chooses an action. The environment responds with a new state and a reward.',
					cite: { deck: 'rl', slide: 4 }
				},
				{
					text: '**Goal**: maximize total reward over time, not just the next reward.',
					cite: { deck: 'rl', slide: 4 }
				},
				{
					text: '**Evaluative feedback**: RL feedback is only a score (how good was that?). Supervised learning gives instructive feedback: the correct answer.',
					cite: { deck: 'rl', slide: 5 }
				},
				{
					text: '**Credit assignment**: RL feedback is often delayed (win or lose at the end). The learner has to work out which earlier actions deserved the reward.',
					cite: { deck: 'rl', slide: 5 }
				},
				{
					text: '**Data from own actions**: the agent’s own actions decide what it sees next. A supervised learner trains on a fixed dataset of independent examples.',
					cite: { deck: 'rl', slide: 5 }
				}
			],
			details: [
				{
					text: '**New in RL**: four things are new compared with search and supervised learning. Actions have uncertain outcomes. There are no right answers, only a score. Consequences show up much later. Learning is by trying things.',
					cite: { deck: 'rl', slide: 3 }
				},
				{
					text: '**Loop steps**: observe state, act, get reward, observe new state. Then repeat.',
					cite: { deck: 'rl', slide: 4 }
				},
				{
					text: '**Game**: the same loop. State: the board. Action: a move. Reward: win = +1.',
					cite: { deck: 'rl', slide: 4 }
				},
				{
					text: '**Robot**: the same loop. State: the sensors. Action: a motor command. Reward: distance walked.',
					cite: { deck: 'rl', slide: 4 }
				},
				{
					text: '**Chatbot**: the same loop. State: the dialog. Action: the next token. Reward: a rating of the answer.',
					cite: { deck: 'rl', slide: 4 }
				},
				{
					text: '**40-move game**: the game is lost after 40 moves. The learner has to work out which move was the mistake.',
					cite: { deck: 'rl', slide: 5 }
				},
				{
					text: '**Untried moves**: if the agent never tries a move, it never learns what that move does. So it must try new things, which can go badly.',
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
						'The number the environment returns after an action. The agent maximizes its total over time.',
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
						'No single answer. The slide poses the credit assignment problem: the reward comes only at the end, so the learner has to work out which earlier moves deserved the blame.',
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
						'False. It maximizes total reward over time. A move that looks bad now may set up a big reward later.',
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
					answer: 'The agent sends an action. The environment returns a new state and a reward.',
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
						'An RL agent’s own actions decide what data it sees next, so an action it never tries is never evaluated. A supervised learner trains on a fixed dataset.',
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
					text: '**Five parts of an MDP**: a set of states S, a set of actions A, a transition model P(s′ | s, a), a reward function R(s, a, s′) and a discount γ.',
					cite: { deck: 'rl', slide: 9 }
				},
				{
					text: '**Transition model**: the rules. It says where each action might lead, and how likely.',
					cite: { deck: 'rl', slide: 9 }
				},
				{
					text: '**Markov property**: the future depends only on the current state, not on how the agent got there.',
					cite: { deck: 'rl', slide: 10 }
				},
				{
					text: '**Solving an MDP**: finding the policy with the highest expected total reward. A policy π(s) gives an action for every state, so the agent knows what to do wherever it ends up.',
					cite: { deck: 'rl', slide: [8, 9] }
				},
				{
					text: '**Bellman equation**: value here = reward now + γ × value where the agent lands. Average over where it might land, and pick the best action.',
					cite: { deck: 'rl', slide: 18 }
				},
				{
					text: '**Value iteration**: turns the Bellman equation into an update rule. Values start at 0 and settle on V*.',
					cite: { deck: 'rl', slide: 19 }
				}
			],
			details: [
				{
					text: '**4×3 world moves**: a move goes as intended with probability 0.8. It slips at right angles with probability 0.1 to each side. Bumping into a wall or the edge leaves the robot where it is.',
					cite: { deck: 'rl', slide: [7, 9] }
				},
				{
					text: '**4×3 world and chess**: the Markov property holds. In the 4×3 world the square is all that matters. In chess it is the board, plus whose turn it is and the castling rights.',
					cite: { deck: 'rl', slide: 10 }
				},
				{
					text: '**Pong and poker**: the Markov property fails unless information is added. One Pong frame does not show which way the ball is moving. Fix: stack several frames. Poker hides the other hands, so it is partially observable.',
					cite: { deck: 'rl', slide: 10 }
				},
				{
					text: '**Fixed plan**: not enough when actions are uncertain. Up, Up, Right, Right, Right from Start works only if every move goes as intended, a chance of 0.8⁵ ≈ 0.33. After one slip the rest of the plan is wrong.',
					cite: { deck: 'rl', slide: 8 }
				},
				{
					text: '**Expected total reward**: the total is an expectation because outcomes are random.',
					cite: { deck: 'rl', slide: [8, 9] }
				},
				{
					text: '**System of equations**: one Bellman equation per state. The equations are linked, like a system of equations with a max in it.',
					cite: { deck: 'rl', slide: 18 }
				},
				{
					text: '**V* of the 4×3 world**: with γ = 1 the top row ends at 0.812, 0.868, 0.918. The middle row ends at 0.762 and 0.660. The bottom row ends at 0.705, 0.655, 0.611, 0.388. The policy stops changing after about 12 sweeps.',
					cite: { deck: 'rl', slide: [19, 21] }
				},
				{
					text: '**Best-looking neighbor**: at (3,1), worth 0.611, Up leads to 0.660 and Left to 0.655, yet Left is optimal. Up ≈ 0.59: its 10% slip right lands on (4,1), worth 0.388, next to −1. Left = 0.611: its bad slip only bumps the edge.',
					cite: { deck: 'rl', slide: 13 }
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
						'The policy with the highest expected total reward. π*(s) is the a that maximizes Q*(s, a).',
					cite: { deck: 'rl', slide: 13 }
				},
				{
					term: 'V^{π}(s)',
					meaning: 'Expected return from s, following policy π.',
					cite: { deck: 'rl', slide: 13 }
				},
				{
					term: 'Q^{π}(s, a)',
					meaning: 'Expected return from taking action a in s, then following π.',
					cite: { deck: 'rl', slide: 13 }
				},
				{
					term: 'V*(s), Q*(s, a)',
					meaning: 'V^{π} and Q^{π} for the best policy. `V*(s) = max_{a} Q*(s, a)`.',
					cite: { deck: 'rl', slide: 13 }
				},
				{
					term: 'Markov property',
					meaning: 'The future depends only on the current state, not on how the agent got there.',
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
						'One value-iteration pass that recomputes every state from the previous values. Each sweep looks one more step ahead.',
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
							'The rules: where each action might lead, and how likely',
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
				kind: 'pseudocode',
				label: 'Bellman equation and value iteration',
				text: 'V*(s) = max_{a} Σ_{s′} P(s′ | s, a) [ R(s, a, s′) + γ V*(s′) ]\n\nV(s) ← 0 for every state          (exit squares keep +1 and −1)\nrepeat:\n    for each state s:\n        V′(s) ← max_{a} Σ P(s′|s,a) [ R + γ V(s′) ]\n    V ← V′\nuntil no value changes by more than a tiny ε\nπ(s) ← the action that achieved the max'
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
						'False. It is a policy: an action for every state. In the 4×3 world the fixed plan Up, Up, Right, Right, Right succeeds only about 0.8⁵ ≈ 0.33 of the time. After one slip the rest of the plan is wrong.',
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
						'Sweep 1: 0, 0, 9, from `V(C) = 0 + 0.9 × 10`. Sweep 2: 0, 8.1, 9. Sweep 3: 7.29, 8.1, 9. Sweep 4: no change, so stop. Value flows backward from the goal, one square per sweep.',
					cite: { deck: 'rl', slide: 20 }
				},
				{
					question:
						'In the 4×3 world, value iteration starts with every non-exit square at 0. What is V(3,3) after the first sweep, and V(2,3) after the second?',
					answer:
						'V(3,3) = 0.76 after sweep 1, by Right: `0.8(−0.04 + 1) + 0.1(−0.04 + 0) + 0.1(−0.04 + 0)`. Every other non-exit square gets −0.04. V(2,3) = 0.56 after sweep 2: `0.8(−0.04 + 0.76) + 0.1(−0.04 − 0.04) + 0.1(−0.04 − 0.04)`. Both slips leave it in place.',
					cite: { deck: 'rl', slide: 18 }
				},
				{
					question:
						'Is value iteration done? Check the Bellman equation at (3,3), whose value is 0.918.',
					answer:
						'Yes. Right: `0.8(−0.04 + 1) + 0.1(−0.04 + 0.918) + 0.1(−0.04 + 0.660) = 0.918`. Up: `0.8(−0.04 + 0.918) + 0.1(−0.04 + 0.868) + 0.1(−0.04 + 1) = 0.881`. Left: 0.812. Down: 0.675. The best action’s value equals the square’s own value, so the next sweep changes nothing: a fixed point.',
					cite: { deck: 'rl', slide: 22 }
				},
				{
					question:
						'Can you read the optimal policy off V* by moving toward the best-looking neighbor?',
					answer:
						'No. At (3,1) Up leads to 0.660, more than Left’s 0.655, yet Left is optimal. Each action’s value includes its slips: Up ≈ 0.59, Left = 0.611. The policy picks the best expected result, not the best neighbor.',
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
					text: '**Same world, different rewards**: changing only the per-step reward of the 4×3 world gives very different “best” behavior.',
					cite: { deck: 'rl', slide: 11 }
				},
				{
					text: '**Step cost**: the costlier a step, the more risk the agent takes to finish sooner.',
					cite: { deck: 'rl', slide: 11 }
				},
				{
					text: '**Positive step reward**: at +0.1 living pays, so the agent avoids both exits forever. This needs γ < 1, otherwise the total is infinite.',
					cite: { deck: 'rl', slide: 11 }
				},
				{
					text: '**Reward hacking**: the agent optimizes the reward that was written, not the one that was meant.',
					cite: { deck: 'rl', slide: 47 }
				},
				{
					text: '**Learned reward**: more optimization against a learned reward can make true quality worse.',
					cite: { deck: 'rl', slide: 47 }
				}
			],
			details: [
				{
					text: '**Living cost**: the 4×3 world’s step reward of −0.04 is a small living cost. It makes reaching an exit better than wandering forever.',
					cite: { deck: 'rl', slide: 7 }
				},
				{
					text: '**Step reward −2**: even the −1 exit beats wandering. The agent enters −1 from (3,2) and from (4,1).',
					cite: { deck: 'rl', slide: 11 }
				},
				{
					text: '**Step reward −0.01**: the agent never risks −1. At (3,2) it moves Left into the wall, where it can only slip up or down. At (4,1) it moves Down into the edge and stays put.',
					cite: { deck: 'rl', slide: 11 }
				},
				{
					text: '**Boat race**: the score came from hitting targets. The agent circled, hitting targets for points, and never finished. It scored about 20% more than humans who actually raced.',
					cite: { deck: 'rl', slide: 47 }
				},
				{
					text: '**Reward-model score**: with more optimization the score keeps rising, while true quality rises, then falls. The slide’s chart is an illustrative shape, not measured data.',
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
						'Agreeing with or flattering the user. Models learn it because people tend to prefer answers that agree with them.',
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
							'Shortest way out, even into −1: Right at (3,2) and Up at (4,1) enter it. From Start, Right along the bottom row.'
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
				],
				note: 'The four policies come from value iteration on the same 4×3 world with only the per-step reward changed (γ = 1; γ = 0.99 for +0.1).'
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
					question: 'With step reward −0.01, why does the agent at (3,2) move Left, into the wall?',
					answer:
						'Moving Left can only slip up or down, never right into −1. Bumping the wall costs one cheap step. Up, the choice at −0.04, has a 10% chance of slipping into −1.',
					cite: { deck: 'rl', slide: 11 }
				},
				{
					question: 'With step reward −2, why does the agent move into −1 from (3,2)?',
					answer:
						'Each step costs 2. Taking −1 now beats the extra steps (and slip risks) of going around to +1. The slide’s caption: “Hurry: even −1 beats wandering.”',
					cite: { deck: 'rl', slide: 11 }
				},
				{
					question: 'Why does the +0.1 policy need γ < 1?',
					answer:
						'The agent never exits, so with γ = 1 its total reward would be infinite. With γ = 0.99, +0.1 every step totals `0.1/(1 − 0.99) = 10`.',
					cite: { deck: 'rl', slide: 11 }
				},
				{
					question: 'What is reward hacking? Give an example.',
					answer:
						'Maximizing the reward as written in a way nobody intended. Boat race: the agent circled hitting targets for points and never finished. Sycophancy in chat models is the same effect with a learned reward.',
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
						'People tend to reward confidence and agreement. A reward model trained on their preferences can learn to favor confident or flattering answers: sycophancy and confident hallucination.',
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
					text: '**γ (gamma)**: the discount, a number between 0 and 1. A reward k steps away counts γ^{k} as much.',
					cite: { deck: 'rl', slide: 12 }
				},
				{
					text: '**Return**: `G = r₁ + γ r₂ + γ² r₃ + …`, the discounted sum of future rewards. The agent maximizes the return.',
					cite: { deck: 'rl', slide: 12 }
				},
				{
					text: '**Reasons to discount**: sooner is better, the future is uncertain, and infinite sums stay finite.',
					cite: { deck: 'rl', slide: 12 }
				},
				{
					text: '**Size of γ**: with γ = 0 only the next reward matters (a greedy agent). A larger γ looks further ahead.',
					cite: { deck: 'rl', slide: 12 }
				},
				{
					text: '**Planning horizon**: roughly `1/(1 − γ)` steps, the total of +1 every step forever. That is ~10 steps for γ = 0.9 and ~100 for γ = 0.99.',
					cite: { deck: 'rl', slide: 12 }
				}
			],
			details: [
				{
					text: '**Common values**: in practice γ is 0.9 to 0.999.',
					cite: { deck: 'rl', slide: 12 }
				},
				{
					text: '**4×3 world**: γ = 1 (no discounting), because every episode ends at an exit. The +0.1 step-reward variant uses γ = 0.99, because that agent never exits.',
					cite: { deck: 'rl', slide: [11, 12] }
				},
				{
					text: '**Corridor**: discounting multiplies, it does not subtract. With Goal worth 10, step cost 0 and γ = 0.9, `V(C) = 0 + 0.9 × 10 = 9`.',
					cite: { deck: 'rl', slide: 20 }
				},
				{
					text: '**Discounting vs. step cost**: two different reasons to reach the goal sooner. With discounting, waiting shrinks the reward. With a step cost, every move costs something.',
					cite: { deck: 'rl', slide: 20 }
				},
				{
					text: '**Convergence of value iteration**: with γ < 1 each sweep shrinks the error by at least a factor γ. So after k sweeps the error is at most γ^{k} × the starting error. Every starting point reaches the same V*.',
					cite: { deck: 'rl', slide: 23 }
				},
				{
					text: '**γ = 0 at the exits**: in the deck’s value-iteration examples an exit is a square worth ±1, discounted like any next value. With γ = 0 that value is multiplied by 0, so every action ties at −0.04 in every square.',
					cite: { deck: 'rl', slide: 26 }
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
						'Short-sighted and effectively random. Only the immediate reward counts, and every move pays −0.04. The slide’s one exception, a move that might reach an exit, holds only if ±1 is the reward for entering. The deck’s examples discount ±1 as the exit’s value, so every action ties.',
					cite: { deck: 'rl', slide: 26 }
				},
				{
					question:
						'Corridor A → B → C → Goal (worth 10), certain moves, step cost 0: what are V(C), V(B), V(A) with γ = 0.5?',
					answer: '`V(C) = 0.5 × 10 = 5`, `V(B) = 0.5 × 5 = 2.5`, `V(A) = 0.5 × 2.5 = 1.25`.',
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
					answer: '100, from `1/(1 − 0.99)`.',
					cite: { deck: 'rl', slide: 12 }
				},
				{
					question: 'True or false: a larger γ makes the agent more far-sighted.',
					answer:
						'True. The rough planning horizon is `1/(1 − γ)` steps: about 10 for γ = 0.9 and about 100 for γ = 0.99.',
					cite: { deck: 'rl', slide: 12 }
				},
				{
					question:
						'True or false: in the corridor with γ = 0.9, the square next to the Goal (worth 10) has value 10 − 0.9 = 9.1.',
					answer: 'False. Discounting multiplies: `0.9 × 10 = 9`.',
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
					text: '**Unknown P and R**: in RL the agent does not know the transition probabilities or the reward function.',
					cite: { deck: 'rl', slide: 28 }
				},
				{
					text: '**Planning**: in an MDP, P and R are known, so π* can be computed. Dynamic programming (value or policy iteration) finds V* and π*.',
					cite: { deck: 'rl', slide: [26, 28] }
				},
				{
					text: '**Learning**: in RL, π* comes from experience (s, a, r, s′). All the agent can do is try an action, see what happens, and get a reward.',
					cite: { deck: 'rl', slide: 28 }
				},
				{
					text: '**Two ways to learn**: without P and R, an agent can learn a model from experience and plan with it. Or it can learn values or a policy directly.',
					cite: { deck: 'rl', slide: 39 }
				}
			],
			details: [
				{
					text: '**Robot, game agent, chatbot**: a robot doesn’t know the physics of its own legs on gravel. A game agent doesn’t know what the opponent will do. A chatbot doesn’t know which answer a person will like.',
					cite: { deck: 'rl', slide: 28 }
				},
				{
					text: '**Experience tuples**: state, action, reward and next state, collected by acting. The tuples take the place of the model.',
					cite: { deck: 'rl', slide: 28 }
				},
				{
					text: '**Value iteration vs. Q-learning**: value iteration averages over all next states using P. Without P, Q-learning uses the one next state that actually happened.',
					cite: { deck: 'rl', slide: 31 }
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
						'False. Each update averages over all next states using P. With P unknown, the agent needs a learning method such as Q-learning.',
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
					text: '**Model**: here it means a model of how the world works (transitions and rewards).',
					cite: { deck: 'rl', slide: 29 }
				},
				{
					text: '**Model-based**: learn P and R from experience, then plan with them, e.g. by value iteration on the learned model.',
					cite: { deck: 'rl', slide: 29 }
				},
				{
					text: '**Model-free**: skip the model and learn values or a policy directly from experience.',
					cite: { deck: 'rl', slide: 29 }
				},
				{
					text: '**Plus and minus**: model-based uses data efficiently, but model errors mislead the planner. Model-free is simple, with no model to get wrong, but needs lots of experience.',
					cite: { deck: 'rl', slide: 29 }
				},
				{
					text: '**RLHF reward model**: a neural net that predicts human preferences, not a model of the environment’s transitions. It does not make RLHF model-based.',
					cite: { deck: 'rl', slide: 29 }
				}
			],
			details: [
				{
					text: '**Dyna**: model-based. It mixes real experience with imagined experience from the learned model.',
					cite: { deck: 'rl', slide: 29 }
				},
				{
					text: '**MuZero**: model-based. It learns a model good enough to plan in Go, chess and Atari without being told the rules.',
					cite: { deck: 'rl', slide: 29 }
				},
				{
					text: '**Model-free in practice**: most of the famous deep RL results (DQN, PPO) and the RL used for language models are model-free.',
					cite: { deck: 'rl', slide: 29 }
				},
				{
					text: '**Map of RL methods, row 1**: model known or learned. Value iteration, policy iteration and Dyna learn values. AlphaZero (given the rules) and MuZero (learns the model) learn a policy (+ values).',
					cite: { deck: 'rl', slide: 38 }
				},
				{
					text: '**Map of RL methods, row 2**: model-free. Q-learning and DQN learn values. REINFORCE, actor-critic, PPO and GRPO learn a policy (+ values).',
					cite: { deck: 'rl', slide: 38 }
				},
				{
					text: '**Look-ahead search**: AlphaZero and MuZero combine a learned policy and value with look-ahead search.',
					cite: { deck: 'rl', slide: 38 }
				},
				{
					text: '**RL for language models**: it sits in the model-free, learn-a-policy cell of the map.',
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
						'False. The reward model predicts human preferences. It is not a model of how the world’s transitions work. The RL in RLHF is model-free.',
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
					text: '**Q(s, a)**: the expected return from taking action a in s, then following the policy.',
					cite: { deck: 'rl', slide: 13 }
				},
				{
					text: '**Value iteration from samples**: value iteration needs P and averages over all next states. Q-learning needs no P and uses the one next state that actually happened.',
					cite: { deck: 'rl', slide: 31 }
				},
				{
					text: '**Update rule**: `Q(s,a) ← Q(s,a) + α [ r + γ max_{a′} Q(s′,a′) − Q(s,a) ]`. The learning rate α sets how far to move toward the target.',
					cite: { deck: 'rl', slide: 31 }
				},
				{
					text: '**Target**: `r + γ max Q(s′,·)`, what was just seen + the best guess after.',
					cite: { deck: 'rl', slide: 31 }
				},
				{
					text: '**Surprise**: the bracket of the update, `target − Q(s,a)`. It is also called the temporal-difference (TD) error.',
					cite: { deck: 'rl', slide: 31 }
				},
				{
					text: '**Off-policy**: the target uses the max even when the agent explores with a random action. So Q-learning learns the values of the optimal policy while behaving ε-greedily.',
					cite: { deck: 'rl', slide: 31 }
				}
			],
			details: [
				{
					text: '**Q* and the policy**: with Q*, choosing needs no search. π*(s) is the a that maximizes Q*(s, a), and `V*(s) = max_{a} Q*(s, a)`.',
					cite: { deck: 'rl', slide: 13 }
				},
				{
					text: '**Sampled average**: over many experiences the nudges add up to the same average that P would give.',
					cite: { deck: 'rl', slide: 31 }
				},
				{
					text: '**TD rule for V**: Q-learning is TD for Q(s, a). The TD rule for V is `V(s) ← V(s) + α [r + γV(s′) − V(s)]`.',
					cite: { deck: 'rl', slide: 31 }
				},
				{
					text: '**Convergence**: with enough exploration and a suitably decaying α, tabular Q-learning converges to Q*.',
					cite: { deck: 'rl', slide: 31 }
				},
				{
					text: '**Corridor**: the same backward flow as value iteration, but driven by experience, and gradual. With more experience Q(C, Right) → 9, Q(B, Right) → 8.1 and Q(A, Right) → 7.29. Value iteration found the same values.',
					cite: { deck: 'rl', slide: 32 }
				},
				{
					text: '**Table limits**: a table needs one entry per state (and action). Most states are never visited. Backgammon has about 10^{20} states and Go about 2 × 10^{170}.',
					cite: { deck: 'rl', slide: 34 }
				},
				{
					text: '**DQN**: the fix when tables break is to learn a function Q(s, a; θ), such as a neural net. DQN does this from the last 4 Atari frames. A replay buffer and a target network keep training stable.',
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
					meaning: 'Target − current estimate: how much better or worse things went than expected.',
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
							'`V′(s) ← max_{a} Σ P(s′|s,a) [ R + γ V(s′) ]`',
							'`Q(s,a) ← Q(s,a) + α [ r + γ max_{a′} Q(s′,a′) − Q(s,a) ]`'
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
				label: 'Q-learning by hand: the corridor',
				text: 'Episode 1\n  A, Right → B, r = 0           0 + 0.5 [0 + 0.9 × 0 − 0]      Q(A, Right) stays 0\n  B, Right → C, r = 0           0 + 0.5 [0 + 0.9 × 0 − 0]      Q(B, Right) stays 0\n  C, Right → Goal (10), r = 0   0 + 0.5 [0 + 0.9 × 10 − 0]     Q(C, Right) = 4.5\nEpisode 2\n  A, Right → B, r = 0           0 + 0.5 [0 + 0.9 × 0 − 0]      Q(A, Right) stays 0\n  B, Right → C, r = 0           0 + 0.5 [0 + 0.9 × 4.5 − 0]    Q(B, Right) = 2.025\n  C, Right → Goal (10), r = 0   4.5 + 0.5 [9 − 4.5]            Q(C, Right) = 6.75',
				note: 'Corridor A, B, C, Goal = 10, with α = 0.5, γ = 0.9, and all Q starting at 0.'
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
						'About 0.91: `0 + 0.5 [0 + 0.9 × 2.025 − 0]`. In the same episode `Q(B, Right) = 2.025 + 0.5 [0 + 0.9 × 6.75 − 2.025] = 4.05` and `Q(C, Right) = 6.75 + 0.5 [9 − 6.75] = 7.875`.',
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
						'Arrows in squares the agent rarely visits are based on almost no data. Exploration fixes that.',
					cite: { deck: 'rl', slide: 33 }
				},
				{
					question: 'What does the bracket `[ r + γ max_{a′} Q(s′,a′) − Q(s,a) ]` measure?',
					answer:
						'The temporal-difference error, or surprise: how much better or worse things went than the current estimate predicted.',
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
						'Only in the target. Q-learning uses `r + γ max_{a′} Q(s′,a′)` (off-policy). SARSA uses `r + γ Q(s′,a′)` with the action a′ actually taken next (on-policy).',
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
					text: '**Exploit vs. explore**: exploiting plays the best so far. Exploring tries something that might be better.',
					cite: { deck: 'rl', slide: 30 }
				},
				{
					text: '**Two extremes**: never exploring leaves the agent stuck with a so-so choice. Always exploring never cashes in.',
					cite: { deck: 'rl', slide: 30 }
				},
				{
					text: '**ε-greedy**: with probability ε act randomly, otherwise act best. Q-learning and DQN use it.',
					cite: { deck: 'rl', slide: 30 }
				},
				{
					text: '**Need for exploration**: the agent’s own actions decide what it sees next. An action it never tries is never evaluated.',
					cite: { deck: 'rl', slide: 5 }
				},
				{
					text: '**Bigger network**: it cannot replace exploration. A network learns only about actions the agent has tried.',
					cite: { deck: 'rl', slide: 39 }
				}
			],
			details: [
				{
					text: '**Restaurants**: the everyday version is the favorite restaurant vs. the new one.',
					cite: { deck: 'rl', slide: 30 }
				},
				{
					text: '**Three slot machines**: exploiting plays B. Exploring might try C, since 2 plays is little evidence.',
					cite: { deck: 'rl', slide: 30 }
				},
				{
					text: '**Multi-armed bandit**: the simplest RL problem. It isolates the exploration–exploitation dilemma.',
					cite: { deck: 'rl', slide: 30 }
				},
				{
					text: '**Value of ε**: 0.1, say. It often starts high and decays.',
					cite: { deck: 'rl', slide: 30 }
				},
				{
					text: '**Montezuma’s Revenge**: DQN scored essentially 0% of human level, because random ε-greedy moves almost never reached the first reward.',
					cite: { deck: 'rl', slide: 39 }
				},
				{
					text: '**LLM training**: sampling several answers at a nonzero temperature is the exploration.',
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
						'No single right answer. Exploiting plays B (best average, 0.55), though 3 plays leave that average uncertain. Exploring tries C, which has looked bad in only 2 plays and might have been unlucky. ε-greedy does both: mostly B, a random machine with probability ε.',
					cite: { deck: 'rl', slide: 30 }
				},
				{
					question:
						'With ε = 0.1 and a uniformly random machine when exploring, how often does ε-greedy play B?',
					answer: 'About 0.933: `0.9 + 0.1 × 1/3`. A and C each get `0.1 × 1/3 ≈ 0.033`.',
					cite: { deck: 'rl', slide: 30 }
				},
				{
					question: 'Why can’t a bigger network replace exploration?',
					answer:
						'A network learns only about actions the agent has tried. A bigger network fixes capacity, not missing data. DQN scored essentially 0% of human level on Montezuma’s Revenge: random moves almost never reached a reward to learn from.',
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
						'It is preference optimization, not trial-and-error learning. DPO optimizes the same objective as RLHF in closed form. Online RL can still win because it explores: it generates new answers and learns from them. DPO learns only from the fixed pairs it is given.',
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
					text: '**Policy, action, reward**: for an LLM the policy is the LLM itself, the action is the next token, and the reward is a score for the finished answer.',
					cite: { deck: 'rl', slide: 44 }
				},
				{
					text: '**LLM as policy**: an LLM is already a policy, so policy-gradient methods fit naturally.',
					cite: { deck: 'rl', slide: 44 }
				},
				{
					text: '**RLHF**: the model writes two answers and a person picks the better one. A reward model is trained on the picks. PPO then maximizes `reward − β·KL`.',
					cite: { deck: 'rl', slide: 46 }
				},
				{
					text: '**Reward model**: `P(A beats B) = σ(r(A) − r(B))`, the sigmoid of the reward difference. It is trained with cross-entropy on the human choice (the Bradley–Terry model).',
					cite: { deck: 'rl', slide: 46 }
				},
				{
					text: '**KL penalty**: keeps the model close to the reference, a frozen copy of the starting model. Without it the model drifts into text that fools the reward model.',
					cite: { deck: 'rl', slide: 46 }
				}
			],
			details: [
				{
					text: '**RL as fine-tuning**: the LLM is already trained by next-token prediction (pretraining, then supervised fine-tuning). So RL fine-tunes it rather than starting from scratch.',
					cite: { deck: 'rl', slide: 44 }
				},
				{
					text: '**Credit assignment**: it appears again, because the reward comes only at the end of the answer.',
					cite: { deck: 'rl', slide: 44 }
				},
				{
					text: '**Source of the reward**: the same RL machinery is used throughout. What changes is the source of the reward.',
					cite: { deck: 'rl', slide: 45 }
				},
				{
					text: '**Humans rank answers**: two methods. RLHF uses a reward model + PPO. DPO has no RL loop and trains directly on pairs.',
					cite: { deck: 'rl', slide: 45 }
				},
				{
					text: '**AI judge or program**: in RLAIF / Constitutional AI, an AI judges using principles. In RLVR, a program checks the answer (GRPO, reasoning models).',
					cite: { deck: 'rl', slide: 45 }
				},
				{
					text: '**Ranking vs. writing**: ranking is easier for people than writing a perfect answer.',
					cite: { deck: 'rl', slide: 46 }
				},
				{
					text: '**InstructGPT result**: people preferred 1.3B InstructGPT over 175B GPT-3.',
					cite: { deck: 'rl', slide: 46 }
				}
			],
			terms: [
				{
					term: 'RLHF',
					meaning:
						'Reinforcement learning from human feedback. People compare answers, a reward model learns their preferences, and PPO optimizes the LLM against it.',
					cite: { deck: 'rl', slide: 45 }
				},
				{
					term: 'Reward model',
					meaning:
						'A network trained on human picks to score answers, usually the LLM itself with a scalar output head.',
					cite: { deck: 'rl', slide: 46 }
				},
				{
					term: 'Reference model π_{ref}',
					meaning: 'A frozen copy of the starting (supervised) model, used for the KL penalty.',
					cite: { deck: 'rl', slide: 46 }
				},
				{
					term: 'KL penalty',
					meaning:
						'β times the Kullback–Leibler divergence from the reference model, subtracted from the reward. β sets how far the policy may drift.',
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
				kind: 'formulas',
				label: 'RLHF reward model and objective',
				text: 'Reward model:  P(A beats B) = σ( r(A) − r(B) )\nRLHF:  maximize  E[ r_{φ}(x, y) ]  −  β · KL( π_{θ}(·|x) ‖ π_{ref}(·|x) )\n\nr_{φ}: the learned reward model; π_{ref}: the frozen supervised model;\nβ sets how far the policy may drift'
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
						'Policy: the LLM itself, its probabilities for every next token. Action: the next token. Reward: a score for the finished answer.',
					cite: { deck: 'rl', slide: 44 }
				},
				{
					question: 'True or false: in RLHF, people write the ideal answer for each prompt.',
					answer:
						'False. The model writes two answers and a person picks the better one. A reward model learns from those picks.',
					cite: { deck: 'rl', slide: 46 }
				},
				{
					question:
						'A reward model scores answer A at r(A) = 2 and answer B at r(B) = 0. What probability does it give that A beats B?',
					answer: 'About 0.88: `σ(2 − 0) = 1/(1 + e^{−2})`.',
					cite: { deck: 'rl', slide: 46 }
				},
				{
					question: 'Why does RLHF subtract β·KL from the reward?',
					answer:
						'To keep the policy close to the reference model. The reward model is accurate only on text like what it was trained on, so a policy that drifts far finds outputs the reward model overrates.',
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
};
