/**
 * The neuron tool's URL state: the single neuron (inputs, weights, bias,
 * activation), the Boolean function and the hand-set line of the
 * separability plot, the perceptron settings, and the perceptron step. A link
 * carrying only LinkStates['neuron'] is accepted: `{ preset }` opens that
 * preset, and the neuron and truth-table fields override it.
 */
import {
	isTruthTable,
	MAX_ALPHA,
	MAX_INPUTS,
	MIN_ALPHA,
	NEURON_VALUE_LIMIT
} from '$lib/theory/neural';
import type { LinkStates } from '$lib/tools/links';
import { NEURON_PRESETS } from './presets';

export type NeuronActivation = 'sgn' | 'sigmoid' | 'relu';
export const NEURON_ACTIVATIONS: readonly NeuronActivation[] = ['sgn', 'sigmoid', 'relu'];

/** Limit for the line and starting weights (the Boolean inputs are 0 and 1). */
export const LINE_LIMIT = 100;

export interface NeuronScenario {
	/** Inputs x1 … xn. */
	x: number[];
	/** Weights w1 … wn (as many as inputs). */
	w: number[];
	b: number;
	activation: NeuronActivation;
	/** Truth table of the Boolean function (outputs for (0,0), (0,1), (1,0), (1,1)). */
	table: string;
	/** The hand-set line w1·x1 + w2·x2 + b of the separability plot. */
	lineW1: number;
	lineW2: number;
	lineB: number;
	/** Perceptron learning rate and starting weights. */
	alpha: number;
	startW1: number;
	startW2: number;
	startB: number;
}

export interface NeuronToolState extends NeuronScenario {
	/** Perceptron step (0: the starting weights). */
	step: number;
}

export type SavedNeuronState = LinkStates['neuron'] & Partial<Omit<NeuronToolState, 'activation'>>;

export function defaultNeuronScenario(): NeuronScenario {
	return {
		x: [1.0, 0.0],
		w: [3.7, 3.7],
		b: -1.5,
		activation: 'sigmoid',
		table: '0001',
		lineW1: 1,
		lineW2: 1,
		lineB: -1.5,
		alpha: 0.5,
		startW1: 0,
		startW2: 0,
		startB: 0
	};
}

export function defaultNeuronState(): NeuronToolState {
	return { ...defaultNeuronScenario(), step: 0 };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);

const numIn = (v: unknown, limit: number): v is number =>
	typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= limit;

const numbers = (v: unknown): v is number[] =>
	Array.isArray(v) &&
	v.length >= 1 &&
	v.length <= MAX_INPUTS &&
	v.every((x) => numIn(x, NEURON_VALUE_LIMIT));

export const isNeuronActivation = (v: unknown): v is NeuronActivation =>
	(NEURON_ACTIVATIONS as readonly unknown[]).includes(v);

/** Accepts saved state whose fields, when present, have the right type and range. */
export function isSavedNeuronState(value: unknown): value is SavedNeuronState {
	if (!isObject(value)) return false;
	if (value.preset !== undefined && !NEURON_PRESETS.some((p) => p.id === value.preset))
		return false;
	// Inputs and weights come together, one weight per input.
	if (value.x !== undefined || value.w !== undefined) {
		if (!numbers(value.x) || !numbers(value.w) || value.x.length !== value.w.length) return false;
	}
	const checks: [string, (x: unknown) => boolean][] = [
		['b', (x) => numIn(x, NEURON_VALUE_LIMIT)],
		['activation', isNeuronActivation],
		['table', isTruthTable],
		['lineW1', (x) => numIn(x, LINE_LIMIT)],
		['lineW2', (x) => numIn(x, LINE_LIMIT)],
		['lineB', (x) => numIn(x, LINE_LIMIT)],
		['alpha', (x) => typeof x === 'number' && x >= MIN_ALPHA && x <= MAX_ALPHA],
		['startW1', (x) => numIn(x, LINE_LIMIT)],
		['startW2', (x) => numIn(x, LINE_LIMIT)],
		['startB', (x) => numIn(x, LINE_LIMIT)],
		['step', (x) => typeof x === 'number' && Number.isInteger(x) && x >= 0]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

/** Saved state with defaults (or the linked preset's values) for missing fields. */
export function completeNeuronState(saved: SavedNeuronState): NeuronToolState {
	const preset = NEURON_PRESETS.find((p) => p.id === saved.preset);
	const base = { ...defaultNeuronScenario(), ...(preset?.value ?? {}) };
	const pick = <K extends keyof NeuronScenario>(k: K): NeuronScenario[K] =>
		(saved[k] as NeuronScenario[K] | undefined) ?? base[k];
	return {
		x: [...pick('x')],
		w: [...pick('w')],
		b: pick('b'),
		activation: pick('activation'),
		table: pick('table'),
		lineW1: pick('lineW1'),
		lineW2: pick('lineW2'),
		lineB: pick('lineB'),
		alpha: pick('alpha'),
		startW1: pick('startW1'),
		startW2: pick('startW2'),
		startB: pick('startB'),
		step: saved.step ?? 0
	};
}
