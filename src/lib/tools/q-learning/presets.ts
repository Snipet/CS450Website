/**
 * Presets of the Q-learning tool: the corridor of Reinforcement Learning slide 32, the 4×3
 * world learned from experience (slides 31, 33, 62), and the slot machines of slide 30.
 */
import type { Preset } from '$lib/components/ui/types';
import { FOUR_BY_THREE_TEXT, SLIDE_MACHINES } from '$lib/theory/rl';
import type { QToolState } from './state';

export type QPanel = 'run' | 'bandit';

export interface QScenario {
	panel: QPanel;
	patch: Partial<QToolState>;
}

const CORRIDOR: Partial<QToolState> = {
	problem: 'corridor',
	corridorSquares: 3,
	corridorGoal: 10,
	corridorGamma: 0.9,
	rule: 'q-learning',
	alpha: 0.5,
	schedule: 'constant',
	seed: 1,
	step: 0
};

const GRID: Partial<QToolState> = {
	problem: 'grid',
	world: FOUR_BY_THREE_TEXT,
	stepReward: -0.04,
	gamma: 1,
	forward: 0.8,
	rule: 'q-learning',
	behavior: 'epsilon-greedy',
	alpha: 0.1,
	schedule: 'constant',
	step: 0
};

const run = (patch: Partial<QToolState>): QScenario => ({ panel: 'run', patch });

const G_CORRIDOR = 'The corridor';
const G_GRID = 'The 4×3 world';
const G_BANDIT = 'Exploration vs. exploitation';

