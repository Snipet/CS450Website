import { describe, expect, it } from 'vitest';
import { plainText, richProblems } from '$lib/components/ui/rich-text';
import { decks } from '$lib/lectures';
import { tool } from '$lib/tools/catalog/attention';
import { decode, encode } from '$lib/url-state';
import * as content from './content';
import {
	BLOCK_PARTS,
	GPT_STACK,
	PREFERENCE_FLOW,
	QUESTIONS,
	SLIDE_16_WEIGHTS,
	STAGES
} from './content';
import { describeRow, describeStep, dotTerms } from './describe';
import {
	ATTENTION_PRESETS,
	IT_SENTENCE,
	completeAttentionLink,
	isSavedAttentionLink,
	matchPreset,
	presetById
} from './presets';
import {
	BLOCK_PART_IDS,
	SLIDE_18_INPUT,
	SLIDE_20_SENTENCE,
	completeAttentionState,
	defaultAttentionState,
	isSavedAttentionState,
	isValidInput
} from './state';
import { maskCounts, matrixFor, runAttention, sentenceTokens } from './view';

describe('attention state', () => {
	it('opens on slide 18 and slide 20', () => {
		const d = defaultAttentionState();
		expect(d).toMatchObject({ input: SLIDE_18_INPUT, scale: false, sentence: SLIDE_20_SENTENCE });
		expect(isSavedAttentionLink(d)).toBe(true);
		expect(completeAttentionState({})).toEqual(d);
		expect(isValidInput(SLIDE_18_INPUT)).toBe(true);
	});

	it('accepts LinkStates with a preset', () => {
		expect(completeAttentionLink({ preset: 'scaled' })).toMatchObject({ scale: true });
		expect(completeAttentionLink({ preset: 'causal', scale: true })).toMatchObject({
			scores: 'equal',
			scale: true
		});
		expect(isSavedAttentionLink({ preset: 'nope' })).toBe(false);
		expect(isSavedAttentionLink({ input: 'q = [1]\na: key [1], value [2]', sentence: 'a b' })).toBe(
			true
		);
	});

	it('rejects bad values and garbage hashes', () => {
		for (const bad of [
			null,
			3,
			[],
			{ input: 'q =' },
			{ input: 7 },
			{ scale: 'yes' },
			{ sentence: 'x'.repeat(400) },
			{ scores: 'random' },
			{ view: 'grid' },
			{ row: 10 },
			{ part: 'softmax' },
			{ step: -2 }
		])
			expect(isSavedAttentionState(bad)).toBe(false);
		const s = { ...defaultAttentionState(), step: 5, row: 4 };
		expect(decode(encode(s), isSavedAttentionLink)).toEqual(s);
		expect(decode('#v1.###', isSavedAttentionLink)).toBeNull();
	});
});

describe('attention presets', () => {
	it('are unique, cited, valid and match themselves', () => {
		expect(new Set(ATTENTION_PRESETS.map((p) => p.id)).size).toBe(ATTENTION_PRESETS.length);
		for (const p of ATTENTION_PRESETS) {
			expect(matchPreset(p.value)?.id).toBe(p.id);
			expect(isSavedAttentionLink(p.value)).toBe(true);
			expect(presetById(p.id)).toBe(p);
			// A range is a run of neighbouring slides, not two separate slides.
			const s = p.cite?.slide;
			if (Array.isArray(s)) expect(s[1] - s[0]).toBeLessThanOrEqual(5);
		}
	});

	it('reproduce the numbers they describe', () => {
		const out = (id: string) => {
			const p = presetById(id)!.value;
			const r = runAttention(p.input, p.scale)!.result;
			return [r.weights.map((w) => w.toFixed(3)), r.output.map((x) => x.toFixed(2))];
		};
		expect(out('slide-18')).toEqual([
			['0.665', '0.090', '0.245'],
			['0.91', '0.33']
		]);
		expect(out('scaled')).toEqual([
			['0.576', '0.140', '0.284'],
			['0.86', '0.42']
		]);
		expect(out('equal')).toEqual([
			['0.333', '0.333', '0.333'],
			['0.67', '0.67']
		]);
		expect(out('masked')).toEqual([
			['0.881', '0.119', '0.000'],
			['0.88', '0.12']
		]);
		expect(sentenceTokens(IT_SENTENCE).tokens.indexOf('it')).toBe(7);
	});
});

