import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'rlhf',
	title: 'Reinforcement learning for language models',
	summary:
		'Maps state, action, policy, episode and reward onto an LLM writing an answer, and computes the reward model’s σ(r(A) − r(B)), the RLHF objective reward − β·KL, baselines and advantages, PPO’s clipped objective, GRPO group advantages and the DPO loss with the slides’ numbers.',
	topic: 'rl',
	order: 20,
	cites: [
		{ deck: 'rl', slide: [36, 39] },
		{ deck: 'rl', slide: [41, 53] },
		{ deck: 'rl', slide: [64, 66] }
	],
	keywords: [
		'RLHF',
		'reinforcement learning from human feedback',
		'reward model',
		'Bradley–Terry',
		'human preferences',
		'KL penalty',
		'reference model',
		'reward hacking',
		'sycophancy',
		"Goodhart's law",
		'policy gradient',
		'REINFORCE',
		'baseline',
		'advantage',
		'actor-critic',
		'PPO',
		'proximal policy optimization',
		'clipping',
		'GRPO',
		'group relative policy optimization',
		'DPO',
		'direct preference optimization',
		'RLAIF',
		'Constitutional AI',
		'RLVR',
		'verifiable rewards',
		'reasoning models',
		'LLM'
	]
};