export const Q_PRESETS: readonly Preset<QScenario>[] = [
	{
		id: 'slide-32',
		group: G_CORRIDOR,
		label: 'Q-learning by hand: same corridor',
		description:
			'α = 0.5, γ = 0.9, all Q start at 0; each episode starts at A and walks Right to the Goal. The first six updates are slide 32’s rows: Q(C, Right) = 4.5, then Q(B, Right) = 2.025 and Q(C, Right) = 6.75; A first learns in episode 3 (0.91).',
		cite: { deck: 'rl', slide: 32 },
		value: run({ ...CORRIDOR, behavior: 'right', episodes: 3, square: 'C' })
	},
	{
		id: 'corridor-many',
		group: G_CORRIDOR,
		label: 'The corridor, many episodes',
		description:
			'Walking Right 60 times: Q(C, Right) → 9, Q(B, Right) → 8.1, Q(A, Right) → 7.29, the numbers value iteration found, reached gradually.',
		cite: { deck: 'rl', slide: [20, 32] },
		value: run({ ...CORRIDOR, behavior: 'right', episodes: 60, step: 1_000_000, square: 'A' })
	},
	{
		id: 'corridor-explore',
		group: G_CORRIDOR,
		label: 'The corridor with ε-greedy moves',
		description:
			'Ties broken at random and ε = 0.2: the agent also tries Left. Left values converge lower (Q(C, Left) → 7.29, Q(B, Left) → 6.56), so the greedy policy picks Right.',
		cite: { deck: 'rl', slide: 32 },
		value: run({
			...CORRIDOR,
			behavior: 'epsilon-greedy',
			epsilon: 0.2,
			episodes: 200,
			step: 1_000_000,
			square: 'B'
		})
	},
	{
		id: 'grid-learn',
		group: G_GRID,
		label: 'Q-learning on the 4×3 world',
		description:
			'The agent does not know the slip model or the rewards; it acts ε-greedily (ε = 0.1) with α = 0.1 for 500 episodes. With this seed its greedy policy ends up equal to value iteration’s.',
		cite: { deck: 'rl', slide: [31, 33] },
		value: run({ ...GRID, epsilon: 0.1, episodes: 500, seed: 3, step: 1_000_000, square: '(1,1)' })
	},
	{
		id: 'grid-early',
		group: G_GRID,
		label: 'After 20 episodes',
		description:
			'Early episodes mostly wander. The arrows are only good where the agent has been; rarely visited squares still have almost no data.',
		cite: { deck: 'rl', slide: 33 },
		value: run({ ...GRID, epsilon: 0.2, episodes: 20, seed: 1, step: 1_000_000, square: '(4,1)' })
	},
	{
		id: 'grid-visits',
		group: G_GRID,
		label: 'Decaying α = 1/N(s, a)',
		description:
			'Each update moves Q(s, a) toward the average of all its targets so far; with enough exploration the values approach Q*.',
		cite: { deck: 'rl', slide: 31 },
		value: run({
			...GRID,
			schedule: 'visits',
			alpha: 1,
			epsilon: 0.3,
			episodes: 2000,
			seed: 3,
			step: 1_000_000,
			square: '(1,1)'
		})
	},
	{
		id: 'grid-sarsa',
		group: G_GRID,
		label: 'SARSA on the 4×3 world',
		description:
			'The target uses the action actually taken next, Q(s′, a′), instead of the max: on-policy, it learns the value of what it does, exploration included.',
		cite: { deck: 'rl', slide: 62 },
		value: run({
			...GRID,
			rule: 'sarsa',
			epsilon: 0.2,
			episodes: 500,
			seed: 1,
			step: 1_000_000,
			square: '(3,1)'
		})
	},
	{
		id: 'bandit',
		group: G_BANDIT,
		label: 'Three slot machines',
		description:
			'A: avg 0.40 over 20 plays, B: 0.55 over 3, C: 0.30 over 2. Exploit plays B; ε-greedy with ε = 0.1 plays B with probability 0.933 and A or C with 0.033 each.',
		cite: { deck: 'rl', slide: 30 },
		value: {
			panel: 'bandit',
			patch: {
				averages: SLIDE_MACHINES.map((m) => m.average),
				plays: SLIDE_MACHINES.map((m) => m.plays),
				chances: SLIDE_MACHINES.map((m) => m.average),
				banditEpsilon: 0.1,
				banditPlays: 100,
				banditSeed: 1
			}
		}
	},
	{
		id: 'bandit-never',
		group: G_BANDIT,
		label: 'Never exploring',
		description:
			'The same estimates, but suppose C really pays 0.7 (a variation, not from the slides). With ε = 0 the agent keeps playing B and never finds out; compare ε = 0.1.',
		cite: { deck: 'rl', slide: 30 },
		value: {
			panel: 'bandit',
			patch: {
				averages: SLIDE_MACHINES.map((m) => m.average),
				plays: SLIDE_MACHINES.map((m) => m.plays),
				chances: [0.4, 0.5, 0.7],
				banditEpsilon: 0,
				banditPlays: 200,
				banditSeed: 1
			}
		}
	}
];

export const presetById = (id: string): Preset<QScenario> | undefined =>
	Q_PRESETS.find((p) => p.id === id);

const IGNORED = new Set<keyof QToolState>(['step', 'square']);

/** Whether the state shows a preset: every field it sets (but the step and square) is equal. */
export function showsPreset(state: QToolState, preset: Preset<QScenario>): boolean {
	return (Object.entries(preset.value.patch) as [keyof QToolState, unknown][]).every(([key, v]) => {
		if (IGNORED.has(key)) return true;
		// The ε of a run that always walks Right does not matter.
		if (key === 'epsilon' && state.behavior === 'right' && state.problem === 'corridor')
			return true;
		return JSON.stringify(state[key]) === JSON.stringify(v);
	});
}

/** `loaded` while the state still shows it, else the first run preset, else a bandit preset. */
export function matchPreset(
	state: QToolState,
	loaded: string | null = null
): Preset<QScenario> | undefined {
	const last = loaded ? presetById(loaded) : undefined;
	if (last && showsPreset(state, last)) return last;
	const matches = Q_PRESETS.filter((p) => showsPreset(state, p));
	return matches.find((p) => p.value.panel === 'run') ?? matches[0];
}

export function applyPreset(base: QToolState, preset: Preset<QScenario>): QToolState {
	return { ...base, ...structuredClone(preset.value.patch) };
}
