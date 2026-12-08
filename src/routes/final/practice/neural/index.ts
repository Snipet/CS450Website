/**
 * Practice drills for the final review's "Neural networks" topics (Neural
 * Networks deck): a single neuron's output and what one neuron's straight
 * line can compute, and softmax with temperature and the cross-entropy loss.
 * Each drill is a component with no required props; the metadata says what
 * it asks.
 */
import type { Component } from 'svelte';
import NeuronDrill from './NeuronDrill.svelte';
import SoftmaxDrill from './SoftmaxDrill.svelte';

export { NeuronDrill, SoftmaxDrill };

export interface DrillMeta {
	id: string;
	title: string;
	/** One line: what the drill asks. */
	description: string;
}

export const NEURON_DRILL: DrillMeta = {
	id: 'neural-neuron',
	title: 'Practice: a neuron’s output and its straight line',
	description:
		'A neuron’s total w·x + b and its output with sgn, sigmoid or ReLU; then whether a Boolean function is linearly separable (with weights that compute it), or what a sgn neuron outputs on the four inputs and whether that is AND, OR or neither.'
};

export const SOFTMAX_DRILL: DrillMeta = {
	id: 'neural-softmax',
	title: 'Practice: softmax, temperature and the loss',
	description:
		'Raw scores for three or four classes: e^z, the total and the softmax probabilities, the cross-entropy loss −ln p of the correct class, and the probabilities at a temperature T, sharper or flatter.'
};

/** The drills in topic order, each with its component. */
export const NEURAL_DRILLS: readonly (DrillMeta & { component: Component })[] = [
	{ ...NEURON_DRILL, component: NeuronDrill },
	{ ...SOFTMAX_DRILL, component: SoftmaxDrill }
];
