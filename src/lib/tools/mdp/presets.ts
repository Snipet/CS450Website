/**
 * Presets of the MDP tool: the 4×3 world and its variations from Reinforcement Learning
 * (slides 7–26), the corridor (slide 20) and the game show (slides 15–16). Each preset
 * sets some fields of the tool state; `panel` says which part of the page it is about.
 */
import type { Preset } from '$lib/components/ui/types';
import { FOUR_BY_THREE_TEXT } from '$lib/theory/rl';
import { LAST_STEP, SHORTCUT_POLICY, UP_POLICY, defaultMdpState, type MdpToolState } from './state';

export type MdpPanel = 'world' | 'corridor' | 'show' | 'discount';

export interface MdpScenario {
	panel: MdpPanel;
	/** The fields the preset sets; the others keep their values. */
	patch: Partial<MdpToolState>;
}

const d = defaultMdpState();
const WORLD = {
	world: FOUR_BY_THREE_TEXT,
	stepReward: -0.04,
	gamma: 1,
	forward: 0.8,
	algorithm: 'vi' as const
};

const world = (patch: Partial<MdpToolState>): MdpScenario => ({
	panel: 'world',
	patch: { ...WORLD, step: 0, ...patch }
});

const G_WORLD = 'The 4×3 world';
const G_REWARDS = 'Rewards shape behavior';
const G_POLICIES = 'Policies and policy iteration';
const G_OTHER = 'Corridor and game show';

export const MDP_PRESETS: readonly Preset<MdpScenario>[] = [
	{
		id: 'four-by-three',
		group: G_WORLD,
		label: 'Value iteration on the 4×3 world',
		description:
			'Step reward −0.04, γ = 1, 0.8 / 0.1 / 0.1. Values spread out from the exits one sweep at a time: (3,3) is 0.760 after 1 sweep; after 20 sweeps the values are V*.',
		cite: { deck: 'rl', slide: [19, 21] },
		value: world({ square: '(3,3)' })
	},
	{
		id: 'bellman-check',
		group: G_WORLD,
		label: 'Is it done? Bellman holds at (3,3)',
		description:
			'The converged values: at (3,3) Right is worth 0.8(−0.04 + 1) + 0.1(−0.04 + 0.918) + 0.1(−0.04 + 0.660) = 0.918, the square’s own value; Up 0.881, Left 0.812, Down 0.675.',
		cite: { deck: 'rl', slide: 22 },
		value: world({ step: LAST_STEP, square: '(3,3)' })
	},
	{
		id: 'best-neighbor',
		group: G_WORLD,
		label: 'Reading the policy off the values at (3,1)',
		description:
			'Up leads to 0.660, more than Left’s 0.655, yet the best action is Left (0.611 against Up’s 0.593): Up can slip right, next to −1.',
		cite: { deck: 'rl', slide: 13 },
		value: world({ step: LAST_STEP, square: '(3,1)' })
	},
	{
		id: 'no-slip',
		group: G_WORLD,
		label: 'Moves never slip',
		description:
			'Every move goes as intended: the shortest path. From Start, Up and Right tie; from (3,1) the policy goes Up past −1.',
		cite: { deck: 'rl', slide: 26 },
		value: world({ forward: 1, step: LAST_STEP, square: '(3,1)' })
	},
	{
		id: 'gamma-zero',
		group: G_WORLD,
		label: 'γ = 0',
		description:
			'Only the next reward counts. Exits enter a backup as γ × V(exit), so every action is worth −0.04 and all four tie in every square (the arrows show the first, Up).',
		cite: { deck: 'rl', slide: 26 },
		value: world({ gamma: 0, step: LAST_STEP, square: '(3,3)' })
	},
	{
		id: 'reward-hurry',
		group: G_REWARDS,
		label: 'Step reward −2: hurry',
		description:
			'Being alive is so costly that the agent heads for the nearest exit, even jumping into −1 from (3,2).',
		cite: { deck: 'rl', slide: 11 },
		value: world({ stepReward: -2, step: LAST_STEP, square: '(3,2)' })
	},
	{
		id: 'reward-standard',
		group: G_REWARDS,
		label: 'Step reward −0.04: the safe route',
		description: 'The standard policy: Up the left side and across the top.',
		cite: { deck: 'rl', slide: 11 },
		value: world({ step: LAST_STEP, square: '(1,1)' })
	},
	{
		id: 'reward-cautious',
		group: G_REWARDS,
		label: 'Step reward −0.01: never risk −1',
		description:
			'Steps are almost free: at (3,2) the agent moves Left into the wall (it can only slip up or down), and at (4,1) Down into the edge.',
		cite: { deck: 'rl', slide: 11 },
		value: world({ stepReward: -0.01, step: LAST_STEP, square: '(3,2)' })
	},
	{
		id: 'reward-living',
		group: G_REWARDS,
		label: 'Step reward +0.1, γ = 0.99: avoid both exits',
		description:
			'Living pays, so the agent stays away from both exits; this needs γ < 1. Every square is worth 0.1 / (1 − 0.99) = 10.',
		cite: { deck: 'rl', slide: 11 },
		value: world({ stepReward: 0.1, gamma: 0.99, step: LAST_STEP, square: '(3,3)' })
	},
	{
		id: 'shortcut',
		group: G_POLICIES,
		label: 'The shortcut, then policy iteration',
		description:
			'Along the bottom, up past −1: Start is worth 0.508 against 0.705 for the optimal policy. Improving switches Start to Up (0.673 > 0.508), then (2,1) and (3,1) to Left.',
		cite: { deck: 'rl', slide: [14, 24] },
		value: world({ algorithm: 'pi', policy: SHORTCUT_POLICY, square: '(1,1)' })
	},
	{
		id: 'up-everywhere',
		group: G_POLICIES,
		label: 'Up everywhere, Right along the top row',
		description:
			'Same values as V* on the top two rows; the bottom row gets 0.672, 0.353, 0.435, −0.885: at (4,1) Up walks into −1 most of the time.',
		cite: { deck: 'rl', slide: 13 },
		value: world({ algorithm: 'pi', policy: UP_POLICY, square: '(4,1)' })
	},
	{
		id: 'corridor',
		group: G_OTHER,
		label: 'Value iteration by hand: a corridor',
		description:
			'A, B, C, Goal = 10; moves certain, step cost 0, γ = 0.9: V(C) = 9 after sweep 1, V(B) = 8.1, V(A) = 7.29, done at sweep 4.',
		cite: { deck: 'rl', slide: 20 },
		value: {
			panel: 'corridor',
			patch: {
				corridorSquares: d.corridorSquares,
				corridorGoal: d.corridorGoal,
				corridorGamma: 0.9,
				corridorReward: 0
			}
		}
	},
	{
		id: 'corridor-half',
		group: G_OTHER,
		label: 'The corridor with γ = 0.5',
		description: 'The check on slide 20: V(C) = 5, V(B) = 2.5, V(A) = 1.25.',
		cite: { deck: 'rl', slide: 20 },
		value: {
			panel: 'corridor',
			patch: {
				corridorSquares: d.corridorSquares,
				corridorGoal: d.corridorGoal,
				corridorGamma: 0.5,
				corridorReward: 0
			}
		}
	},
	{
		id: 'game-show',
		group: G_OTHER,
		label: 'The game show',
		description:
			'Work backward: at Q4 quit ($11,100 > $6,110); Q3 go on ($5,550); Q2 $4,162.50; Q1 $3,746.25.',
		cite: { deck: 'rl', slide: [15, 16] },
		value: { panel: 'show', patch: { prizes: d.prizes, chances: d.chances } }
	},
	{
		id: 'discounting',
		group: G_OTHER,
		label: 'Discounting with γ = 0.9',
		description:
			'A reward 10 steps away is worth 0.9¹⁰ ≈ 0.35; +1 every step forever totals 1/(1 − γ) = 10.',
		cite: { deck: 'rl', slide: 12 },
		value: { panel: 'discount', patch: { discountGamma: 0.9, discountK: 10, rewards: '0, 0, 10' } }
	}
];

