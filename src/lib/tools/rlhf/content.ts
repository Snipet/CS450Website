/**
 * Tables, statements and questions from Reinforcement Learning Part 3 (slides 40–55) and
 * the backups (64–66) shown on the RLHF tool, each with its slide.
 */
import type { Citation } from '$lib/lectures';

/** RL ideas for an LLM (slide 44). */
export const LLM_TABLE: readonly [string, string][] = [
	['State', 'The prompt plus the text written so far'],
	['Action', 'The next token (tens of thousands of choices)'],
	['Policy', 'The LLM itself: probabilities for every next token'],
	['Episode', 'One complete answer'],
	['Reward', 'A score for the finished answer']
];

/** Where does the reward come from? (slide 45) */
export const REWARD_SOURCES: readonly {
	source: string;
	method: string;
	box: string;
	panel: string;
}[] = [
	{ source: 'Humans rank answers', method: 'RLHF', box: 'reward model + PPO', panel: 'rlhf-rlhf' },
	{
		source: 'Humans rank, no RL loop',
		method: 'DPO',
		box: 'train directly on pairs',
		panel: 'rlhf-dpo'
	},
	{
		source: 'AI judges, using principles',
		method: 'RLAIF / Constitutional AI',
		box: 'AI labels replace human labels',
		panel: 'rlhf-verifiable'
	},
	{
		source: 'A program checks the answer',
		method: 'RLVR',
		box: 'GRPO; reasoning models',
		panel: 'rlhf-grpo'
	}
];

/** PPO-RLHF vs. DPO (slide 49). */
export const DPO_TABLE: readonly [string, string, string][] = [
	['Models in memory', 'Policy, reference, reward, critic', 'Policy, reference'],
	['Samples new text in training?', 'Yes (online)', 'No (fixed pairs, offline)'],
	['Difficulty', 'Many settings to tune', 'About as easy as fine-tuning'],
	['Strength', 'Can keep exploring new answers', 'Cheap, stable, reproducible'],
	['Used in', 'InstructGPT', 'Llama 3, Tülu 3']
];

/** RLVR checkers (slide 51). */
export const RLVR_TABLE: readonly [string, string, string][] = [
	['Math', 'Final answer matches the key', '1 or 0'],
	['Code', 'Unit tests pass', '1 or 0'],
	['Instructions', '“Use exactly 3 bullet points”', '1 or 0']
];

export interface NoteSection {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
}

export const NOTES: readonly NoteSection[] = [
	{
		id: 'policy-gradient',
		title: 'Policy gradients',
		cite: { deck: 'rl', slide: [36, 37] },
		points: [
			'REINFORCE, in words: play an episode with the current policy; went well? make those actions more likely; went badly? make them less likely.',
			'Same as cross-entropy training, but each example is weighted by its return. An LLM is already a policy over tokens.',
			'Actor-critic = REINFORCE + TD learning: the actor plays (θ ← θ + α · A · ∇ log π(a | s)), the critic judges (nudge V(s) toward r + γV(s′)).'
		]
	},
	{
		id: 'blow-up',
		title: 'Why policy gradient updates blow up',
		cite: { deck: 'rl', slide: 41 },
		points: [
			'One big update step → the policy changes a lot → it collects worse experience → it learns from bad data.',
			'In supervised learning the data stays fixed; in RL the policy creates its own data. Small steps: safe but slow. Big steps: fast but can collapse and never recover.',
			'TRPO (2015) limits how much the policy may change each update; it works, but is complicated. Goal: take the biggest step that is still safe.'
		]
	},
	{
		id: 'ppo-practice',
		title: 'PPO in practice',
		cite: { deck: 'rl', slide: 43 },
		points: [
			'Simple: a few lines different from basic policy gradient; stable, and reuses each batch of experience several times; became the default policy-gradient method.',
			'Actor-critic: a critic network estimates V(s) for the advantage.',
			'Used for OpenAI Five (Dota 2, 2019), the hide-and-seek agents (2019), and InstructGPT / early ChatGPT (RLHF, 2022).'
		]
	},
	{
		id: 'rlaif',
		title: 'AI feedback: RLAIF and Constitutional AI',
		cite: { deck: 'rl', slide: 50 },
		points: [
			'People write principles → a model compares two answers → AI preference labels → reward model + RL.',
			'RLAIF matched RLHF on summarization and dialogue in published tests; cheaper and faster than human labels, and the principles are explicit.',
			'Catch: the AI judge’s blind spots become the reward’s blind spots.'
		]
	},
	{
		id: 'reasoning',
		title: 'What RLVR produced: reasoning models',
		cite: { deck: 'rl', slide: 53 },
		points: [
			'DeepSeek-R1-Zero: pure RL from a base model, rewarded only for correct, well-formatted answers. Its answers grew longer as training went on, and rechecking and backtracking appeared without being taught.',
			'DeepSeek-R1 adds a little supervised data first. Nobody wrote the reasoning strategies; RL found them because they earned reward.'
		]
	},
	{
		id: 'limits',
		title: 'Where it’s going, and the limits',
		cite: { deck: 'rl', slide: 54 },
		points: [
			'Active directions: agentic RL (rewards for finishing multi-step tasks with tools), process rewards (credit for each reasoning step), building training environments.',
			'Still hard: credit assignment over long tasks, reward hacking and specification gaming, rewards for tasks with no checker, lots of compute and experience.',
			'The hard part keeps being the same question: what exactly should we reward?'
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
		id: 'baseline',
		question: 'With a baseline of 10, what does a return of 7 do to that action?',
		cite: { deck: 'rl', slide: 39 },
		answer:
			'Advantage 7 − 10 = −3: the action becomes less likely even though its reward was positive, because it was worse than usual.',
		preset: { id: 'baseline-10', label: 'Baseline 10, return 7' }
	},
	{
		id: 'all-right',
		question: 'If all 8 answers are right (or all wrong), what does GRPO learn from the problem?',
		cite: { deck: 'rl', slide: 52 },
		answer:
			'Nothing: every score equals the group average, so every advantage is 0. Useful training problems are the ones the model sometimes gets right.',
		preset: { id: 'grpo-all-right', label: 'All 8 right' }
	},
	{
		id: 'confident',
		question:
			'Why might people prefer a confident wrong answer to a hedged right one? What does RLHF learn from that?',
		cite: { deck: 'rl', slide: 55 },
		answer:
			'People tend to reward confidence and agreement, so the reward model learns to favor confident or flattering answers, and the policy learns to give them: sycophancy and confident hallucination.'
	},
	{
		id: 'dpo-rl',
		question:
			'DPO skips RL entirely. Is it still “reinforcement learning”? Why might online RL still win?',
		cite: { deck: 'rl', slide: 55 },
		answer:
			'DPO optimizes the RLHF objective in closed form on fixed preference pairs, without trial and error. Online RL samples new answers as it trains, so it can keep exploring and improve beyond the fixed dataset.'
	},
	{
		id: 'unchecked',
		question:
			'RLVR only works where answers can be checked. Which important tasks can’t be checked?',
		cite: { deck: 'rl', slide: 55 },
		answer:
			'Writing, advice, summarizing a meeting, ethics questions, research ideas: tasks with no program that can mark the answer right or wrong.'
	}
];
