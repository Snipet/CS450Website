/**
 * The neural-network tool's URL state: the open tab and each tab's settings
 * (the forward pass of the slide 9 network, the activation functions,
 * softmax and the loss, training), plus the forward-pass and training steps.
 * A link carrying only LinkStates['neural-network'] is accepted: `{ preset }`
 * opens that preset, and the other fields override it.
 */
import {
	DATASET_IDS,
	MAX_CLASSES,
	MAX_HIDDEN_LAYERS,
	MAX_HIDDEN_WIDTH,
	MAX_LEARNING_RATE,
	MAX_POINTS,
	MAX_TEMPERATURE,
	MAX_TRAIN_EPOCHS,
	MIN_LEARNING_RATE,
	MIN_TEMPERATURE,
	SCORE_LIMIT,
	SLIDE_SCORES,
	parsePointsText
} from '$lib/theory/neural';
import type { LinkStates } from '$lib/tools/links';
import {
	INPUT_CHOICES,
	NET_ACTIVATIONS,
	SLIDE_WEIGHTS,
	type InputChoice,
	type NetActivation
} from './forward';
import { NETWORK_PRESETS } from './presets';
import type { DataChoice, TrainActivation } from './training';

export type NetTab = 'forward' | 'activations' | 'softmax' | 'training';
export const NET_TABS: readonly NetTab[] = ['forward', 'activations', 'softmax', 'training'];

export type PassKind = 'forward' | 'backward';

/** Limits of the typed values. */
export const WEIGHT_LIMIT = 100;
export const Z_LIMIT = 6;
export const MAX_DEPTH_LAYERS = 30;
export const MAX_NAME_LENGTH = 16;
export const MAX_SEED = 9999;
export const MAX_POINTS_TEXT = 20_000;

export interface NetworkScenario {
	tab: NetTab;
	// Forward pass (slides 7–9)
	/** The nine weights of the 2-2-1 network (WEIGHT_NAMES order). */
	weights: number[];
	input: InputChoice;
	/** Round hidden outputs to two decimals before the output layer, as the slide does. */
	round: boolean;
	activation: NetActivation;
	/** Layer sizes for the weight count, e.g. "3 4 4 1". */
	sizes: string;
	// Activation functions (slide 8)
	z: number;
	/** Layers for the product of slopes. */
	layers: number;
	// Softmax and loss (slides 11–13)
	names: string[];
	scores: number[];
	temperature: number;
	/** Index of the correct class. */
	correct: number;
	// Training (slides 13–16)
	dataset: DataChoice;
	dataSeed: number;
	points: string;
	hidden: number;
	width: number;
	trainActivation: TrainActivation;
	alpha: number;
	batch: number;
	epochs: number;
	seed: number;
	/** Example shown in the forward and backward pass. */
	example: number;
	pass: PassKind;
}

export interface NetworkToolState extends NetworkScenario {
	/** Forward-pass step. */
	fstep: number;
	/** Training snapshot. */
	tstep: number;
}

export type SavedNetworkState = LinkStates['neural-network'] &
	Partial<Omit<NetworkToolState, keyof LinkStates['neural-network']>>;

export function defaultNetworkScenario(): NetworkScenario {
	return {
		tab: 'forward',
		weights: [...SLIDE_WEIGHTS],
		input: 'x10',
		round: true,
		activation: 'sigmoid',
		sizes: '3 4 4 1',
		z: 0,
		layers: 10,
		names: SLIDE_SCORES.map((s) => s.name),
		scores: SLIDE_SCORES.map((s) => s.score),
		temperature: 1,
		correct: 0,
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
		pass: 'forward'
	};
}

export function defaultNetworkState(): NetworkToolState {
	return { ...defaultNetworkScenario(), fstep: 0, tstep: 0 };
}

