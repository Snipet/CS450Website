import { describe, expect, it } from 'vitest';
import {
	DEFAULT_DECODING,
	decide,
	generate,
	type DecodingSettings,
	type GenerationResult
} from '$lib/theory/llm';
import { describePick, describeResult, describeStep, quote } from './describe';

const run = (
	prompt: string,
	patch: Partial<DecodingSettings & { seed: number; maxTokens: number }>
) => generate(prompt, { ...DEFAULT_DECODING, seed: 1, maxTokens: 3, ...patch });
const all = (r: GenerationResult) => r.steps.map((_, i) => describeStep(r, i));

describe('describeStep', () => {
	it('narrates the slide 5 trace', () => {
		expect(all(run('The cat sat', {}))).toEqual([
			'Start with the prompt “The cat sat”.',
			'Pass 1: the model gives a probability for every next token after “The cat sat”: on 0.70, down 0.20, still 0.10.',
			'Greedy picks the top token: on (0.70).',
			'Append “on”: “The cat sat on”.',
			'Pass 2: the model gives a probability for every next token after “The cat sat on”: the 0.80, a 0.15, my 0.05.',
			'Greedy picks the top token: the (0.80).',
			'Append “the”: “The cat sat on the”.',
			'Pass 3: the model gives a probability for every next token after “The cat sat on the”: mat 0.40, floor 0.25, sofa 0.15, roof 0.10, bed 0.05, other 0.05.',
			'Greedy picks the top token: mat (0.40).',
			'Append “mat”: “The cat sat on the mat”.',
			'Stop after 3 passes, the limit for this run: one model pass per new token.'
		]);
	});

	it('mentions the temperature and the end of a sentence', () => {
		const r = run('The cat sat', { method: 'sampling', temperature: 0.5, maxTokens: 8 });
		expect(describeStep(r, 1)).toContain(
			'Divided by T = 0.5 before the softmax, the scores give on 0.907'
		);
		expect(describeStep(r, r.steps.length - 1)).toMatch(
			/^The sentence ends with “\.”: stop after \d passes\.$/
		);
		expect(describeStep(r, 99)).toBe(describeStep(r, r.steps.length - 1));
	});

	it('handles a missing entry and multi-line prompts', () => {
		expect(all(run('Hello', {}))).toEqual([
			'Start with the prompt “Hello”.',
			'The toy model has no entry for “Hello”.'
		]);
		expect(quote('a\nb =>')).toBe('“…b =>”');
	});
});

describe('describePick', () => {
	const tokens = ['mat', 'floor', 'sofa', 'roof', 'other'];
	const probs = [0.4, 0.25, 0.15, 0.1, 0.1];
	const s = (patch: Partial<DecodingSettings>) => ({ ...DEFAULT_DECODING, ...patch });

	it('sampling names the interval the draw falls in', () => {
		const d = decide(probs, s({ method: 'sampling' }));
		expect(describePick(tokens, d, 0.5, 1)).toBe(
			'Sampling draws u = 0.500: it falls in [0.400, 0.650), so the pick is floor (probability 0.25).'
		);
		expect(describePick(tokens, d, 0.95, 4)).toContain(
			'“other” stands for every other token of the vocabulary.'
		);
	});

	it('top-k and top-p list the kept set renormalized', () => {
		expect(describePick(tokens, decide(probs, s({ method: 'top-k', k: 2 })), 0.1, 0)).toBe(
			'Top-k with k = 2 keeps mat and floor, renormalized to 0.615 and 0.385; the draw u = 0.100 picks mat.'
		);
		expect(describePick(tokens, decide(probs, s({ method: 'top-p', p: 0.9 })), 0.1, 0)).toBe(
			'Top-p with p = 0.9 keeps mat, floor, sofa and roof (they add to 0.90), renormalized to 0.444, 0.278, 0.167 and 0.111; the draw u = 0.100 picks mat.'
		);
		expect(describePick(tokens, decide(probs, s({ method: 'top-k', k: 1 })), 0.7, 0)).toBe(
			'Top-k with k = 1 keeps only mat, so the draw u = 0.700 picks mat.'
		);
	});
});

describe('describeResult', () => {
	it('summarizes the run', () => {
		expect(describeResult(run('The cat sat', {}))).toBe(
			'Generated “on the mat” in 3 passes: “The cat sat on the mat”.'
		);
		expect(describeResult(run('The cat sat', { maxTokens: 8 }))).toBe(
			'Generated “on the mat.” in 4 passes: “The cat sat on the mat.”.'
		);
		expect(describeResult(run('Hello', {}))).toBe('No tokens were appended.');
	});
});
