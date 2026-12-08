/**
 * Presets for the neural-network tool, by tab: the slide 9 forward pass,
 * the activation functions of slide 8, softmax and cross-entropy (slides
 * 11–13), and training runs (slides 14–16, with the demo data of slide 18).
 * A preset sets only its tab's fields. Training runs are this tool's own
 * (the slides show no training numbers); their outcomes are pinned in
 * presets.spec.ts.
 */
import type { Preset } from '$lib/components/ui/types';
import type { NetTab, NetworkScenario } from './state';

export interface NetworkPreset extends Preset<Partial<NetworkScenario>> {
	tab: NetTab;
}

/** The fields each tab owns. */
export const TAB_FIELDS: Readonly<Record<NetTab, readonly (keyof NetworkScenario)[]>> = {
	forward: ['weights', 'input', 'round', 'activation', 'sizes'],
	activations: ['z', 'layers'],
	softmax: ['names', 'scores', 'temperature', 'correct'],
	training: [
		'dataset',
		'dataSeed',
		'points',
		'hidden',
		'width',
		'trainActivation',
		'alpha',
		'batch',
		'epochs',
		'seed',
		'example',
		'pass'
	]
};

const SLIDE_WEIGHTS = [3.7, 3.7, -1.5, 2.9, 2.9, -4.5, 4.5, -5.2, -2.0];

const FORWARD = 'Forward pass';
const ACTIVATIONS = 'Activation functions';
const SOFTMAX = 'Softmax and loss';
const TRAINING = 'Training';

const forwardValue = (patch: Partial<NetworkScenario>): Partial<NetworkScenario> => ({
	weights: SLIDE_WEIGHTS,
	input: 'x10',
	round: true,
	activation: 'sigmoid',
	...patch
});

const CATS = { names: ['Cat', 'Dog', 'Truck'], scores: [2, 1, -1] };

const training = (patch: Partial<NetworkScenario>): Partial<NetworkScenario> => ({
	dataset: 'xor',
	dataSeed: 1,
	points: '',
	hidden: 1,
	width: 2,
	trainActivation: 'sigmoid',
	alpha: 2,
	batch: 4,
	epochs: 2000,
	seed: 1,
	example: 2,
	pass: 'forward',
	...patch
});

const circle = (patch: Partial<NetworkScenario>) =>
	training({
		dataset: 'circle',
		hidden: 1,
		width: 4,
		trainActivation: 'relu',
		alpha: 0.5,
		batch: 10,
		epochs: 300,
		example: 1,
		...patch
	});

