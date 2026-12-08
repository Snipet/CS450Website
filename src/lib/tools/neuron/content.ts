/**
 * Statements and questions from Neural Networks shown under the neuron tool,
 * each with the slide it comes from.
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
		id: 'neuron',
		title: 'A neuron: weighted votes',
		cite: { deck: 'neural-nets', slide: 3 },
		points: [
			'Each input is multiplied by a weight: how much it matters.',
			'Add them up, plus a bias b (how easily the neuron fires).',
			'Fire (+1) if the total is above 0, else (−1): Output = sgn(w·x + b).',
			'Learning = finding good weights. This neuron is the perceptron.'
		],
		preset: { id: 'umbrella', label: 'Carry an umbrella?' }
	},
	{
		id: 'biology',
		title: 'Loose inspiration: biological neurons',
		cite: { deck: 'neural-nets', slide: 4 },
		points: [
			'Human brain: about 100 billion neurons, each receiving signals from about 1,000 others.',
			'Signals combine; if the total is strong enough, the neuron fires, and its pulse becomes input to other neurons.',
			'Dendrites ↔ inputs x; synapse strength ↔ weights w; the cell body adding up signals ↔ the weighted sum; firing past a threshold ↔ the output (activation).',
			'Loose inspiration only: real neurons are far more complex.'
		]
	},
	{
		id: 'line',
		title: 'What one neuron can’t do',
		cite: { deck: 'neural-nets', slide: 5 },
		points: [
			'A single neuron draws one straight line: AND and OR work, XOR doesn’t.',
			'XOR is “one or the other but not both”: its two 1s sit on opposite corners from its two 0s.',
			'Fix: combine neurons into layers (the XOR network of slide 9).'
		],
		preset: { id: 'xor', label: 'x1 xor x2' }
	},
	{
		id: 'rule',
		title: 'Learning rule: predict, compare, nudge',
		cite: { deck: 'neural-nets', slide: 6 },
		points: [
			'Start with random weights, then loop over the training examples (many passes, called epochs).',
			'If the neuron is wrong, nudge the weights toward the correct answer: w ← w + α(y − y′)x.',
			'α is the learning rate: the size of each nudge. Too big overshoots, too small crawls.',
			'The pattern every neural network uses: predict, measure the error, adjust the weights.'
		],
		preset: { id: 'learn-and', label: 'Learn AND' }
	},
	{
		id: 'smooth',
		title: 'From sgn to smooth activations',
		cite: { deck: 'neural-nets', slide: 8 },
		points: [
			'Step (sgn): slope is 0 everywhere, so nothing to learn from.',
			'Sigmoid: smooth, squashes any total into 0 to 1, but the slope fades in deep nets.',
			'ReLU, max(0, x): slope is 1 for positive inputs, so the signal survives; today’s default.'
		],
		preset: { id: 'relu', label: 'Hidden 2 with ReLU' }
	}
];

export interface Question {
	id: string;
	question: string;
	answer: string;
	cite: Citation;
	preset?: { id: string; label: string };
}

export const QUESTIONS: readonly Question[] = [
	{
		id: 'xor-line',
		question: 'Which single straight line separates the 1s of x1 xor x2 from its 0s?',
		answer:
			'None. Any line that puts (0, 1) and (1, 0) on one side also puts (0, 0) or (1, 1) there. A single neuron draws one straight line, so it cannot compute XOR; two layers can (slide 9).',
		cite: { deck: 'neural-nets', slide: 5 },
		preset: { id: 'xor', label: 'x1 xor x2' }
	},
	{
		id: 'why-rule',
		question: 'Why does the nudge w ← w + α(y − y′)x move the neuron toward the right answer?',
		answer:
			'If the label is +1 but the neuron said −1, y − y′ is positive, so w moves toward x and w·x is bigger the next time. If the neuron said +1 but the label is −1, w moves away from x. A right answer leaves w unchanged.',
		cite: { deck: 'neural-nets', slide: 6 },
		preset: { id: 'learn-or', label: 'Learn OR' }
	},
	{
		id: 'brains',
		question: 'Is backpropagation how brains learn?',
		answer: 'Nobody has shown that. Backprop is an engineering method, not a model of the brain.',
		cite: { deck: 'neural-nets', slide: 4 }
	}
];
