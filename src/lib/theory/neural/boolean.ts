/**
 * Boolean functions of two inputs and linear separability (Neural Networks,
 * slide 5: "A single neuron draws one straight line: AND and OR work, XOR
 * doesn't").
 *
 * A truth table is four characters 0/1, the outputs for (x1, x2) = (0, 0),
 * (0, 1), (1, 0), (1, 1) in that order: AND `0001`, OR `0111`, XOR `0110`.
 * As training examples, an output 1 is the label +1 and 0 is −1, the two
 * values of sgn (slide 3).
 */
import type { Citation } from '$lib/lectures';
import { cleanSum } from './neuron';

/** The four inputs (x1, x2) in truth-table order. */
export const BOOLEAN_INPUTS: readonly (readonly [number, number])[] = [
	[0, 0],
	[0, 1],
	[1, 0],
	[1, 1]
];

export type TruthTable = string;

export interface BooleanFunction {
	id: string;
	/** "AND". */
	name: string;
	/** As on the slide's panel: "x1 and x2". */
	expression: string;
	table: TruthTable;
	cite?: Citation;
}

const SLIDE_5: Citation = { deck: 'neural-nets', slide: 5 };

/** The slide's three functions first, then the other two-input functions with names. */
export const BOOLEAN_FUNCTIONS: readonly BooleanFunction[] = [
	{ id: 'and', name: 'AND', expression: 'x1 and x2', table: '0001', cite: SLIDE_5 },
	{ id: 'or', name: 'OR', expression: 'x1 or x2', table: '0111', cite: SLIDE_5 },
	{ id: 'xor', name: 'XOR', expression: 'x1 xor x2', table: '0110', cite: SLIDE_5 },
	{ id: 'nand', name: 'NAND', expression: 'not (x1 and x2)', table: '1110' },
	{ id: 'nor', name: 'NOR', expression: 'not (x1 or x2)', table: '1000' },
	{ id: 'xnor', name: 'XNOR', expression: 'x1 = x2', table: '1001' }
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

/** The function in words: "x1 and x2", "x1 and not x2", "always 1". */
export function expressionOf(table: TruthTable): string {
	return EXPRESSIONS[table] ?? `the function ${table}`;
}

export const isTruthTable = (v: unknown): v is TruthTable =>
	typeof v === 'string' && /^[01]{4}$/.test(v);

/** The named function with this table, if any. */
export function functionOf(table: TruthTable): BooleanFunction | undefined {
	return BOOLEAN_FUNCTIONS.find((f) => f.table === table);
}

/** The table with output i flipped. */
export function toggleOutput(table: TruthTable, i: number): TruthTable {
	if (i < 0 || i >= table.length) return table;
	return table.slice(0, i) + (table[i] === '1' ? '0' : '1') + table.slice(i + 1);
}

/** A training example: inputs and a label of +1 or −1. */
export interface LabeledPoint {
	x: readonly number[];
	y: 1 | -1;
}

/** The four rows of a truth table as examples: output 1 → +1, 0 → −1. */
export function booleanExamples(table: TruthTable): LabeledPoint[] {
	return BOOLEAN_INPUTS.map((x, i) => ({ x, y: table[i] === '1' ? 1 : -1 }));
}

export interface PointCheck {
	/** w·x + b. */
	total: number;
	/** sgn(total). */
	prediction: 1 | -1;
	correct: boolean;
}

/** sgn(w·x + b) for each example (the total cleaned with `cleanSum`), and whether it matches the label. */
export function checkPoints(
	points: readonly LabeledPoint[],
	w: readonly number[],
	b: number
): PointCheck[] {
	return points.map((p) => {
		const total = cleanSum(p.x.reduce((s, xi, i) => s + xi * (w[i] ?? 0), b));
		const prediction: 1 | -1 = total > 0 ? 1 : -1;
		return { total, prediction, correct: prediction === p.y };
	});
}

/**
 * The truth table a sgn neuron with weights (w1, w2) and bias b computes on
 * the four Boolean inputs: output +1 → 1, −1 → 0 (a total of exactly 0 gives
 * −1, slide 3). w = (1, 1) gives AND with b = −1.5 (and with b = −1, where
 * (0, 1) and (1, 0) total exactly 0) and OR with b = −0.5.
 */
export function neuronTable(w: readonly number[], b: number): TruthTable {
	return checkPoints(booleanExamples('0000'), w, b)
		.map((c) => (c.prediction === 1 ? '1' : '0'))
		.join('');
}

export interface SeparatingLine {
	/** Weights (w1, w2): sgn(w1·x1 + w2·x2 + b) gives every label. */
	w: [number, number];
	b: number;
	/** Distance from the line to the nearest point (Infinity when one class is empty). */
	margin: number;
}

/**
 * A straight line w1·x1 + w2·x2 + b = 0 with every +1 example on its positive
 * side and every −1 example on its negative side, or null when no line
 * separates the labels (XOR). The search is exact for two inputs: two finite
 * point sets are strictly separable exactly when some direction along or
 * across a line through two of the points separates their projections, so
 * each such direction is tried and the one with the widest margin is kept
 * (the first on ties). The bias puts the line halfway between the classes:
 * AND gives x1 + x2 − 1.5, OR x1 + x2 − 0.5, the lines of the slide 5 figure.
 * A function with one output for every input gets w = (0, 0) and b = ±1.
 */
export function separatingLine(points: readonly LabeledPoint[]): SeparatingLine | null {
	const pos = points.filter((p) => p.y === 1);
	const neg = points.filter((p) => p.y === -1);
	if (!pos.length || !neg.length) return { w: [0, 0], b: pos.length ? 1 : -1, margin: Infinity };
	const axes: [number, number][] = [];
	for (let i = 0; i < points.length; i++)
		for (let j = i + 1; j < points.length; j++) {
			const dx = (points[j].x[0] ?? 0) - (points[i].x[0] ?? 0);
			const dy = (points[j].x[1] ?? 0) - (points[i].x[1] ?? 0);
			if (dx === 0 && dy === 0) continue;
			for (const a of [
				[dx, dy],
				[-dy, dx]
			] as [number, number][])
				axes.push(a, [-a[0], -a[1]]);
		}
	let best: SeparatingLine | null = null;
	const proj = (a: [number, number], p: LabeledPoint) =>
		a[0] * (p.x[0] ?? 0) + a[1] * (p.x[1] ?? 0);
	for (const a of axes) {
		const lowPos = Math.min(...pos.map((p) => proj(a, p)));
		const highNeg = Math.max(...neg.map((p) => proj(a, p)));
		if (lowPos <= highNeg + 1e-12) continue;
		const margin = (lowPos - highNeg) / 2 / Math.hypot(a[0], a[1]);
		if (!best || margin > best.margin + 1e-12) {
			best = { w: [a[0] + 0, a[1] + 0], b: -(lowPos + highNeg) / 2, margin };
		}
	}
	return best;
}

/** Whether a single neuron (one straight line) can compute the truth table. */
export function isLinearlySeparable(table: TruthTable): boolean {
	return separatingLine(booleanExamples(table)) !== null;
}