export const presetById = (id: string): Preset<MdpScenario> | undefined =>
	MDP_PRESETS.find((p) => p.id === id);

/** Fields that decide whether a preset is the one on screen (not the step or the square). */
const IGNORED = new Set<keyof MdpToolState>(['step', 'square']);

/** Whether the state shows a preset: every field it sets (but the step and square) is equal. */
export function showsPreset(state: MdpToolState, preset: Preset<MdpScenario>): boolean {
	return (Object.entries(preset.value.patch) as [keyof MdpToolState, unknown][]).every(
		([key, v]) => {
			if (IGNORED.has(key)) return true;
			if (key === 'policy' && state.algorithm !== 'pi') return true;
			return JSON.stringify(state[key]) === JSON.stringify(v);
		}
	);
}

/**
 * The preset to mark as loaded: `loaded` (the last preset opened) while the state still
 * shows it, otherwise the first world preset that matches, otherwise a panel preset.
 */
export function matchPreset(
	state: MdpToolState,
	loaded: string | null = null
): Preset<MdpScenario> | undefined {
	const last = loaded ? presetById(loaded) : undefined;
	if (last && showsPreset(state, last)) return last;
	const matches = MDP_PRESETS.filter((p) => showsPreset(state, p));
	return matches.find((p) => p.value.panel === 'world') ?? matches[0];
}

/** The state a preset opens: `base` with the preset's fields. */
export function applyPreset(base: MdpToolState, preset: Preset<MdpScenario>): MdpToolState {
	return { ...base, ...structuredClone(preset.value.patch) };
}
