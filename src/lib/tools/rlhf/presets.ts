/**
 * Presets of the RLHF tool: the examples of Reinforcement Learning Part 3 (and the
 * advantage examples of slides 37–39) with the numbers the slides use. Where a slide gives
 * only a formula, the preset says so and its numbers are examples.
 */
import type { Preset } from '$lib/components/ui/types';
import type { RlhfState } from './state';

export type RlhfPanel = 'episode' | 'rlhf' | 'hacking' | 'advantage' | 'ppo' | 'grpo' | 'dpo';

export interface RlhfScenario {
	panel: RlhfPanel;
	patch: Partial<RlhfState>;
}

const G_ADVANTAGE = 'Baselines and advantage';
const G_PPO = 'PPO';
const G_GRPO = 'GRPO';
const G_PREFS = 'Rewards from preferences';

export const RLHF_PRESETS: readonly Preset<RlhfScenario>[] = [
	{
		id: 'llm-episode',
		group: G_PREFS,
		label: 'An LLM as a policy: one episode',
		description:
			'State: the prompt plus the text so far. Action: the next token. Episode: one complete answer. Reward: a score for the finished answer, here from a checker (1 = correct).',
		cite: { deck: 'rl', slide: 44 },
		value: { panel: 'episode', patch: { step: 0 } }
	},
	{
		id: 'reward-model',
		group: G_PREFS,
		label: 'Reward model: P(A beats B)',
		description:
			'P(A beats B) = σ(r(A) − r(B)). With r(A) = 1.5 and r(B) = 0.5 (example scores; the slide gives the formula), P = σ(1) ≈ 0.731.',
		cite: { deck: 'rl', slide: 46 },
		value: { panel: 'rlhf', patch: { rA: 1.5, rB: 0.5, pick: 'A' } }
	},
	{
		id: 'kl-penalty',
		group: G_PREFS,
		label: 'PPO objective: reward − β·KL',
		description:
			'The policy is paid the reward-model score minus β times its KL divergence from the reference model (example numbers).',
		cite: { deck: 'rl', slide: [46, 65] },
		value: { panel: 'rlhf', patch: { reward: 2, kl: 0.5, beta: 0.1 } }
	},
	{
		id: 'over-optimization',
		group: G_PREFS,
		label: 'Optimizing too hard',
		description:
			'The slide’s illustrative curves: the reward-model score keeps rising while true quality peaks and falls.',
		cite: { deck: 'rl', slide: 47 },
		value: { panel: 'hacking', patch: { pressure: 8 } }
	},
	{
		id: 'dpo-start',
		group: G_PREFS,
		label: 'DPO: before training',
		description:
			'With the policy still equal to the reference, both implicit rewards are 0, σ(0) = 0.5 and the loss is log 2 ≈ 0.693 (example log-probabilities).',
		cite: { deck: 'rl', slide: 66 },
		value: {
			panel: 'dpo',
			patch: {
				dpoBeta: 0.1,
				chosenPolicy: -14,
				chosenRef: -14,
				rejectedPolicy: -13,
				rejectedRef: -13
			}
		}
	},
	{
		id: 'curve',
		group: G_ADVANTAGE,
		label: 'Grading on a curve: b = 90',
		description:
			'Every episode scores 80–100. With baseline 90, an 85 episode pushes its actions down by 5; a 95 episode pushes them up by 5.',
		cite: { deck: 'rl', slide: 37 },
		value: { panel: 'advantage', patch: { G: 85, b: 90 } }
	},
	{
		id: 'baseline-10',
		group: G_ADVANTAGE,
		label: 'Baseline 10, return 7',
		description:
			'Advantage 7 − 10 = −3: the action becomes less likely even though its reward was positive, because it was worse than usual.',
		cite: { deck: 'rl', slide: 39 },
		value: { panel: 'advantage', patch: { G: 7, b: 10 } }
	},
	{
		id: 'critic-a1',
		group: G_ADVANTAGE,
		label: 'Actor-critic: action a1',
		description:
			'γ = 1 and the critic says V(s) = 5. a1 gets r = 1 and lands where V(s′) = 6: A = 1 + 6 − 5 = +2, more likely.',
		cite: { deck: 'rl', slide: 37 },
		value: { panel: 'advantage', patch: { r: 1, gamma: 1, vNext: 6, v: 5 } }
	},
	{
		id: 'critic-a2',
		group: G_ADVANTAGE,
		label: 'Actor-critic: action a2',
		description:
			'a2 gets r = 0 and lands where V(s′) = 3: A = 0 + 3 − 5 = −2, less likely. Plain REINFORCE would push both up.',
		cite: { deck: 'rl', slide: 37 },
		value: { panel: 'advantage', patch: { r: 0, gamma: 1, vNext: 3, v: 5 } }
	},
	{
		id: 'ppo-good',
		group: G_PPO,
		label: 'Good action (advantage +1)',
		description:
			'Raise its probability, but no credit past 1.2× (ε = 0.2): at ratio 1.5 the objective is flat at 1.2.',
		cite: { deck: 'rl', slide: 42 },
		value: { panel: 'ppo', patch: { advantage: 1, epsilon: 0.2, ratio: 1.5 } }
	},
	{
		id: 'ppo-bad',
		group: G_PPO,
		label: 'Bad action (advantage −1)',
		description:
			'Lower its probability, but no credit past 0.8×: at ratio 0.6 the objective is flat at −0.8.',
		cite: { deck: 'rl', slide: 42 },
		value: { panel: 'ppo', patch: { advantage: -1, epsilon: 0.2, ratio: 0.6 } }
	},
	{
		id: 'grpo',
		group: G_GRPO,
		label: 'Eight answers to 3x + 5 = 20',
		description:
			'Scores 1 0 1 1 0 1 0 1: group average 0.625; correct answers +0.375 (more likely), wrong ones −0.625 (less likely), before dividing by the spread.',
		cite: { deck: 'rl', slide: 52 },
		value: { panel: 'grpo', patch: { scores: '10110101', spread: 'population' } }
	},
	{
		id: 'grpo-all-right',
		group: G_GRPO,
		label: 'All 8 right',
		description: 'Every advantage is 0: nothing to learn from this problem.',
		cite: { deck: 'rl', slide: 52 },
		value: { panel: 'grpo', patch: { scores: '11111111', spread: 'population' } }
	}
];

export const presetById = (id: string): Preset<RlhfScenario> | undefined =>
	RLHF_PRESETS.find((p) => p.id === id);

export function showsPreset(state: RlhfState, preset: Preset<RlhfScenario>): boolean {
	return (Object.entries(preset.value.patch) as [keyof RlhfState, unknown][]).every(
		([key, v]) => key === 'step' || state[key] === v
	);
}

/** `loaded` while the state still shows it, else null (most presets touch one panel). */
export function matchPreset(
	state: RlhfState,
	loaded: string | null
): Preset<RlhfScenario> | undefined {
	const last = loaded ? presetById(loaded) : undefined;
	return last && showsPreset(state, last) ? last : undefined;
}

export function applyPreset(base: RlhfState, preset: Preset<RlhfScenario>): RlhfState {
	return { ...base, ...preset.value.patch };
}
