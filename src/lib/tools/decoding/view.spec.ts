import { describe, expect, it } from 'vitest';
import { DEFAULT_DECODING, decide, generate, type DecodingSettings } from '$lib/theory/llm';
import { SLIDE_33_TEXT, SLIDE_34_TEXT } from './state';
import {
	METHOD_TABLE,
	countsFor,
	decisionRows,
	distributionView,
	listWords,
	methodRule,
	passesAt,
	textPieces
} from './view';

const s = (patch: Partial<DecodingSettings>) => ({ ...DEFAULT_DECODING, ...patch });

describe('decisionRows', () => {
	it('lists tokens in rank order with the kept set and draw intervals', () => {
		const tokens = ['b', 'a', 'other'];
		const d = decide([0.2, 0.7, 0.1], s({ method: 'top-k', k: 2 }));
		const rows = decisionRows(tokens, d);
		expect(rows.map((r) => r.token)).toEqual(['a', 'b', 'other']);
		expect(rows.map((r) => r.kept)).toEqual([true, true, false]);
		expect(rows[0].interval?.from).toBe(0);
		expect(rows[2].interval).toBeNull();
		expect(rows[2].bucket).toBe(true);
		expect(rows[1].cumulative).toBeCloseTo(0.9, 12);
	});
});

describe('method text', () => {
	it('uses the slide 33 table', () => {
		expect(METHOD_TABLE.map((m) => m.method)).toEqual(['greedy', 'sampling', 'top-k', 'top-p']);
		expect(methodRule(s({ method: 'greedy' }))).toBe('always the top token');
		expect(methodRule(s({ method: 'top-k', k: 2 }))).toBe('sample among the k likeliest (k = 2)');
		expect(methodRule(s({ method: 'top-p', p: 0.9 }))).toBe(
			'sample from the smallest set adding to p (p = 0.9)'
		);
		expect(listWords(['mat'])).toBe('mat');
		expect(listWords(['mat', 'floor', 'sofa'])).toBe('mat, floor and sofa');
		expect(listWords([])).toBe('');
	});
});

describe('passesAt', () => {
	it('follows the slide 5 run step by step', () => {
		const r = generate('The cat sat', { ...DEFAULT_DECODING, seed: 1, maxTokens: 3 });
		expect(passesAt(r, 0)).toEqual([]);
		const two = passesAt(r, 2);
		expect(two).toHaveLength(1);
		expect(two[0]).toMatchObject({ pass: 1, token: 'on', appended: false });
		expect(two[0].p).toBeCloseTo(0.7, 12);
		expect(passesAt(r, 3)[0].appended).toBe(true);
		expect(passesAt(r, 99).map((p) => p.token)).toEqual(['on', 'the', 'mat']);
	});
});

describe('distributionView', () => {
	it('decides on the parsed distribution and draws with the seed', () => {
		const v = distributionView(SLIDE_33_TEXT, 'probabilities', s({ method: 'greedy' }), 1);
		expect(v.tokens).toEqual(['mat', 'floor', 'sofa', 'roof', 'other']);
		expect(v.picked).toBe(0);
		expect(v.u).toBeGreaterThanOrEqual(0);
		const scores = distributionView(SLIDE_34_TEXT, 'scores', s({ method: 'sampling' }), 1);
		expect(scores.decision?.base.map((p) => p.toFixed(3))).toEqual([
			'0.644',
			'0.237',
			'0.087',
			'0.032'
		]);
		const bad = distributionView('mat', 'probabilities', s({}), 1);
		expect(bad.decision).toBeNull();
		expect(bad.picked).toBeNull();
	});

	it('countsFor follows the row order', () => {
		const v = distributionView(SLIDE_33_TEXT, 'probabilities', s({ method: 'sampling' }), 1);
		const rows = decisionRows(v.tokens!, v.decision!);
		const counts = countsFor(rows, v.decision!, 1, 100);
		expect(counts.reduce((a, b) => a + b, 0)).toBe(100);
		expect(counts).toHaveLength(5);
	});
});

describe('textPieces', () => {
	it('shows the blank, the pending pick and the new token', () => {
		const r = generate('The cat sat', { ...DEFAULT_DECODING, seed: 1, maxTokens: 3 });
		const show = (i: number) => textPieces(r, i).map((p) => `${p.kind}:${p.text}`);
		expect(show(0)).toEqual(['prompt:The cat sat']);
		expect(show(1)).toEqual(['prompt:The cat sat', 'blank: ___']);
		expect(show(2)).toEqual(['prompt:The cat sat', 'pending: on']);
		expect(show(3)).toEqual(['prompt:The cat sat', 'new: on']);
		expect(show(4)).toEqual(['prompt:The cat sat', 'token: on', 'blank: ___']);
		expect(show(99)).toEqual(['prompt:The cat sat', 'token: on', 'token: the', 'token: mat']);
		const end = generate('The cat sat', { ...DEFAULT_DECODING, seed: 1, maxTokens: 8 });
		expect(textPieces(end, 99).at(-1)).toEqual({ text: '.', kind: 'token' });
	});
});
