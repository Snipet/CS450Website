/**
 * Neuron practice (Neural Networks, slides 3, 5, 8 and 9), in two parts.
 *
 * 1. Neuron output: two or three inputs with weights and a bias, through sgn,
 *    sigmoid or ReLU. The answers are the total w·x + b and the output,
 *    computed with the engine's `neuronOutput`.
 * 2. One straight line (slide 5), one of two kinds:
 *    - `separable`: a Boolean function of x1 and x2 given by its truth table;
 *      is it linearly separable, and if so, which weights and bias make a sgn
 *      neuron compute it (graded by checking every input with `checkPoints`);
 *    - `function`: a sgn neuron's weights and bias; its output for each of the
 *      four inputs, and whether it computes AND, OR, or neither.
 *
 * Conventions (stated on the page):
 * - sgn gives +1 only when the total is above 0, so a total of exactly 0 gives
 *   −1 (slide 3). In part 2, +1 means output 1 (filled dot) and −1 output 0.
 * - Sigmoid outputs are written with two decimals, as slide 9 prints them; a
 *   typed total or output within NUMBER_TOLERANCE of the exact value counts.
 * - Inputs are 0/1 or halves, weights and biases have one decimal, so every
 *   total has at most two decimals. Part 2 uses halves only, which floating
 *   point adds exactly.
 */
import {
	BOOLEAN_INPUTS,
	activate,
	booleanExamples,
	factor,
	formatFixed,
	formatNumber,
	formatSign,
	checkPoints,
	functionOf,
	isLinearlySeparable,
	neuronOutput,
	neuronTable,
	roundTo,
	seededRandom,
	separatingLine,
	slope,
	type NeuronResult,
	type SeparatingLine,
	type TruthTable
} from '$lib/theory/neural';
import { sumText, totalText } from '$lib/tools/neuron/describe';
import {
	gradeChoice,
	gradeNumber,
	line,
	numberLine,
	readNumber,
	type FeedbackLine,
	type NumberGrade,
	type PartStatus
} from './answers';

export type DrillActivation = 'sgn' | 'sigmoid' | 'relu';
export const DRILL_ACTIVATIONS: readonly DrillActivation[] = ['sgn', 'sigmoid', 'relu'];

/** Typed totals and sigmoid or ReLU outputs within this of the exact value count as right. */
export const NUMBER_TOLERANCE = 0.005;

export interface OutputProblem {
	/** Inputs x1 … xn (n = 2 or 3). */
	x: number[];
	/** Weights w1 … wn. */
	w: number[];
	b: number;
	activation: DrillActivation;
	/** The neuron's products, total and output (float noise removed, see `exactResult`). */
	result: NeuronResult;
}

export type LineKind = 'separable' | 'function';
export const LINE_KINDS: readonly LineKind[] = ['separable', 'function'];

export interface SeparableProblem {
	kind: 'separable';
	/** Outputs for (x1, x2) = (0, 0), (0, 1), (1, 0), (1, 1). */
	table: TruthTable;
	separable: boolean;
	/** The engine's widest-margin separating line, or null (XOR, XNOR). */
	line: SeparatingLine | null;
}

export type FunctionChoice = 'and' | 'or' | 'neither';

export interface FunctionProblem {
	kind: 'function';
	w: [number, number];
	b: number;
	/** w·x + b at the four inputs, in truth-table order. */
	totals: number[];
	/** sgn of each total. */
	outputs: (1 | -1)[];
	/** The function the neuron computes (+1 → 1, −1 → 0). */
	table: TruthTable;
	answer: FunctionChoice;
}

export interface NeuronDrill {
	seed: number;
	output: OutputProblem;
	line: SeparableProblem | FunctionProblem;
}

type Random = () => number;