/** The state without the steps. */
export function scenarioOf(s: NetworkToolState): NetworkScenario {
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const { fstep, tstep, ...scenario } = s;
	return scenario;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const numIn = (v: unknown, lo: number, hi: number): v is number =>
	typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const intIn = (v: unknown, lo: number, hi: number): v is number =>
	numIn(v, lo, hi) && Number.isInteger(v);
const oneOf =
	<T>(values: readonly T[]) =>
	(v: unknown): v is T =>
		(values as readonly unknown[]).includes(v);

const isWeights = (v: unknown) =>
	Array.isArray(v) && v.length === 9 && v.every((x) => numIn(x, -WEIGHT_LIMIT, WEIGHT_LIMIT));
const isNames = (v: unknown) =>
	Array.isArray(v) &&
	v.length >= 2 &&
	v.length <= MAX_CLASSES &&
	v.every((x) => typeof x === 'string' && x.length <= MAX_NAME_LENGTH);
const isScores = (v: unknown) =>
	Array.isArray(v) &&
	v.length >= 2 &&
	v.length <= MAX_CLASSES &&
	v.every((x) => numIn(x, -SCORE_LIMIT, SCORE_LIMIT));

/** Accepts saved state whose fields, when present, have the right type and range. */
export function isSavedNetworkState(value: unknown): value is SavedNetworkState {
	if (!isObject(value)) return false;
	if (value.preset !== undefined && !NETWORK_PRESETS.some((p) => p.id === value.preset))
		return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['tab', oneOf(NET_TABS)],
		['weights', isWeights],
		['input', oneOf(INPUT_CHOICES)],
		['round', (x) => typeof x === 'boolean'],
		['activation', oneOf(NET_ACTIVATIONS)],
		['sizes', (x) => typeof x === 'string' && x.length <= 60],
		['z', (x) => numIn(x, -Z_LIMIT, Z_LIMIT)],
		['layers', (x) => intIn(x, 1, MAX_DEPTH_LAYERS)],
		['names', isNames],
		['scores', isScores],
		['temperature', (x) => numIn(x, MIN_TEMPERATURE, MAX_TEMPERATURE)],
		['correct', (x) => intIn(x, 0, MAX_CLASSES - 1)],
		['dataset', oneOf<DataChoice>([...DATASET_IDS, 'custom'])],
		['dataSeed', (x) => intIn(x, 0, MAX_SEED)],
		['points', (x) => typeof x === 'string' && x.length <= MAX_POINTS_TEXT],
		['hidden', (x) => intIn(x, 0, MAX_HIDDEN_LAYERS)],
		['width', (x) => intIn(x, 1, MAX_HIDDEN_WIDTH)],
		['trainActivation', oneOf<TrainActivation>(['sigmoid', 'relu', 'linear'])],
		['alpha', (x) => numIn(x, MIN_LEARNING_RATE, MAX_LEARNING_RATE)],
		['batch', (x) => intIn(x, 1, MAX_POINTS)],
		['epochs', (x) => intIn(x, 1, MAX_TRAIN_EPOCHS)],
		['seed', (x) => intIn(x, 0, MAX_SEED)],
		['example', (x) => intIn(x, 0, MAX_POINTS - 1)],
		['pass', oneOf<PassKind>(['forward', 'backward'])],
		['fstep', (x) => intIn(x, 0, Number.MAX_SAFE_INTEGER)],
		['tstep', (x) => intIn(x, 0, Number.MAX_SAFE_INTEGER)]
	];
	if (!checks.every(([key, ok]) => value[key] === undefined || ok(value[key]))) return false;
	// Class names and scores come together; the correct class is one of them.
	const names = value.names as string[] | undefined;
	const scores = value.scores as number[] | undefined;
	if (names && scores && names.length !== scores.length) return false;
	const classes = scores?.length ?? names?.length ?? SLIDE_SCORES.length;
	if (typeof value.correct === 'number' && value.correct >= classes) return false;
	// Typed points must parse when they are the data.
	if (value.dataset === 'custom' && !parsePointsText(String(value.points ?? '')).dataset)
		return false;
	return true;
}

/** Saved state with defaults (or the linked preset's values) for missing fields. */
export function completeNetworkState(saved: SavedNetworkState): NetworkToolState {
	const preset = NETWORK_PRESETS.find((p) => p.id === saved.preset);
	const base: NetworkScenario = { ...defaultNetworkScenario(), ...(preset?.value ?? {}) };
	if (preset) base.tab = preset.tab;
	const out = { ...base, fstep: 0, tstep: 0 } as NetworkToolState;
	for (const key of Object.keys(out) as (keyof NetworkToolState)[]) {
		const v = (saved as Record<string, unknown>)[key];
		if (v !== undefined) (out as unknown as Record<string, unknown>)[key] = v;
	}
	// Names and scores of different lengths (one taken from the defaults): fit the names.
	if (out.names.length !== out.scores.length)
		out.names = out.scores.map((_, i) => out.names[i] ?? `Class ${i + 1}`);
	if (out.correct >= out.scores.length) out.correct = 0;
	out.weights = [...out.weights];
	out.names = [...out.names];
	out.scores = [...out.scores];
	return out;
}
