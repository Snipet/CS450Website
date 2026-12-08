import { describe, expect, it } from 'vitest';
import {
	attend,
	attentionMatrix,
	attentionSteps,
	causalMask,
	dot,
	progressAt,
	toyVectors,
	weightedSum,
	type AttentionInput
} from './attention';

/** Slide 18: the query for "it" against animal, street, tired. */
const SLIDE_18: AttentionInput = {
	query: [1, 1],
	words: [
		{ word: 'animal', key: [2, 1], value: [1, 0] },
		{ word: 'street', key: [0, 1], value: [0, 1] },
		{ word: 'tired', key: [1, 1], value: [1, 1] }
	]
};
const r = (xs: number[], dp: number) => xs.map((x) => Number(x.toFixed(dp)));

describe('attend', () => {
	it('reproduces slide 18 exactly', () => {
		const a = attend(SLIDE_18);
		expect(a.dots).toEqual([3, 1, 2]);
		expect(a.scores).toEqual([3, 1, 2]);
		expect(r(a.exps, 2)).toEqual([20.09, 2.72, 7.39]);
		expect(a.total.toFixed(2)).toBe('30.19');
		expect(a.weights.map((w) => w.toFixed(3))).toEqual(['0.665', '0.090', '0.245']);
		expect(a.output.map((x) => x.toFixed(2))).toEqual(['0.91', '0.33']);
		expect(r(a.output, 5)).toEqual([0.90997, 0.33476]);
		expect(a.divisor).toBe(1);
		expect(a.dk).toBe(2);
	});

	it('divides by √d_k = √2 when scaling (slide 64 notes)', () => {
		const a = attend(SLIDE_18, { scale: true });
		expect(a.divisor).toBeCloseTo(Math.SQRT2, 12);
		expect(r(a.scores, 4)).toEqual([2.1213, 0.7071, 1.4142]);
		expect(a.weights.map((w) => w.toFixed(3))).toEqual(['0.576', '0.140', '0.284']);
		expect(a.output.map((x) => x.toFixed(3))).toEqual(['0.860', '0.424']);
	});

	it('equal scores give the plain average of the values (slides 18, 22)', () => {
		const equal = {
			query: [1, 1],
			words: SLIDE_18.words.map((w) => ({ ...w, key: [1, 1] }))
		};
		const a = attend(equal);
		for (const w of a.weights) expect(w).toBeCloseTo(1 / 3, 12);
		expect(a.output.map((x) => x.toFixed(3))).toEqual(['0.667', '0.667']);
	});

	it('a masked word gets score −∞ and weight 0', () => {
		const masked = {
			...SLIDE_18,
			words: SLIDE_18.words.map((w) => (w.word === 'tired' ? { ...w, masked: true } : w))
		};
		const a = attend(masked);
		expect(a.scores[2]).toBe(-Infinity);
		expect(a.exps[2]).toBe(0);
		expect(a.weights[2]).toBe(0);
		expect(a.weights.map((w) => w.toFixed(3))).toEqual(['0.881', '0.119', '0.000']);
		expect(a.output.map((x) => x.toFixed(2))).toEqual(['0.88', '0.12']);
	});
});