describe('describeStep', () => {
	it('narrates slide 18', () => {
		const run = runAttention(SLIDE_18_INPUT, false)!;
		expect(run.steps.map((_, i) => describeStep(run, i))).toEqual([
			'The query is q = [1, 1]. Compare it with each word’s key: animal, street and tired.',
			'Score for animal: q · key = 1×2 + 1×1 = 3.',
			'Score for street: q · key = 1×0 + 1×1 = 1.',
			'Score for tired: q · key = 1×1 + 1×1 = 2.',
			'Softmax, step 1: exponentiate. e^{3} = 20.09, e^{1} = 2.72, e^{2} = 7.39; total 30.19.',
			'Softmax, step 2: divide by the total. Weights: animal 0.665, street 0.090, tired 0.245 (they add up to 1).',
			'Mix: 0.665 × [1, 0] = [0.665, 0] for animal; sum so far [0.665, 0].',
			'Mix: 0.090 × [0, 1] = [0, 0.090] for street; sum so far [0.665, 0.090].',
			'Mix: 0.245 × [1, 1] = [0.245, 0.245] for tired; sum so far [0.910, 0.335].',
			'Output: [0.91, 0.33], mostly animal (weight 0.665): its key matched the query best.'
		]);
	});

	it('scaling, masking, equal scores', () => {
		const scaled = runAttention(SLIDE_18_INPUT, true)!;
		expect(describeStep(scaled, 4)).toBe(
			'Divide each score by √dₖ = √2 = 1.41: animal 2.12, street 0.71, tired 1.41.'
		);
		const masked = runAttention(presetById('masked')!.value.input, false)!;
		expect(describeStep(masked, 4)).toBe(
			'The causal mask blocks tired (it comes after the query’s token): its score becomes −∞, so its weight will be 0.'
		);
		expect(describeStep(masked, 5)).toContain('e^{−∞} = 0; total 22.80.');
		const equal = runAttention(presetById('equal')!.value.input, false)!;
		expect(describeStep(equal, 99)).toBe(
			'Output: [0.67, 0.67]: all weights are equal, so the output is the plain average of the values.'
		);
		expect(dotTerms([1, -1], [-2, 0.5])).toBe('1×(−2) + −1×0.5');
	});

	it('writes exponents as marks and nothing raw', () => {
		for (const p of ATTENTION_PRESETS) {
			const run = runAttention(p.value.input, p.value.scale)!;
			run.steps.forEach((_, i) =>
				expect(richProblems(describeStep(run, i)), `${p.id}, step ${i}`).toEqual([])
			);
		}
	});
});

describe('matrix', () => {
	it('slide 20: The cat sat on the, 15 of 25 allowed', () => {
		const { tokens } = sentenceTokens(SLIDE_20_SENTENCE);
		const m = matrixFor(tokens, 'equal', false);
		expect(maskCounts(m.mask)).toEqual({ allowed: 15, total: 25, blocked: 10 });
		expect(m.result.weights[1].map((w) => w.toFixed(2))).toEqual([
			'0.50',
			'0.50',
			'0.00',
			'0.00',
			'0.00'
		]);
		expect(describeRow(m, 0)).toMatch(
			/^The \(row 1\) may attend only to itself; cat, sat, on and the come later, so their scores are −∞ and their weights 0\. Weights: The 1\.000; output \[/
		);
		expect(describeRow(m, 4)).toMatch(
			/^the \(row 5\) may attend to The, cat, sat, on and itself\. Weights: /
		);
		expect(describeRow(m, 9)).toBe('');
		const toy = matrixFor(tokens, 'toy', true);
		for (const row of toy.result.weights) expect(row.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
		expect(toy.result.scores[0][1]).toBe(-Infinity);
	});

	it('caps the sentence', () => {
		const s = sentenceTokens('a b c d e f g h i j k l');
		expect(s.tokens).toHaveLength(10);
		expect(s.diagnostics).toHaveLength(1);
	});
});

describe('content', () => {
	it('follows the slides', () => {
		expect(BLOCK_PARTS.map((p) => p.label)).toEqual([
			'Input vectors',
			'Attention',
			'Add & normalize',
			'Feed-forward network',
			'Add & normalize'
		]);
		expect(BLOCK_PARTS.map((p) => p.id)).toEqual(BLOCK_PART_IDS);
		expect(GPT_STACK).toHaveLength(6);
		expect(STAGES.map((s) => s.title)).toEqual([
			'Pretraining',
			'Supervised fine-tuning',
			'Preference tuning'
		]);
		expect(PREFERENCE_FLOW).toHaveLength(4);
		expect(SLIDE_16_WEIGHTS.reduce((a, w) => a + w.p, 0)).toBeCloseTo(1, 12);
		for (const q of QUESTIONS) {
			const s = q.cite.slide;
			expect(typeof s === 'number' ? s : s![1]).toBeLessThanOrEqual(decks.llm.slides);
			if (q.preset) expect(presetById(q.preset.id)).toBeDefined();
		}
		for (const p of BLOCK_PARTS) {
			const s = p.cite.slide;
			if (Array.isArray(s)) expect(s[1] - s[0]).toBeLessThanOrEqual(5);
		}
	});

	it('is plain text without raw notation (√dₖ in Unicode)', () => {
		const strings = (v: unknown): string[] =>
			typeof v === 'string'
				? [v]
				: v && typeof v === 'object'
					? Object.values(v).flatMap(strings)
					: [];
		const texts = [
			tool.summary,
			...ATTENTION_PRESETS.flatMap((p) => [p.label, p.description ?? '']),
			...strings(content)
		];
		for (const t of texts) {
			expect(richProblems(t), t).toEqual([]);
			expect(plainText(t), t).toBe(t);
		}
		for (const q of QUESTIONS)
			if (q.preset) expect(presetById(q.preset.id)?.label).toBe(q.preset.label);
	});
});
