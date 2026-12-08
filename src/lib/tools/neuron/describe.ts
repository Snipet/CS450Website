/**
 * Sentences and formulas of the neuron tool, in the words of Neural
 * Networks slides 3, 6, and 9: a neuron's output written as on slide 9
 * ("sigmoid(1.0×3.7 + 0.0×3.7 + 1×(−1.5)) = sigmoid(2.2) = 0.90") and one
 * sentence per perceptron step (Predict, Compare, Nudge).
 *
 * | Step   | Sentence                                                                                                  |
 * | ------ | --------------------------------------------------------------------------------------------------------- |
 * | start  | Start: w = (0, 0), b = 0, learning rate α = 0.5. …                                                        |
 * | right  | Epoch 1, example (0, 0) with label y = −1: w·x + b = 0, so y′ = sgn(0) = −1. Right: no nudge.             |
 * | wrong  | Epoch 1, example (1, 1) with label y = +1: w·x + b = 0, so y′ = −1. Wrong: w ← … = (1, 1); b ← … = 1.    |
 * | end    | … End of epoch 6: no mistakes, so stop with w = (2, 1), b = −2.                                           |
 */
import {
	ACTIVATIONS,
	factor,
	formatFixed,
	formatNumber,
	formatSign,
	formatSlide,
	formatVector,
	type Neuron,
	type NeuronResult,
	type PerceptronRun,
	type PerceptronStep
} from '$lib/theory/neural';

/** A total as slide 9 prints it (2.2, −1.6, 1.17), with more digits when 2 decimals would hide its sign. */
export function totalText(total: number): string {
	if (total !== 0 && Math.abs(total) < 0.005) return formatNumber(total, 6);
	return formatSlide(total, 2);
}

/** The activation's output: sgn ±1, sigmoid with two decimals, ReLU as a number. */
export function outputText(activation: Neuron['activation'], output: number): string {
	if (activation === 'sgn') return formatSign(output);
	if (activation === 'sigmoid') return formatFixed(output, 2);
	return formatSlide(output, 2);
}

/** "1.0×3.7 + 0.0×3.7 + 1×(−1.5)": inputs times weights, the bias as a weight on the constant 1. */
export function sumText(x: readonly number[], w: readonly number[], b: number): string {
	const terms = w.map((wi, i) => `${formatSlide(x[i] ?? 0)}×${factor(formatSlide(wi))}`);
	return [...terms, `1×${factor(formatSlide(b))}`].join(' + ');
}

/** The output as on slide 9: "sigmoid(1.0×3.7 + 0.0×3.7 + 1×(−1.5)) = sigmoid(2.2) = 0.90". */
export function neuronFormula(n: Neuron, x: readonly number[], r: NeuronResult): string {
	const name = ACTIVATIONS[n.activation].name;
	const total = totalText(r.total);
	const out = outputText(n.activation, r.output);
	const relu = n.activation === 'relu' ? ` = max(0, ${total})` : '';
	return `${name}(${sumText(x, n.w, n.b)}) = ${name}(${total})${relu} = ${out}`;
}

/** One sentence on what the output means. */
export function neuronVerdict(n: Neuron, r: NeuronResult): string {
	const total = totalText(r.total);
	switch (n.activation) {
		case 'sgn':
			return r.output > 0
				? `The total ${total} is above 0: the neuron fires (+1).`
				: `The total ${total} is not above 0: the output is −1.`;
		case 'sigmoid':
			return `Sigmoid squashes the total ${total} into ${formatFixed(r.output, 2)}, between 0 and 1; ${
				r.output > 0.5 ? 'above 0.5 means “yes”' : 'not above 0.5 means “no”'
			}.`;
		default:
			return r.total > 0
				? `ReLU passes the positive total ${total} through unchanged (slope 1).`
				: `ReLU turns the total ${total} into 0 (slope 0 for negative inputs).`;
	}
}

// ---------------------------------------------------------------------------
// Perceptron steps
// ---------------------------------------------------------------------------

const num = (v: number) => formatNumber(v, 4);
const vec = (v: readonly number[]) => formatVector(v, 4);

/** "w·x + b = 0×0 + 0×1 + 0 = 0". */
export function predictSum(s: PerceptronStep): string {
	const terms = s.w.map((wk, k) => `${factor(num(wk))}×${num(s.x[k])}`);
	return `${[...terms, factor(num(s.b))].join(' + ')} = ${num(s.total)}`;
}