describe('attentionSteps and progressAt', () => {
	it('follows slide 17: score, softmax, mix, output', () => {
		const a = attend(SLIDE_18);
		const steps = attentionSteps(SLIDE_18, a);
		expect(steps.map((s) => s.kind)).toEqual([
			'start',
			'score',
			'score',
			'score',
			'exp',
			'weights',
			'mix',
			'mix',
			'mix',
			'output'
		]);
		const scaled = attentionSteps(SLIDE_18, attend(SLIDE_18, { scale: true }));
		expect(scaled.map((s) => s.kind)).toContain('scale');
		const p = progressAt(SLIDE_18, a, steps, 7);
		expect(p).toMatchObject({ scored: 3, exps: true, weights: true, mixed: 2, done: false });
		expect(r(p.partial, 3)).toEqual([0.665, 0.09]);
		expect(progressAt(SLIDE_18, a, steps, 0)).toMatchObject({ scored: 0, mixed: 0 });
		expect(progressAt(SLIDE_18, a, steps, 0).partial).toEqual([0, 0]);
		expect(progressAt(SLIDE_18, a, steps, 99).done).toBe(true);
	});

	it('adds a mask step when a word is masked', () => {
		const masked = {
			...SLIDE_18,
			words: [{ ...SLIDE_18.words[0], masked: true }, SLIDE_18.words[1]]
		};
		const steps = attentionSteps(masked, attend(masked));
		expect(steps.find((s) => s.kind === 'mask')).toEqual({ kind: 'mask', words: [0] });
		expect(progressAt(masked, attend(masked), steps, 4).masked).toBe(true);
	});
});

describe('vectors', () => {
	it('dot and weightedSum', () => {
		expect(dot([1, 1], [2, 1])).toBe(3);
		expect(() => dot([1], [1, 2])).toThrow(RangeError);
		expect(
			weightedSum(
				[0.5, 0.5],
				[
					[1, 0],
					[0, 1]
				]
			)
		).toEqual([0.5, 0.5]);
		expect(weightedSum([], [])).toEqual([]);
	});
});

describe('causalMask', () => {
	it('allows each token itself and earlier tokens (slide 20: 15 of 25)', () => {
		const m = causalMask(5);
		expect(m.map((row) => row.map((x) => (x ? '✓' : ' ')).join(''))).toEqual([
			'✓    ',
			'✓✓   ',
			'✓✓✓  ',
			'✓✓✓✓ ',
			'✓✓✓✓✓'
		]);
		expect(m.flat().filter(Boolean)).toHaveLength(15);
		expect(causalMask(0)).toEqual([]);
	});
});

describe('attentionMatrix', () => {
	it('sets scores above the diagonal to −∞ and softmaxes each row', () => {
		const Q = [
			[1, 0],
			[0, 1],
			[1, 1]
		];
		const m = attentionMatrix(Q, Q, Q);
		expect(m.scores[0]).toEqual([1, -Infinity, -Infinity]);
		expect(m.weights[0]).toEqual([1, 0, 0]);
		expect(m.weights[1][2]).toBe(0);
		for (const row of m.weights) expect(row.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
		expect(m.outputs[0]).toEqual([1, 0]);
		const open = attentionMatrix(Q, Q, Q, { causal: false });
		expect(open.weights[0][2]).toBeGreaterThan(0);
		const scaled = attentionMatrix(Q, Q, Q, { scale: true });
		expect(scaled.divisor).toBeCloseTo(Math.SQRT2, 12);
	});

	it('with equal scores row i averages its first i values', () => {
		const Z = [
			[0, 0],
			[0, 0],
			[0, 0]
		];
		const m = attentionMatrix(Z, Z, [
			[3, 0],
			[0, 3],
			[3, 3]
		]);
		expect(m.weights.map((row) => row.map((w) => Number(w.toFixed(3))))).toEqual([
			[1, 0, 0],
			[0.5, 0.5, 0],
			[0.333, 0.333, 0.333]
		]);
		expect(m.outputs[2]).toEqual([2, 2]);
		expect(attentionMatrix([], [], []).n).toBe(0);
	});
});

describe('toyVectors', () => {
	it('is deterministic, case-sensitive, and uses the steps −1 … 1', () => {
		expect(toyVectors('cat')).toEqual(toyVectors('cat'));
		expect(toyVectors('The')).not.toEqual(toyVectors('the'));
		const v = toyVectors('sat');
		for (const x of [...v.q, ...v.k, ...v.v]) expect([-1, -0.5, 0, 0.5, 1]).toContain(x);
		expect(v.q).toHaveLength(2);
	});
});