export const NETWORK_PRESETS: readonly NetworkPreset[] = [
	{
		id: 'slide-9',
		tab: 'forward',
		group: FORWARD,
		label: 'Input (1, 0)',
		description:
			'Hidden 1: sigmoid(2.2) = 0.90; Hidden 2: sigmoid(−1.6) = 0.17; Output: sigmoid(1.17) = 0.76 ≈ yes. The hidden outputs are rounded to two decimals before the output layer, as on the slide.',
		cite: { deck: 'neural-nets', slide: 9 },
		value: forwardValue({})
	},
	{
		id: 'truth-table',
		tab: 'forward',
		group: FORWARD,
		label: 'All four inputs: XOR',
		description:
			'(0, 0) gives about 0.22 and (1, 1) about 0.17 (both “no”), (0, 1) the same as (1, 0), 0.76: this tiny network computes XOR.',
		cite: { deck: 'neural-nets', slide: 9 },
		value: forwardValue({ input: 'all' })
	},
	{
		id: 'full-precision',
		tab: 'forward',
		group: FORWARD,
		label: 'Input (1, 0), full precision',
		description:
			'Without rounding, the output’s total is 0.9002×4.5 + 0.1680×(−5.2) − 2.0 = 1.1776 instead of the slide’s 1.17; the output is 0.7645, still 0.76.',
		cite: { deck: 'neural-nets', slide: 9 },
		value: forwardValue({ round: false })
	},
	{
		id: 'no-activation',
		tab: 'forward',
		group: FORWARD,
		label: 'The same weights without activations',
		description:
			'With no activation function the two layers collapse into one weighted sum, 1.57·x1 + 1.57·x2 + 14.65: one straight line, so the network answers “yes” for all four inputs and no longer computes XOR.',
		cite: { deck: 'neural-nets', slide: 8 },
		value: forwardValue({ activation: 'linear', input: 'all' })
	},
	{
		id: 'weight-count',
		tab: 'forward',
		group: FORWARD,
		label: 'Weights in a 3-4-4-1 network',
		description:
			'Every line in the picture is a weight: 3×4 + 4×4 + 4×1 = 32 (slide notes). Biases add 4 + 4 + 1 = 9 more numbers.',
		cite: { deck: 'neural-nets', slide: 7 },
		value: { sizes: '3 4 4 1' }
	},
	{
		id: 'vanishing',
		tab: 'activations',
		group: ACTIVATIONS,
		label: 'Ten sigmoid layers',
		description:
			'The steepest slope of sigmoid is 0.25, at z = 0. Backprop multiplies slopes layer by layer, so across ten layers the signal shrinks to at most 0.25¹⁰ ≈ 9.5 × 10⁻⁷, about one in a million: the vanishing gradient.',
		cite: { deck: 'neural-nets', slide: 8 },
		value: { z: 0, layers: 10 }
	},
	{
		id: 'saturated',
		tab: 'activations',
		group: ACTIVATIONS,
		label: 'A large total: z = 4',
		description:
			'Sigmoid is flat at both ends: at z = 4 its slope is 0.018, while ReLU’s slope is still 1.',
		cite: { deck: 'neural-nets', slide: 8 },
		value: { z: 4, layers: 10 }
	},
	{
		id: 'cat-dog-truck',
		tab: 'softmax',
		group: SOFTMAX,
		label: 'Cat, Dog, Truck',
		description:
			'Raw scores 2.0, 1.0, −1.0; e^z = 7.39, 2.72, 0.37 with total 10.48; softmax 0.705, 0.259, 0.035: about 70 % sure it is a cat. If Cat is right, the loss is −ln(0.705) = 0.35.',
		cite: { deck: 'neural-nets', slide: [11, 13] },
		value: { ...CATS, temperature: 1, correct: 0 }
	},
	{
		id: 'cold',
		tab: 'softmax',
		group: SOFTMAX,
		label: 'Temperature T = 0.5',
		description:
			'Dividing the scores by T below 1 makes the winner even more dominant: 0.879, 0.119, 0.002 (computed here; the slide notes give no numbers).',
		cite: { deck: 'neural-nets', slide: 12 },
		value: { ...CATS, temperature: 0.5, correct: 0 }
	},
	{
		id: 'hot',
		tab: 'softmax',
		group: SOFTMAX,
		label: 'Temperature T = 2',
		description:
			'T above 1 flattens the probabilities: 0.547, 0.331, 0.122 (computed here; the slide notes give no numbers).',
		cite: { deck: 'neural-nets', slide: 12 },
		value: { ...CATS, temperature: 2, correct: 0 }
	},
	{
		id: 'wrong-class',
		tab: 'softmax',
		group: SOFTMAX,
		label: 'Confident and wrong',
		description:
			'If the image is really a truck, the network gave the correct class only 0.035: loss −ln(0.035) = 3.35. Confident and right is near 0; confident and wrong is huge.',
		cite: { deck: 'neural-nets', slide: 13 },
		value: { ...CATS, temperature: 1, correct: 2 }
	},
	{
		id: 'train-xor',
		tab: 'training',
		group: TRAINING,
		label: 'Learn XOR with a 2-2-1 network',
		description:
			'The slide 9 shape: two sigmoid hidden neurons and a sigmoid output, from random weights (seed 1), α = 2, all four examples per update. After 2,000 epochs the loss is 0.003 and all four answers are right.',
		cite: { deck: 'neural-nets', slide: [14, 16] },
		value: training({})
	},
	{
		id: 'xor-stuck',
		tab: 'training',
		group: TRAINING,
		label: 'XOR from other starting weights',
		description:
			'The same network from seed 3 settles with the loss near 0.35 and two of the four answers wrong: gradient descent only goes downhill from where it starts.',
		cite: { deck: 'neural-nets', slide: 14 },
		value: training({ seed: 3 })
	},
	{
		id: 'xor-linear',
		tab: 'training',
		group: TRAINING,
		label: 'XOR without an activation function',
		description:
			'With no activation the hidden layer adds nothing: the network is one weighted sum into a sigmoid, one straight line, and the loss stays at 0.69 (ln 2), half the answers wrong.',
		cite: { deck: 'neural-nets', slide: 8 },
		value: training({ trainActivation: 'linear', alpha: 0.5, epochs: 1000 })
	},
	{
		id: 'xor-small-alpha',
		tab: 'training',
		group: TRAINING,
		label: 'XOR with a small learning rate',
		description:
			'α = 0.1 instead of 2: after the same 2,000 epochs the loss has only fallen to 0.60. Too small crawls.',
		cite: { deck: 'neural-nets', slide: 14 },
		value: training({ alpha: 0.1 })
	},
	{
		id: 'circle',
		tab: 'training',
		group: TRAINING,
		label: 'Circle, one hidden layer of 4',
		description:
			'100 points, batches of 10 (10 updates per epoch), ReLU, α = 0.5: one hidden layer of 4 neurons draws a closed boundary around the inner class.',
		cite: { deck: 'neural-nets', slide: [16, 18] },
		value: circle({})
	},
	{
		id: 'circle-no-hidden',
		tab: 'training',
		group: TRAINING,
		label: 'Circle with no hidden layer',
		description:
			'A single sigmoid neuron draws one straight line, so it cannot put a circle around one class: the loss stays near 0.69 and about half the points are wrong.',
		cite: { deck: 'neural-nets', slide: [5, 18] },
		value: circle({ hidden: 0, trainActivation: 'sigmoid' })
	},
	{
		id: 'circle-big-alpha',
		tab: 'training',
		group: TRAINING,
		label: 'Circle with a learning rate too big',
		description:
			'α = 20: each step overshoots, the loss jumps around instead of falling, and the network ends no better than a coin.',
		cite: { deck: 'neural-nets', slide: 14 },
		value: circle({ alpha: 20 })
	},
	{
		id: 'circle-full-batch',
		tab: 'training',
		group: TRAINING,
		label: 'Circle, one batch of all 100 points',
		description:
			'One weight update per epoch instead of 10: after 300 epochs the loss is 0.22 instead of 0.005. Small batches are noisy but give more updates for the same work.',
		cite: { deck: 'neural-nets', slide: 16 },
		value: circle({ batch: 100 })
	},
	{
		id: 'spiral',
		tab: 'training',
		group: TRAINING,
		label: 'Spiral, two hidden layers of 8',
		description:
			'Two interleaved spirals need more neurons and layers: two ReLU layers of 8 get 98 of 100 points right after 900 epochs.',
		cite: { deck: 'neural-nets', slide: [10, 18] },
		value: training({
			dataset: 'spiral',
			hidden: 2,
			width: 8,
			trainActivation: 'relu',
			alpha: 0.1,
			batch: 10,
			epochs: 900,
			example: 1
		})
	},
	{
		id: 'three-classes',
		tab: 'training',
		group: TRAINING,
		label: 'Three classes with a softmax output',
		description:
			'One output neuron per class and a softmax; the loss is −ln of the probability of the correct class, as on slide 13.',
		cite: { deck: 'neural-nets', slide: [11, 13] },
		value: training({
			dataset: 'three-blobs',
			hidden: 1,
			width: 4,
			trainActivation: 'relu',
			alpha: 0.3,
			batch: 10,
			epochs: 200,
			example: 0
		})
	}
];

export function presetById(id: string | null | undefined): NetworkPreset | undefined {
	return NETWORK_PRESETS.find((p) => p.id === id);
}

const same = (a: unknown, b: unknown): boolean =>
	Array.isArray(a) && Array.isArray(b)
		? a.length === b.length && a.every((v, i) => v === b[i])
		: a === b;

/** Whether the scenario has every value the preset sets (the tab aside). */
export function matchesPreset(p: NetworkPreset, s: NetworkScenario): boolean {
	return (Object.keys(p.value) as (keyof NetworkScenario)[]).every((k) => same(p.value[k], s[k]));
}

/** The first preset of the tab that the scenario matches. */
export function matchTab(tab: NetTab, s: NetworkScenario): NetworkPreset | undefined {
	return NETWORK_PRESETS.find((p) => p.tab === tab && matchesPreset(p, s));
}
