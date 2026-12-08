import { describe, expect, it } from 'vitest';
import {
	BOOLEAN_FUNCTIONS,
	BOOLEAN_INPUTS,
	booleanExamples,
	checkPoints,
	expressionOf,
	functionOf,
	isLinearlySeparable,
	isTruthTable,
	neuronTable,
	separatingLine,
	toggleOutput,
	type LabeledPoint
} from './boolean';

const ALL_TABLES = Array.from({ length: 16 }, (_, i) => i.toString(2).padStart(4, '0'));

describe('Boolean functions of two inputs (slide 5)', () => {
	it('lists the slide functions first, in truth-table order', () => {
		expect(BOOLEAN_INPUTS).toEqual([
			[0, 0],
			[0, 1],
			[1, 0],
			[1, 1]
		]);
		expect(BOOLEAN_FUNCTIONS.slice(0, 3).map((f) => [f.name, f.expression, f.table])).toEqual([
			['AND', 'x1 and x2', '0001'],
			['OR', 'x1 or x2', '0111'],
			['XOR', 'x1 xor x2', '0110']
		]);
		for (const f of BOOLEAN_FUNCTIONS) expect(isTruthTable(f.table)).toBe(true);
		expect(functionOf('0110')?.id).toBe('xor');
		expect(functionOf('0010')).toBeUndefined();
	});

	it('writes every two-input function in words that compute its table', () => {
		const evaluate = (words: string, x1: number, x2: number): boolean => {
			const js = words
				.replace('always 0', 'false')
				.replace('always 1', 'true')
				.replace(/\band\b/g, '&&')
				.replace(/\bor\b/g, '||')
				.replace(/\bxor\b/g, '!==')
				.replace(/\bnot\b/g, '!')
				.replace(' = ', ' === ');
			return Boolean(new Function('x1', 'x2', `return ${js};`)(x1, x2));
		};
		for (const table of ALL_TABLES) {
			const words = expressionOf(table);
			const computed = BOOLEAN_INPUTS.map(([a, b]) => (evaluate(words, a, b) ? '1' : '0')).join('');
			expect(computed, words).toBe(table);
		}
		for (const f of BOOLEAN_FUNCTIONS) expect(expressionOf(f.table)).toBe(f.expression);
		expect(expressionOf('0010')).toBe('x1 and not x2');
		expect(expressionOf('01')).toBe('the function 01');
	});

	it('validates and toggles truth tables', () => {
		expect(isTruthTable('0101')).toBe(true);
		for (const bad of ['010', '01011', '0121', 5, null]) expect(isTruthTable(bad)).toBe(false);
		expect(toggleOutput('0001', 0)).toBe('1001');
		expect(toggleOutput('0001', 3)).toBe('0000');
		expect(toggleOutput('0001', 4)).toBe('0001');
	});

	it('turns outputs 1 and 0 into labels +1 and −1', () => {
		expect(booleanExamples('0110').map((e) => e.y)).toEqual([-1, 1, 1, -1]);
		expect(booleanExamples('0110')[2].x).toEqual([1, 0]);
	});

	it('checks sgn(w·x + b) against each label', () => {
		const checks = checkPoints(booleanExamples('0001'), [1, 1], -1.5);
		expect(checks.map((c) => c.total)).toEqual([-1.5, -0.5, -0.5, 0.5]);
		expect(checks.every((c) => c.correct)).toBe(true);
		const xor = checkPoints(booleanExamples('0110'), [1, 1], -0.5);
		expect(xor.map((c) => c.correct)).toEqual([true, true, true, false]);
		// total 0 is −1
		expect(checkPoints(booleanExamples('0111'), [1, 1], 0)[0].prediction).toBe(-1);
	});

	it('reads the truth table a sgn neuron computes, a total of 0 giving output 0', () => {
		expect(neuronTable([1, 1], -1.5)).toBe('0001');
		expect(neuronTable([1, 1], -0.5)).toBe('0111');
		// (0, 1) and (1, 0) total exactly 0: sgn gives −1, so still AND
		expect(neuronTable([1, 1], -1)).toBe('0001');
		expect(neuronTable([1, 1], 0)).toBe('0111');
		expect(neuronTable([-1, -1], 1.5)).toBe('1110');
		expect(neuronTable([2, 0.5], -1)).toBe('0011');
		expect(neuronTable([0, 0], 1)).toBe('1111');
		for (const t of ALL_TABLES.filter(isLinearlySeparable)) {
			const line = separatingLine(booleanExamples(t))!;
			expect(neuronTable(line.w, line.b)).toBe(t);
		}
	});

	it('finds the lines of the slide 5 figure for AND and OR, and none for XOR', () => {
		const and = separatingLine(booleanExamples('0001'))!;
		expect(and).toMatchObject({ w: [1, 1], b: -1.5 });
		expect(and.margin).toBeCloseTo(Math.SQRT1_2 / 2, 12);
		expect(separatingLine(booleanExamples('0111'))).toMatchObject({ w: [1, 1], b: -0.5 });
		expect(separatingLine(booleanExamples('0110'))).toBeNull();
		expect(isLinearlySeparable('0110')).toBe(false);
		expect(isLinearlySeparable('1001')).toBe(false);
	});

	it('separates 14 of the 16 two-input functions, with every point right', () => {
		const separable = ALL_TABLES.filter(isLinearlySeparable);
		expect(separable).toHaveLength(14);
		expect(ALL_TABLES.filter((t) => !isLinearlySeparable(t))).toEqual(['0110', '1001']);
		for (const t of separable) {
			const line = separatingLine(booleanExamples(t))!;
			expect(checkPoints(booleanExamples(t), line.w, line.b).every((c) => c.correct)).toBe(true);
		}
		expect(separatingLine(booleanExamples('0000'))).toEqual({ w: [0, 0], b: -1, margin: Infinity });
		expect(separatingLine(booleanExamples('1111'))).toEqual({ w: [0, 0], b: 1, margin: Infinity });
	});

	it('handles collinear and repeated points', () => {
		const line: LabeledPoint[] = [
			{ x: [0, 0], y: -1 },
			{ x: [1, 1], y: -1 },
			{ x: [2, 2], y: 1 },
			{ x: [3, 3], y: 1 }
		];
		const sep = separatingLine(line)!;
		expect(checkPoints(line, sep.w, sep.b).every((c) => c.correct)).toBe(true);
		const mixed: LabeledPoint[] = [
			{ x: [0, 0], y: -1 },
			{ x: [1, 1], y: 1 },
			{ x: [2, 2], y: -1 }
		];
		expect(separatingLine(mixed)).toBeNull();
		const same: LabeledPoint[] = [
			{ x: [1, 1], y: -1 },
			{ x: [1, 1], y: 1 }
		];
		expect(separatingLine(same)).toBeNull();
	});
});
