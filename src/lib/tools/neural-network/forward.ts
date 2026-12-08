/**
 * The forward pass of the slide 9 network, neuron by neuron: one input or the
 * whole truth table, the slide's rounding (hidden outputs rounded to two
 * decimals before the output layer) or full precision, and one sentence per
 * step in the slide's notation ("Hidden 1: sigmoid(1.0×3.7 + 0.0×3.7 +
 * 1×(−1.5)) = sigmoid(2.2) = 0.90").
 */
import {
	ACTIVATIONS,
	BOOLEAN_INPUTS,
	XOR_NETWORK,
	collapseLinear,
	factor,
	forward,
	formatFixed,
	formatNumber,
	formatSlide,
	withActivation,
	type ForwardTrace,
	type Network,
	type NeuronTrace
} from '$lib/theory/neural';

export type NetActivation = 'sigmoid' | 'relu' | 'linear';
export const NET_ACTIVATIONS: readonly NetActivation[] = ['sigmoid', 'relu', 'linear'];

/** One of the four Boolean inputs (truth-table order), or all four in turn. */
export type InputChoice = 'x00' | 'x01' | 'x10' | 'x11' | 'all';
export const INPUT_CHOICES: readonly InputChoice[] = ['x00', 'x01', 'x10', 'x11', 'all'];

/** Index into BOOLEAN_INPUTS of a single input. */
export const inputIndex = (c: Exclude<InputChoice, 'all'>): number => INPUT_CHOICES.indexOf(c);

/**
 * The nine weights of the 2-2-1 network in a fixed order: H1 (from x1, x2,
 * bias), H2 (from x1, x2, bias), O (from H1, H2, bias).
 */
export const WEIGHT_NAMES = [
	'x1 → H1',
	'x2 → H1',
	'bias → H1',
	'x1 → H2',
	'x2 → H2',
	'bias → H2',
	'H1 → O',
	'H2 → O',
	'bias → O'
] as const;

/** The slide 9 weights in WEIGHT_NAMES order. */
export const SLIDE_WEIGHTS: readonly number[] = [3.7, 3.7, -1.5, 2.9, 2.9, -4.5, 4.5, -5.2, -2.0];

/** The 2-2-1 network with these nine weights and one activation in every layer. */
export function networkFromWeights(weights: readonly number[], activation: NetActivation): Network {
	const w = (i: number) => weights[i] ?? 0;
	return withActivation(
		{
			...XOR_NETWORK,
			layers: [
				{
					...XOR_NETWORK.layers[0],
					weights: [
						[w(0), w(1)],
						[w(3), w(4)]
					],
					biases: [w(2), w(5)]
				},
				{ ...XOR_NETWORK.layers[1], weights: [[w(6), w(7)]], biases: [w(8)] }
			]
		},
		activation
	);
}

export interface ForwardStep {
	/** Index of the input in BOOLEAN_INPUTS. */
	input: number;
	/** 'input': the inputs are set; 'neuron': one neuron is computed. */
	kind: 'input' | 'neuron';
	layer: number;
	index: number;
	trace: ForwardTrace;
}

/** The steps of the forward pass: per input, the inputs then each neuron in layer order. */
export function forwardSteps(net: Network, choice: InputChoice, round: boolean): ForwardStep[] {
	const inputs = choice === 'all' ? [0, 1, 2, 3] : [inputIndex(choice)];
	const steps: ForwardStep[] = [];
	for (const input of inputs) {
		const trace = forward(net, BOOLEAN_INPUTS[input], { round: round ? 2 : null });
		steps.push({ input, kind: 'input', layer: -1, index: -1, trace });
		trace.layers.forEach((layer, l) =>
			layer.forEach((_, j) => steps.push({ input, kind: 'neuron', layer: l, index: j, trace }))
		);
	}
	return steps;
}

/** Long neuron names as on slide 9. */
export function longName(t: NeuronTrace, net: Network): string {
	if (t.layer === net.layers.length - 1)
		return net.layers[t.layer].weights.length === 1 ? 'Output' : `Output ${t.index + 1}`;
	return `Hidden ${t.index + 1}`;
}

/** A neuron's output: two decimals with the slide's rounding, four otherwise. */
export function valueText(v: number, round: boolean): string {
	return round ? formatFixed(v, 2) : formatFixed(v, 4);
}

/** A total: up to two decimals with rounding (1.17), four without (1.1776); at least one. */
export function totalText(v: number, round: boolean): string {
	return formatSlide(v, round ? 2 : 4);
}