/** "y′ = sgn(w·x + b) = sgn(0) = −1". */
export function predictText(s: PerceptronStep): string {
	return `y′ = sgn(${num(s.total)}) = ${formatSign(s.prediction)}`;
}

/** "y′ = −1 vs. y = +1: wrong". */
export function compareText(s: PerceptronStep): string {
	return `y′ = ${formatSign(s.prediction)} vs. y = ${formatSign(s.y)}: ${s.error === 0 ? 'right' : 'wrong'}`;
}

/** The nudge: "w ← (0, 0) + 0.5×2×(1, 1) = (1, 1)" and the bias, or no change. */
export function nudgeText(s: PerceptronStep, alpha: number): { w: string; b: string } | null {
	if (s.error === 0) return null;
	const e = factor(num(s.error));
	return {
		w: `w ← ${vec(s.w)} + ${num(alpha)}×${e}×${vec(s.x)} = ${vec(s.wAfter)}`,
		b: `b ← ${num(s.b)} + ${num(alpha)}×${e} = ${num(s.bAfter)}`
	};
}

function mistakesText(n: number): string {
	return n === 0 ? 'no mistakes' : n === 1 ? '1 mistake' : `${n} mistakes`;
}

/** What happens after an epoch's last example; empty for other steps. */
function epochEnd(run: PerceptronRun, index: number): string {
	const e = run.epochs.find((x) => x.last === index);
	if (!e) return '';
	const isLast = e === run.epochs[run.epochs.length - 1];
	const head = `End of epoch ${e.epoch}: ${mistakesText(e.mistakes)}`;
	if (!isLast) return ` ${head}.`;
	switch (run.stop) {
		case 'converged':
			return ` ${head}, so every example is right: stop with w = ${vec(e.w)}, b = ${num(e.b)}.`;
		case 'cycle': {
			const where =
				run.repeats === 0
					? 'the starting weights'
					: `the weights at the end of epoch ${run.repeats}`;
			return ` ${head}, and w = ${vec(e.w)}, b = ${num(e.b)} are ${where}, so the epochs after that repeat forever: the rule never stops.`;
		}
		case 'limit':
			return ` ${head}. That is the epoch limit: stop without every example right.`;
	}
}

/** The sentence for stepper step `index` (0 = the starting weights). */
export function describePerceptronStep(run: PerceptronRun, index: number): string {
	if (run.diagnostics.length) return run.diagnostics[0].message;
	if (index <= 0) {
		const order = run.steps
			.filter((s) => s.epoch === 1)
			.map((s) => vec(s.x))
			.join(', ');
		const first = run.steps[0];
		return `Start: w = ${vec(first?.w ?? run.w)}, b = ${num(first?.b ?? run.b)}, learning rate α = ${num(run.alpha)}. Each epoch visits the examples in the order ${order}.`;
	}
	const s = run.steps[index - 1];
	if (!s) return '';
	const head = `Epoch ${s.epoch}, example ${vec(s.x)} with label y = ${formatSign(s.y)}: w·x + b = ${num(s.total)}, so y′ = ${formatSign(s.prediction)}.`;
	const nudge = nudgeText(s, run.alpha);
	const body = nudge ? ` Wrong: ${nudge.w}; ${nudge.b}.` : ' Right: no nudge.';
	return head + body + epochEnd(run, index - 1);
}

/** A one-line summary of the whole run. */
export function describePerceptronRun(run: PerceptronRun, name: string): string {
	if (run.diagnostics.length) return run.diagnostics[0].message;
	const per = run.epochs.map((e) => e.mistakes).join(', ');
	const final = `w = ${vec(run.w)}, b = ${num(run.b)}`;
	switch (run.stop) {
		case 'converged':
			return `Learned ${name} in ${run.epochs.length} epochs (mistakes per epoch: ${per}): ${final}.`;
		case 'cycle':
			return `Never learns ${name}: the epochs repeat from epoch ${(run.repeats ?? 0) + 1} on (mistakes per epoch: ${per}).`;
		case 'limit':
			return `Not learned within ${run.epochs.length} epochs (mistakes per epoch: ${per}); last ${final}.`;
	}
}
