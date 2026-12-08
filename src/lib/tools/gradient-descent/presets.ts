/**
 * Presets for the gradient-descent tool: the slide 14 example and other
 * learning rates on the same toy loss (slide 14: "too big overshoots, too
 * small crawls"; the numbers are computed here, the slide gives only the
 * α = 0.15 run), and mini-batch counts (slide 16, batches of 32–256).
 */
import type { Preset } from '$lib/components/ui/types';
import type { DescentScenario } from './state';

export interface DescentPreset extends Preset<Partial<DescentScenario>> {
	section: 'descent' | 'sgd';
}

const RATE = 'Learning rate on loss = w²';
const SGD = 'Batches and epochs';

const from = (alpha: number, steps: number) => ({ start: -2.5, alpha, steps });

export const DESCENT_PRESETS: readonly DescentPreset[] = [
	{
		id: 'slide-14',
		section: 'descent',
		group: RATE,
		label: 'The slide’s six dots: α = 0.15',
		description:
			'Start at w = −2.5 with α = 0.15: each step multiplies w by 0.7, giving −1.75, −1.225, −0.8575, −0.60025, −0.420175. Each step is smaller as the slope flattens.',
		cite: { deck: 'neural-nets', slide: 14 },
		value: from(0.15, 5)
	},
	{
		id: 'too-small',
		section: 'descent',
		group: RATE,
		label: 'Too small: α = 0.01',
		description:
			'Each step multiplies w by 0.98: after 20 steps w is still −1.67 and the loss 2.79. Too small crawls.',
		cite: { deck: 'neural-nets', slide: 14 },
		value: from(0.01, 20)
	},
	{
		id: 'one-step',
		section: 'descent',
		group: RATE,
		label: 'α = 0.5: one step',
		description: 'w ← w − 0.5 × 2w = 0: the first step lands exactly on the minimum.',
		cite: { deck: 'neural-nets', slide: 14 },
		value: from(0.5, 3)
	},
	{
		id: 'overshoot',
		section: 'descent',
		group: RATE,
		label: 'Overshooting: α = 0.9',
		description:
			'Each step multiplies w by −0.8: w jumps from −2.5 to 2, −1.6, 1.28, … across the minimum and back, still converging.',
		cite: { deck: 'neural-nets', slide: 14 },
		value: from(0.9, 10)
	},
	{
		id: 'bounce',
		section: 'descent',
		group: RATE,
		label: 'α = 1: bouncing',
		description: 'Each step multiplies w by −1: w jumps between −2.5 and 2.5 forever.',
		cite: { deck: 'neural-nets', slide: 14 },
		value: from(1, 6)
	},
	{
		id: 'diverge',
		section: 'descent',
		group: RATE,
		label: 'Too big: α = 1.1',
		description:
			'Each step multiplies w by −1.2: every overshoot lands farther out (−2.5 → 3, −3.6, 4.32, …) and the loss grows.',
		cite: { deck: 'neural-nets', slide: 14 },
		value: from(1.1, 10)
	},
	{
		id: 'batches-32',
		section: 'sgd',
		group: SGD,
		label: '1,000 examples, batches of 32',
		description:
			'⌈1000 / 32⌉ = 32 weight updates per epoch (31 full batches and one of 8); 10 epochs make 320 updates.',
		cite: { deck: 'neural-nets', slide: 16 },
		value: { examples: 1000, batch: 32, epochs: 10 }
	},
	{
		id: 'full-batch',
		section: 'sgd',
		group: SGD,
		label: 'All the data in one batch',
		description:
			'A batch of all 1,000 examples: one update per epoch, so 10 epochs make only 10 updates. Small random batches are noisy but cheap and fast.',
		cite: { deck: 'neural-nets', slide: 16 },
		value: { examples: 1000, batch: 1000, epochs: 10 }
	},
	{
		id: 'batches-256',
		section: 'sgd',
		group: SGD,
		label: '60,000 examples, batches of 256',
		description:
			'⌈60000 / 256⌉ = 235 updates per epoch (the last batch has 96 examples); 20 epochs make 4,700 updates.',
		cite: { deck: 'neural-nets', slide: 16 },
		value: { examples: 60_000, batch: 256, epochs: 20 }
	}
];

export function presetById(id: string | null | undefined): DescentPreset | undefined {
	return DESCENT_PRESETS.find((p) => p.id === id);
}

/** Whether the scenario has every value the preset sets. */
export function matchesPreset(p: DescentPreset, s: DescentScenario): boolean {
	return (Object.keys(p.value) as (keyof DescentScenario)[]).every((k) => p.value[k] === s[k]);
}

/** The first preset of the section that the scenario matches. */
export function matchSection(
	section: DescentPreset['section'],
	s: DescentScenario
): DescentPreset | undefined {
	return DESCENT_PRESETS.find((p) => p.section === section && matchesPreset(p, s));
}