/** The neuron's computation as on slide 9: "sigmoid(1.0×3.7 + 0.0×3.7 + 1×(−1.5)) = sigmoid(2.2) = 0.90". */
export function neuronFormula(t: NeuronTrace, activation: NetActivation, round: boolean): string {
	const ins = t.inputs.map((v, i) => {
		const shown = t.layer === 0 ? formatSlide(v) : valueText(v, round);
		return `${shown}×${factor(formatSlide(t.weights[i]))}`;
	});
	const sum = [...ins, `1×${factor(formatSlide(t.bias))}`].join(' + ');
	const total = totalText(t.total, round);
	const out = valueText(t.output, round);
	if (activation === 'linear') return `${sum} = ${total}`;
	const name = ACTIVATIONS[activation].name;
	return `${name}(${sum}) = ${name}(${total}) = ${out}`;
}

const pair = (x: readonly number[]) => `(${x.map((v) => formatNumber(v)).join(', ')})`;

/** One sentence per forward-pass step. */
export function describeForwardStep(
	step: ForwardStep,
	net: Network,
	activation: NetActivation,
	round: boolean
): string {
	const x = step.trace.input;
	if (step.kind === 'input')
		return `Input ${pair(x)}: x1 = ${formatSlide(x[0])}, x2 = ${formatSlide(x[1])}. The constant input 1 carries each neuron’s bias.`;
	const t = step.trace.layers[step.layer][step.index];
	const head = `${longName(t, net)}: ${neuronFormula(t, activation, round)}.`;
	const last = step.layer === net.layers.length - 1;
	if (!last) {
		const note =
			round && t.passed !== t.output
				? ` The next layer uses ${valueText(t.passed, true)} (rounded, as on the slide).`
				: '';
		return head + note;
	}
	const yes = t.output > 0.5;
	return `${head} Input ${pair(x)} → ${valueText(t.output, round)}: ${yes ? 'above 0.5, “yes”' : 'not above 0.5, “no”'}.`;
}

export interface TruthRow {
	x: readonly number[];
	hidden: number[];
	output: number;
	/** Output above 0.5. */
	yes: boolean;
	/** x1 xor x2. */
	xor: boolean;
}

/** The network on all four inputs. */
export function truthRows(net: Network, round: boolean): TruthRow[] {
	return BOOLEAN_INPUTS.map((x) => {
		const t = forward(net, x, { round: round ? 2 : null });
		const output = t.output[0];
		return {
			x,
			hidden: t.layers[0].map((n) => n.passed),
			output,
			yes: output > 0.5,
			xor: (x[0] ^ x[1]) === 1
		};
	});
}

/** Whether the network's yes/no answers are exactly XOR. */
export function computesXor(rows: readonly TruthRow[]): boolean {
	return rows.every((r) => r.yes === r.xor);
}

export interface Collapse {
	/** The single weighted sum: w1·x1 + w2·x2 + b. */
	w: [number, number];
	b: number;
	/** How each number is made, e.g. "4.5×3.7 + (−5.2)×2.9". */
	wTerms: [string, string];
	bTerm: string;
}

/** The one weighted sum a network without activations computes (slide 8), with its arithmetic. */
export function collapseOf(weights: readonly number[]): Collapse | null {
	const one = collapseLinear(networkFromWeights(weights, 'linear'));
	if (!one) return null;
	const f = (v: number) => factor(formatSlide(v));
	const [, , , , , , v1, v2] = weights;
	return {
		w: [one.weights[0][0], one.weights[0][1]],
		b: one.biases[0],
		wTerms: [
			`${f(v1)}×${f(weights[0])} + ${f(v2)}×${f(weights[3])}`,
			`${f(v1)}×${f(weights[1])} + ${f(v2)}×${f(weights[4])}`
		],
		bTerm: `${f(v1)}×${f(weights[2])} + ${f(v2)}×${f(weights[5])} + ${f(weights[8])}`
	};
}

/**
 * Which neurons have a value at a step (the ones computed so far for the
 * step's input), as diagram keys "l:i" with layer 0 = the inputs.
 */
export function computedAt(steps: readonly ForwardStep[], index: number): Set<string> {
	const s = steps[index];
	const out = new Set<string>();
	if (!s) return out;
	for (let i = index; i >= 0 && steps[i].input === s.input; i--)
		if (steps[i].kind === 'neuron') out.add(`${steps[i].layer + 1}:${steps[i].index}`);
	return out;
}

/** Truth-table rows finished by a step of the "all four inputs" pass. */
export function rowsDoneAt(steps: readonly ForwardStep[], index: number): Set<number> {
	const done = new Set<number>();
	steps.forEach((s, i) => {
		if (i > index) return;
		const isLast = i === steps.length - 1 || steps[i + 1].input !== s.input;
		if (isLast) done.add(s.input);
	});
	return done;
}
