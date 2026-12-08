import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'neuron',
	title: 'A single neuron',
	summary:
		'Computes a neuron’s output from its inputs, weights, and bias through sgn, sigmoid, or ReLU, draws the straight line a two-input neuron separates (AND and OR, not XOR), and steps through the perceptron learning rule.',
	topic: 'neural',
	order: 10,
	cites: [
		{ deck: 'neural-nets', slide: 3 },
		{ deck: 'neural-nets', slide: [5, 6] },
		{ deck: 'neural-nets', slide: [8, 9] }
	],
	keywords: [
		'neuron',
		'perceptron',
		'weights',
		'bias',
		'weighted sum',
		'sgn',
		'step function',
		'sigmoid',
		'ReLU',
		'activation',
		'linear separability',
		'linear separator',
		'decision line',
		'AND',
		'OR',
		'XOR',
		'learning rule',
		'learning rate',
		'epoch'
	]
};
