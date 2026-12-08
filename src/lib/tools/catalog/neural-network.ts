import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'neural-network',
	title: 'Neural networks',
	summary:
		'Runs the forward pass of the slide 9 XOR network neuron by neuron, plots sigmoid, ReLU, and the step with their slopes, turns scores into softmax probabilities and a cross-entropy loss, and trains a small network with backpropagation and gradient descent.',
	topic: 'neural',
	order: 20,
	cites: [
		{ deck: 'neural-nets', slide: [7, 9] },
		{ deck: 'neural-nets', slide: [11, 13] },
		{ deck: 'neural-nets', slide: [14, 16] }
	],
	keywords: [
		'neural network',
		'multilayer',
		'hidden layer',
		'forward pass',
		'XOR',
		'activation function',
		'nonlinearity',
		'sigmoid',
		'ReLU',
		'vanishing gradient',
		'softmax',
		'temperature',
		'logit',
		'cross-entropy',
		'loss',
		'gradient descent',
		'learning rate',
		'backpropagation',
		'stochastic gradient descent',
		'SGD',
		'batch',
		'epoch',
		'hyperparameter'
	]
};
