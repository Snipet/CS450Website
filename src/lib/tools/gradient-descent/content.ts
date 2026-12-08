/**
 * Statements from Neural Networks shown under the gradient-descent tool,
 * each with the slide it comes from.
 */
import type { Citation } from '$lib/lectures';

export interface NoteSection {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
}

export const NOTES: readonly NoteSection[] = [
	{
		id: 'landscape',
		title: 'Training = minimizing the loss',
		cite: { deck: 'neural-nets', slide: 14 },
		points: [
			'Loss depends on all the weights: picture it as a landscape.',
			'The gradient points uphill; step the other way: w ← w − α · gradient.',
			'α (learning rate) is the step size: too big overshoots, too small crawls.',
			'The chart’s dots are this rule on a one-weight toy problem, loss = w², with α = 0.15; real networks have millions to billions of weights.'
		]
	},
	{
		id: 'sgd',
		title: 'Stochastic gradient descent',
		cite: { deck: 'neural-nets', slide: 16 },
		points: [
			'Batch: a small random chunk of the training data used for one weight update (e.g. 32–256 examples).',
			'Epoch: one full pass through the training set; training repeats for many epochs.',
			'Learning rate: how big each step is; chosen by us, not learned (a “hyperparameter”). Batch size and the number of epochs are hyperparameters too.',
			'Update on small random batches instead of all the data: noisy, but cheap and fast. “Stochastic” means random.'
		]
	},
	{
		id: 'backprop',
		title: 'Where the gradient comes from',
		cite: { deck: 'neural-nets', slide: 15 },
		points: [
			'Gradient descent needs the gradient for every weight.',
			'Backprop gets them all in one forward pass plus one backward pass (chain rule).'
		]
	}
];
