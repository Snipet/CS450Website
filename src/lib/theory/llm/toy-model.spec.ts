import { describe, expect, it } from 'vitest';
import { DEFAULT_DECODING } from './decoding';
import {
	END,
	MAX_GENERATED,
	OTHER,
	TOY_MODEL,
	TOY_PROMPTS,
	appendToken,
	generate,
	predict,
	toyPrompt,
	type GenerationOptions
} from './toy-model';

const opts = (patch: Partial<GenerationOptions> = {}): GenerationOptions => ({
	...DEFAULT_DECODING,
	seed: 1,
	maxTokens: 3,
	...patch
});

describe('toy model table', () => {
	it('has the slide 4 distribution for "The cat sat on the"', () => {
		const e = predict('The cat sat on the')!;
		expect(e.fromSlide).toBe(true);
		expect(e.next.map((n) => [n.token, n.p])).toEqual([
			['mat', 0.4],
			['floor', 0.25],
			['sofa', 0.15],
			['roof', 0.1],
			['bed', 0.05],
			[OTHER, 0.05]
		]);
	});

	it('every distribution sums to 1 and every context is unique', () => {
		for (const e of TOY_MODEL) expect(e.next.reduce((a, n) => a + n.p, 0)).toBeCloseTo(1, 12);
		expect(new Set(TOY_MODEL.map((e) => e.context)).size).toBe(TOY_MODEL.length);
	});

	it('puts the slides’ picks on top', () => {
		const top = (c: string) => predict(c)!.next[0].token;
		expect(top('The cat sat')).toBe('on');
		expect(top('The cat sat on')).toBe('the');
		expect(top('The capital of France is')).toBe('Paris');
		expect(top('She poured the water, so the glass was')).toBe('full');
		expect(top('12 + 7 =')).toBe('19');
		expect(top('def add(a, b): return')).toBe('a');
		expect(predict('nothing here')).toBeNull();
	});

	it('lists prompts that are all in the table', () => {
		for (const p of TOY_PROMPTS) expect(predict(p.text)).not.toBeNull();
		expect(toyPrompt('cat')?.text).toBe('The cat sat');
		expect(toyPrompt('nope')).toBeUndefined();
	});

	it('few-shot prompts make the translation more likely', () => {
		const pFromage = (id: string) => predict(toyPrompt(id)!.text)!.next[0];
		expect(pFromage('zero-shot').token).toBe('fromage');
		expect(pFromage('zero-shot').p).toBeLessThan(pFromage('one-shot').p);
		expect(pFromage('one-shot').p).toBeLessThan(pFromage('few-shot').p);
	});
});

describe('appendToken', () => {
	it('adds a space before words and none before punctuation', () => {
		expect(appendToken('The cat sat', 'on')).toBe('The cat sat on');
		expect(appendToken('The cat sat on the mat', END)).toBe('The cat sat on the mat.');
		expect(appendToken('', 'The')).toBe('The');
	});
});

describe('generate', () => {
	it('reproduces the slide 5 trace with greedy decoding', () => {
		const r = generate('The cat sat', opts());
		expect(r.tokens).toEqual(['on', 'the', 'mat']);
		expect(r.text).toBe('The cat sat on the mat');
		expect(r.reason).toBe('limit');
		expect(r.steps.map((s) => s.kind)).toEqual([
			'start',
			...['predict', 'pick', 'append'],
			...['predict', 'pick', 'append'],
			...['predict', 'pick', 'append'],
			'stop'
		]);
		const contexts = r.steps.filter((s) => s.kind === 'predict').map((s) => s.text);
		expect(contexts).toEqual(['The cat sat', 'The cat sat on', 'The cat sat on the']);
	});

	it('stops at the end of a sentence and when the table has no entry', () => {
		const r = generate('The cat sat', opts({ maxTokens: 8 }));
		expect(r.text).toBe('The cat sat on the mat.');
		expect(r.reason).toBe('end');
		const none = generate('Hello', opts());
		expect(none.reason).toBe('no-entry');
		expect(none.steps.map((s) => s.kind)).toEqual(['start', 'stop']);
	});

	it('stops when it draws the "other" bucket', () => {
		const settings = { method: 'sampling' as const, maxTokens: 1 };
		let found = false;
		for (let seed = 0; seed < 300 && !found; seed++) {
			const r = generate('The cat sat on the', opts({ ...settings, seed }));
			if (r.reason === 'other') {
				found = true;
				expect(r.tokens).toEqual([OTHER]);
				expect(r.text).toBe('The cat sat on the');
				expect(r.steps.at(-2)?.kind).toBe('pick');
			}
		}
		expect(found).toBe(true);
	});

	it('is reproducible for a seed and uses draw i at pass i for every method', () => {
		const a = generate('The cat sat', opts({ method: 'sampling', seed: 11, maxTokens: 8 }));
		const b = generate('The cat sat', opts({ method: 'sampling', seed: 11, maxTokens: 8 }));
		expect(a).toEqual(b);
		const g = generate('The cat sat', opts({ method: 'greedy', seed: 11 }));
		const firstU = (r: typeof a) => r.steps.find((s) => s.kind === 'predict');
		const ua = firstU(a);
		const ug = firstU(g);
		expect(ua?.kind === 'predict' && ug?.kind === 'predict' && ua.u === ug.u).toBe(true);
	});

	it('clamps the number of passes', () => {
		expect(generate('The cat sat', opts({ maxTokens: 0 })).tokens).toHaveLength(1);
		const long = generate('The cat sat', opts({ maxTokens: 99 }));
		expect(long.tokens.length).toBeLessThanOrEqual(MAX_GENERATED);
	});
});
