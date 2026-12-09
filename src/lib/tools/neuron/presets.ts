/**
 * Presets for the neuron tool, by section: a single neuron (slides 3, 8, 9),
 * one straight line (slide 5), and the perceptron learning rule (slide 6).
 * A preset sets only its own section's fields.
 */
import type { Preset } from '$lib/components/ui/types';
import type { NeuronScenario } from './state';

export type NeuronSection = 'neuron' | 'line' | 'learn';

export interface NeuronPreset extends Preset<Partial<NeuronScenario>> {
	section: NeuronSection;
}

/** The fields each section owns. */
export const SECTION_FIELDS: Readonly<Record<NeuronSection, readonly (keyof NeuronScenario)[]>> = {
	neuron: ['x', 'w', 'b', 'activation'],
	line: ['table', 'lineW1', 'lineW2', 'lineB'],
	learn: ['table', 'alpha', 'startW1', 'startW2', 'startB']
};

const NEURON = 'A single neuron';
const LINE = 'One straight line';
const LEARN = 'Perceptron learning rule';

/** Perceptron conventions of the learn presets: start from 0, α = 0.5. */
const LEARN_START = { alpha: 0.5, startW1: 0, startW2: 0, startB: 0 };

export const NEURON_PRESETS: readonly NeuronPreset[] = [
	{
		id: 'hidden-1',
		section: 'neuron',
		group: NEURON,
		label: 'Hidden 1 of the XOR network',
		description:
			'Inputs (1.0, 0.0), weights 3.7 and 3.7, bias −1.5: sigmoid(1.0×3.7 + 0.0×3.7 + 1×(−1.5)) = sigmoid(2.2) = 0.90.',
		cite: { deck: 'neural-nets', slide: 9 },
		value: { x: [1.0, 0.0], w: [3.7, 3.7], b: -1.5, activation: 'sigmoid' }
	},
	{
		id: 'hidden-2',
		section: 'neuron',
		group: NEURON,
		label: 'Hidden 2 of the XOR network',
		description:
			'Inputs (1.0, 0.0), weights 2.9 and 2.9, bias −4.5: sigmoid(1.0×2.9 + 0.0×2.9 + 1×(−4.5)) = sigmoid(−1.6) = 0.17.',
		cite: { deck: 'neural-nets', slide: 9 },
		value: { x: [1.0, 0.0], w: [2.9, 2.9], b: -4.5, activation: 'sigmoid' }
	},
	{
		id: 'output',
		section: 'neuron',
		group: NEURON,
		label: 'Output of the XOR network',
		description:
			'The hidden outputs 0.90 and 0.17 as inputs, weights 4.5 and −5.2, bias −2.0: sigmoid(1.17) = 0.76, above 0.5, so “yes”.',
		cite: { deck: 'neural-nets', slide: 9 },
		value: { x: [0.9, 0.17], w: [4.5, -5.2], b: -2.0, activation: 'sigmoid' }
	},
	{
		id: 'relu',
		section: 'neuron',
		group: NEURON,
		label: 'Hidden 2 with ReLU',
		description:
			'The same total −1.6 through ReLU, max(0, x): the output is 0, and so is the slope (negative inputs).',
		cite: { deck: 'neural-nets', slide: 8 },
		value: { x: [1.0, 0.0], w: [2.9, 2.9], b: -4.5, activation: 'relu' }
	},
	{
		id: 'umbrella',
		section: 'neuron',
		group: NEURON,
		label: 'Carry an umbrella?',
		description:
			'x₁ = cloudy, x₂ = forecast says rain, x₃ = walking far (1 or 0), weights 1, 3, 0.5 (slide notes). The notes give no bias; b = −2 is this tool’s choice: the rain forecast alone fires (3 − 2 = 1 > 0), cloudy and walking far does not (1 + 0.5 − 2 = −0.5).',
		cite: { deck: 'neural-nets', slide: 3 },
		value: { x: [0, 1, 0], w: [1, 3, 0.5], b: -2, activation: 'sgn' }
	},
	{
		id: 'and',
		section: 'line',
		group: LINE,
		label: 'x₁ and x₂',
		description:
			'The line x₁ + x₂ = 1.5 (w = (1, 1), b = −1.5) puts (1, 1) on the +1 side and the other three points on the −1 side, like the slide’s line.',
		cite: { deck: 'neural-nets', slide: 5 },
		value: { table: '0001', lineW1: 1, lineW2: 1, lineB: -1.5 }
	},
	{
		id: 'or',
		section: 'line',
		group: LINE,
		label: 'x₁ or x₂',
		description:
			'The line x₁ + x₂ = 0.5 (w = (1, 1), b = −0.5) puts (0, 0) alone on the −1 side, like the slide’s line.',
		cite: { deck: 'neural-nets', slide: 5 },
		value: { table: '0111', lineW1: 1, lineW2: 1, lineB: -0.5 }
	},
	{
		id: 'xor',
		section: 'line',
		group: LINE,
		label: 'x₁ xor x₂',
		description:
			'The two 1s sit on opposite corners from the two 0s: the OR line shown here gets (1, 1) wrong, and no single straight line gets all four right.',
		cite: { deck: 'neural-nets', slide: 5 },
		value: { table: '0110', lineW1: 1, lineW2: 1, lineB: -0.5 }
	},
	{
		id: 'learn-and',
		section: 'learn',
		group: LEARN,
		label: 'Learn AND',
		description:
			'From w = (0, 0), b = 0 with α = 0.5: mistakes per epoch 1, 3, 3, 2, 1, 0; the rule stops after epoch 6 with w = (2, 1), b = −2. (A worked run with this tool’s conventions; the slide gives the rule but no trace.)',
		cite: { deck: 'neural-nets', slide: 6 },
		value: { table: '0001', ...LEARN_START }
	},
	{
		id: 'learn-or',
		section: 'learn',
		group: LEARN,
		label: 'Learn OR',
		description:
			'From w = (0, 0), b = 0 with α = 0.5: mistakes per epoch 1, 2, 1, 0; the rule stops after epoch 4 with w = (1, 1), b = 0. (0, 0) then has total 0, which sgn turns into −1.',
		cite: { deck: 'neural-nets', slide: 6 },
		value: { table: '0111', ...LEARN_START }
	},
	{
		id: 'learn-xor',
		section: 'learn',
		group: LEARN,
		label: 'Try to learn XOR',
		description:
			'Every epoch has mistakes. Epoch 3 ends with the same weights as epoch 2, w = (−1, 0), b = 1, so every later epoch repeats it and the rule never stops.',
		cite: { deck: 'neural-nets', slide: [5, 6] },
		value: { table: '0110', ...LEARN_START }
	}
];

export function presetById(id: string | null | undefined): NeuronPreset | undefined {
	return NEURON_PRESETS.find((p) => p.id === id);
}

const same = (a: unknown, b: unknown): boolean =>
	Array.isArray(a) && Array.isArray(b)
		? a.length === b.length && a.every((v, i) => v === b[i])
		: a === b;

/** Whether the scenario has every value the preset sets. */
export function matchesPreset(p: NeuronPreset, s: NeuronScenario): boolean {
	return (Object.keys(p.value) as (keyof NeuronScenario)[]).every((k) => same(p.value[k], s[k]));
}

/** The first preset of the section that the scenario matches. */
export function matchSection(section: NeuronSection, s: NeuronScenario): NeuronPreset | undefined {
	return NEURON_PRESETS.find((p) => p.section === section && matchesPreset(p, s));
}