const between = (rand: Random, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
const pick = <T>(rand: Random, list: readonly T[]): T => list[Math.floor(rand() * list.length)];

/** Removes float noise (and −0): totals of these problems have at most two decimals. */
const clean = (v: number) => roundTo(v, 9) + 0;

/**
 * The engine's result with float noise removed: 0.1 + 0.2 − 0.3 is 5.6e−17
 * in floating point, and sgn of that would be +1 although the total is 0.
 */
export function exactResult(p: Pick<OutputProblem, 'x' | 'w' | 'b' | 'activation'>): NeuronResult {
	const r = neuronOutput({ w: p.w, b: p.b, activation: p.activation }, p.x);
	const total = clean(r.total);
	return {
		products: r.products.map(clean),
		dot: clean(r.dot),
		total,
		output: activate(p.activation, total),
		slope: slope(p.activation, total)
	};
}

/** Inputs other than 0/1: halves, so that every product has at most two decimals. */
const REAL_INPUTS = [-1, -0.5, 0, 0.5, 1, 1.5, 2];

/** A weight or bias with one decimal, |v| from lo/10 to hi/10. */
const tenths = (rand: Random, lo: number, hi: number) => between(rand, lo, hi) / 10;

function outputProblem(rand: Random, activation: DrillActivation): OutputProblem {
	const zeroTotal = activation === 'sgn' && rand() < 0.2;
	const positive = rand() < 0.5;
	let last: OutputProblem | null = null;
	for (let attempt = 0; attempt < 1000; attempt++) {
		const n = rand() < 0.5 ? 2 : 3;
		const binary = rand() < 0.55;
		const x = Array.from({ length: n }, () =>
			binary ? between(rand, 0, 1) : pick(rand, REAL_INPUTS)
		);
		if (x.every((v) => v === 0)) continue;
		const w = x.map(() => (rand() < 0.65 ? 1 : -1) * tenths(rand, 5, 50));
		let b = (rand() < 0.75 ? -1 : 1) * tenths(rand, 5, 50);
		if (zeroTotal) {
			const dot = clean(neuronOutput({ w, b: 0, activation }, x).dot);
			// One decimal and within range, so it reads like the other biases.
			if (dot === 0 || Math.abs(dot) > 5 || clean(dot * 10) % 1 !== 0) continue;
			b = clean(-dot);
		}
		const problem = { x, w, b, activation, result: exactResult({ x, w, b, activation }) };
		last = problem;
		const raw = neuronOutput({ w, b, activation }, x).total;
		const t = problem.result.total;
		if (zeroTotal) {
			// The neuron tool computes in floating point: keep totals it also reads as ≤ 0.
			if (t === 0 && raw <= 0) return problem;
			continue;
		}
		const size = Math.abs(t);
		if (activation === 'sigmoid' ? size < 0.2 || size > 4 : size < 0.1 || size > 8) continue;
		if (t > 0 !== positive) continue;
		return problem;
	}
	return last!;
}

/** Non-constant two-input functions one line separates (slide 5's AND and OR first). */
export const SEPARABLE_TABLES: readonly TruthTable[] = [
	'0001',
	'0111',
	'1110',
	'1000',
	'0011',
	'0101',
	'1100',
	'1010',
	'0010',
	'0100',
	'1011',
	'1101'
];

/** Every two-input function in words, by truth table. */
const EXPRESSIONS: Readonly<Record<TruthTable, string>> = {
	'0000': 'always 0',
	'0001': 'x1 and x2',
	'0010': 'x1 and not x2',
	'0011': 'x1',
	'0100': 'x2 and not x1',
	'0101': 'x2',
	'0110': 'x1 xor x2',
	'0111': 'x1 or x2',
	'1000': 'not (x1 or x2)',
	'1001': 'x1 = x2',
	'1010': 'not x2',
	'1011': 'x1 or not x2',
	'1100': 'not x1',
	'1101': 'x2 or not x1',
	'1110': 'not (x1 and x2)',
	'1111': 'always 1'
};

/** "x1 and x2 (AND)" for the named functions, "x1 and not x2" for the others. */
export function functionText(table: TruthTable): string {
	const named = functionOf(table);
	if (named) return `${named.expression} (${named.name})`;
	return EXPRESSIONS[table] ?? `the function ${table}`;
}

function separableProblem(rand: Random): SeparableProblem {
	const table = rand() < 0.35 ? (rand() < 0.65 ? '0110' : '1001') : pick(rand, SEPARABLE_TABLES);
	return {
		kind: 'separable',
		table,
		separable: isLinearlySeparable(table),
		line: separatingLine(booleanExamples(table))
	};
}

/** Weights and biases of part 2: halves, added exactly in floating point. */
const halves = (rand: Random, lo: number, hi: number) => between(rand, lo * 2, hi * 2) / 2;

/** A sgn neuron on two inputs computing AND, OR, or something else. */
export function functionProblem(rand: Random, target: FunctionChoice): FunctionProblem {
	let w: [number, number] = [1, 1];
	let b = -1.5;
	for (let attempt = 0; attempt < 1000; attempt++) {
		if (target === 'neither' && rand() < 0.5) {
			// Any signs.
			w = [0, 0].map(() => (rand() < 0.5 ? 1 : -1) * halves(rand, 0.5, 3)) as [number, number];
			b = halves(rand, -4, 3);
		} else {
			w = [halves(rand, 0.5, 3), halves(rand, 0.5, 3)];
			const hi = Math.max(...w);
			const lo = Math.min(...w);
			// AND: −(w1 + w2) < b ≤ −max(w1, w2); OR: −min(w1, w2) < b ≤ 0; otherwise anything near.
			b =
				target === 'and'
					? halves(rand, -(w[0] + w[1]) + 0.5, -hi)
					: target === 'or'
						? halves(rand, -lo + 0.5, 0)
						: halves(rand, -(w[0] + w[1]) - 1, 1);
		}
		const table = neuronTable(w, b);
		const answer: FunctionChoice = table === '0001' ? 'and' : table === '0111' ? 'or' : 'neither';
		if (answer === target) break;
	}
	const checks = checkPoints(booleanExamples('0000'), w, b);
	const table = neuronTable(w, b);
	return {
		kind: 'function',
		w,
		b,
		totals: checks.map((c) => c.total),
		outputs: checks.map((c) => c.prediction),
		table,
		answer: table === '0001' ? 'and' : table === '0111' ? 'or' : 'neither'
	};
}

/** The activation a seed asks for, picked at random so the next one cannot be predicted. */
export function activationForSeed(seed: number): DrillActivation {
	return pick(seededRandom(seed * 7919 + 3), DRILL_ACTIVATIONS);
}

/** The kind of part 2 a seed asks for. */
export function lineKindForSeed(seed: number): LineKind {
	return pick(seededRandom(seed * 31 + 11), LINE_KINDS);
}

/** A drill for `seed`; the activation and the kind of part 2 default to the seed's. */
export function neuronDrill(
	seed: number,
	activation: DrillActivation = activationForSeed(seed),
	kind: LineKind = lineKindForSeed(seed)
): NeuronDrill {
	const rand = seededRandom(seed * 104729 + 23);
	const output = outputProblem(rand, activation);
	const lineRand = seededRandom(seed * 65537 + 5);
	const line =
		kind === 'separable'
			? separableProblem(lineRand)
			: functionProblem(lineRand, pick(lineRand, ['and', 'or', 'neither'] as const));
	return { seed, output, line };
}

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------

export interface NeuronAnswer {
	/** Part 1: the total w·x + b and the output. */
	total: string;
	output: string;
	/** Part 2, separable: yes/no and the weights. */
	separable: boolean | null;
	w1: string;
	w2: string;
	b: string;
	/** Part 2, function: the output for each input and the function. */
	outputs: readonly (1 | -1 | null)[];
	fn: FunctionChoice | null;
}

export function blankNeuronAnswer(): NeuronAnswer {
	return {
		total: '',
		output: '',
		separable: null,
		w1: '',
		w2: '',
		b: '',
		outputs: [null, null, null, null],
		fn: null
	};
}

export interface WeightsGrade {
	status: PartStatus;
	/** Some of w1, w2, b are blank or not numbers. */
	incomplete: boolean;
	/** Inputs (truth-table indices) where sgn(w·x + b) does not give the function's output. */
	wrongInputs: number[];
}

export interface NeuronGrade {
	total: NumberGrade;
	output: NumberGrade;
	/** Part 2, separable. `weights` is missing when no line exists and none was typed. */
	separable?: PartStatus;
	weights?: WeightsGrade;
	/** Part 2, function: indices of wrong or missing outputs. */
	outputs?: { status: PartStatus; wrong: number[] };
	fn?: PartStatus;
}

/** Grades typed weights by checking every input of the truth table. */
export function gradeWeights(
	table: TruthTable,
	typed: Pick<NeuronAnswer, 'w1' | 'w2' | 'b'>
): WeightsGrade {
	const values = [typed.w1, typed.w2, typed.b].map(readNumber);
	if (values.every((v) => v === null))
		return { status: 'blank', incomplete: false, wrongInputs: [] };
	if (values.some((v) => v === null || Number.isNaN(v)))
		return { status: 'wrong', incomplete: true, wrongInputs: [] };
	const [w1, w2, b] = values as number[];
	const wrongInputs = checkPoints(booleanExamples(table), [w1, w2], b).flatMap((c, i) =>
		c.correct ? [] : [i]
	);
	return { status: wrongInputs.length ? 'wrong' : 'right', incomplete: false, wrongInputs };
}

export function gradeNeuron(drill: NeuronDrill, answer: NeuronAnswer): NeuronGrade {
	const { result, activation } = drill.output;
	const grade: NeuronGrade = {
		total: gradeNumber(answer.total, result.total, NUMBER_TOLERANCE),
		output: gradeNumber(answer.output, result.output, activation === 'sgn' ? 0 : NUMBER_TOLERANCE)
	};
	const part = drill.line;
	if (part.kind === 'separable') {
		grade.separable = gradeChoice(answer.separable, part.separable);
		const weights = gradeWeights(part.table, answer);
		if (part.separable || weights.status !== 'blank') grade.weights = weights;
	} else {
		const given = answer.outputs;
		const blank = given.every((o) => o === null);
		const wrong = blank ? [] : part.outputs.flatMap((o, i) => (given[i] === o ? [] : [i]));
		grade.outputs = { status: blank ? 'blank' : wrong.length ? 'wrong' : 'right', wrong };
		grade.fn = gradeChoice(answer.fn, part.answer);
	}
	return grade;
}

/** An input as a point: (0, 1). */
export const inputText = (i: number) => `(${BOOLEAN_INPUTS[i][0]}, ${BOOLEAN_INPUTS[i][1]})`;

const listText = (items: string[]) =>
	items.length <= 1
		? items.join('')
		: `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

/** One feedback line per part, without giving the answers away. */
export function neuronFeedback(drill: NeuronDrill, grade: NeuronGrade): FeedbackLine[] {
	const lines = [numberLine('w·x + b', grade.total), numberLine('Output', grade.output)];
	if (
		drill.output.activation === 'sgn' &&
		grade.output.status === 'wrong' &&
		!grade.output.unreadable
	)
		lines[1].text = 'Output: wrong (sgn gives +1 or −1).';
	if (grade.separable) lines.push(line('Linearly separable', grade.separable));
	if (grade.weights) {
		const w = grade.weights;
		lines.push(
			w.incomplete
				? { status: 'wrong', text: 'Weights: write numbers for w1, w2 and b.' }
				: line(
						'Weights',
						w.status,
						`sgn(w1·x1 + w2·x2 + b) gets ${listText(w.wrongInputs.map(inputText))} wrong.`
					)
		);
	}
	if (grade.outputs) {
		const o = grade.outputs;
		lines.push(line('Outputs', o.status, `${o.wrong.length} of 4 wrong (outlined in red).`));
	}
	if (grade.fn) lines.push(line('Function', grade.fn));
	return lines;
}

// ---------------------------------------------------------------------------
// The worked solution
// ---------------------------------------------------------------------------

/** Each product, then the bias as a weight on the constant input 1: "1.0×3.7 = 3.7". */
export function productTexts(p: Pick<OutputProblem, 'x' | 'w' | 'b' | 'result'>): string[] {
	const terms = sumText(p.x, p.w, p.b).split(' + ');
	const values = [...p.result.products, p.b];
	return terms.map((t, i) => `${t} = ${totalText(values[i])}`);
}

/** The sum of the products and the bias: "3.7 + 0.0 + (−1.5) = 2.2". */
export function totalWork(p: Pick<OutputProblem, 'b' | 'result'>): string {
	const parts = [...p.result.products, p.b].map((v, i) =>
		i ? factor(totalText(v)) : totalText(v)
	);
	return `${parts.join(' + ')} = ${totalText(p.result.total)}`;
}

/**
 * sigmoid worked out as in the slide 9 notes, sigmoid(2.2) = 1 / (1 + e^−2.2)
 * = 1 / (1 + 0.1108) = 0.9002: the total, the power of e, e to that power, and
 * the output with four decimals.
 */
export function sigmoidWork(total: number): {
	z: string;
	power: string;
	exp: string;
	output: string;
} {
	const z = totalText(total);
	return {
		z,
		power: z.startsWith('−') ? z.slice(1) : total === 0 ? '0' : `−${z}`,
		exp: formatNumber(Math.exp(-total), 4),
		output: formatFixed(1 / (1 + Math.exp(-total)), 4)
	};
}

export interface FunctionRow {
	/** "(0, 1)". */
	input: string;
	/** "0.0×1.0 + 1.0×1.5 + 1×(−1.5) = 0.0". */
	work: string;
	total: number;
	/** "+1" or "−1". */
	output: string;
	/** The truth-table value, "1" or "0". */
	value: string;
}

/** The four rows of part 2's function kind (and of a line checked on a truth table). */
export function functionRows(w: readonly number[], b: number): FunctionRow[] {
	return checkPoints(booleanExamples('0000'), w, b).map((c, i) => ({
		input: inputText(i),
		work: `${sumText([...BOOLEAN_INPUTS[i]], w, b)} = ${totalText(c.total)}`,
		total: c.total,
		output: formatSign(c.prediction),
		value: c.prediction === 1 ? '1' : '0'
	}));
}

/** "w1 = 1, w2 = 1, b = −1.5". */
export function weightsText(w: readonly number[], b: number): string {
	return `w1 = ${formatNumber(w[0])}, w2 = ${formatNumber(w[1])}, b = ${formatNumber(b)}`;
}

/** The inputs with output 1 and those with output 0, as point lists: ["(0, 1) and (1, 0)", …]. */
export function pointsByOutput(table: TruthTable): { ones: string; zeros: string } {
	const of = (v: string) => listText([...table].flatMap((c, i) => (c === v ? [inputText(i)] : [])));
	return { ones: of('1'), zeros: of('0') };
}
