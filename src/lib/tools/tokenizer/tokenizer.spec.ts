import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { learnBpe, tokenizeBpe } from '$lib/theory/llm';
import { decode, encode } from '$lib/url-state';
import { PIECES_TABLE, QUESTIONS, SLIDE_9_SPLIT } from './content';
import { TIE_TEXT, describeResult, describeStep, traceText } from './describe';
import {
	CORPUS_TEXT,
	TOKENIZER_PRESETS,
	completeTokenizerLink,
	isSavedTokenizerLink,
	matchPreset,
	presetById
} from './presets';
import {
	SLIDE_10_TEXT,
	SLIDE_9_TEXT,
	completeTokenizerState,
	defaultTokenizerState,
	isSavedTokenizerState
} from './state';
import { clampStep, countRows, mergeRows, pieceCounts, tilesAt, vocabularyAt } from './view';

const slide = learnBpe(SLIDE_10_TEXT, { merges: 3 });

describe('tokenizer state', () => {
	it('opens on slide 10', () => {
		const d = defaultTokenizerState();
		expect(d).toMatchObject({ text: SLIDE_10_TEXT, merges: 3, tie: 'older', naming: 'letters' });
		expect(isSavedTokenizerLink(d)).toBe(true);
		expect(completeTokenizerState({})).toEqual(d);
	});

	it('accepts the LinkStates shape with a preset', () => {
		expect(isSavedTokenizerLink({ preset: 'corpus' })).toBe(true);
		expect(isSavedTokenizerLink({ preset: 'nope' })).toBe(false);
		expect(completeTokenizerLink({ preset: 'corpus', merges: 2 })).toMatchObject({
			text: CORPUS_TEXT,
			naming: 'joined',
			merges: 2
		});
		expect(completeTokenizerLink({ text: 'abab', input: 'ab' })).toMatchObject({
			text: 'abab',
			input: 'ab',
			merges: 3
		});
	});

	it('rejects bad values', () => {
		for (const bad of [
			null,
			'x',
			[],
			{ text: 5 },
			{ text: 'a'.repeat(500) },
			{ merges: -1 },
			{ merges: 99 },
			{ tie: 'random' },
			{ naming: 'greek' },
			{ input: 'a'.repeat(500) },
			{ count: 1 },
			{ word: 'zebra' },
			{ step: 1.5 }
		])
			expect(isSavedTokenizerState(bad)).toBe(false);
	});

	it('round-trips through the hash', () => {
		const s = { ...defaultTokenizerState(), step: 2, word: 'Paris' };
		expect(decode(encode(s), isSavedTokenizerLink)).toEqual(s);
		expect(decode('#v1.zzz', isSavedTokenizerLink)).toBeNull();
	});
});

describe('tokenizer presets', () => {
	it('are unique, cited and match themselves', () => {
		expect(new Set(TOKENIZER_PRESETS.map((p) => p.id)).size).toBe(TOKENIZER_PRESETS.length);
		for (const p of TOKENIZER_PRESETS) {
			expect(matchPreset(p.value)?.id).toBe(p.id);
			expect(presetById(p.id)).toBe(p);
			expect(p.cite?.deck).toBe('llm');
			expect(isSavedTokenizerLink(p.value)).toBe(true);
		}
	});

	it('the corpus learns a + t, t + h, th + e, then · + the', () => {
		const p = presetById('corpus')!.value;
		const r = learnBpe(p.text, p);
		expect(r.steps.slice(0, 4).map((s) => s.token.text)).toEqual(['at', 'th', 'the', '·the']);
		const t = tokenizeBpe(p.input, r);
		expect(t.diagnostics).toEqual([]);
		const u = presetById('corpus-unknown')!.value;
		const ut = tokenizeBpe(u.input, learnBpe(u.text, u));
		expect(ut.tokens.map((x) => x.text)).toEqual(['the', '·', 'b', 'at', 'h']);
		expect(ut.tokens[2].id).toBeNull();
		expect(ut.diagnostics).toHaveLength(1);
	});
});

describe('describeStep', () => {
	it('narrates slide 10 and surfaces the tie', () => {
		expect([0, 1, 2, 3].map((i) => describeStep(slide, i))).toEqual([
			'Start with single characters: aaabdaaabac (11 tokens; vocabulary a, b, c, d).',
			'Merge 1: aa is the most frequent adjacent pair (4 times); merge it into Z: ZabdZabac (9 tokens).',
			`Merge 2: ab and Za both occur 2 times, a tie; ${TIE_TEXT.older.rule}, so ab → Y: ZYdZYac (7 tokens). The slide also merges ab.`,
			'Merge 3: ZY is the most frequent adjacent pair (2 times); merge it into X: XdXac (5 tokens).'
		]);
		const first = learnBpe(SLIDE_10_TEXT, { merges: 3, tie: 'first' });
		expect(describeStep(first, 2)).toBe(
			`Merge 2: Za and ab both occur 2 times, a tie; ${TIE_TEXT.first.rule}, so Za → Y: YbdYbac (7 tokens). The slide merges ab here instead.`
		);
		expect(describeStep(slide, 99)).toBe(describeStep(slide, 3));
		expect(describeStep(learnBpe('', { merges: 1 }), 0)).toBe('The training text is empty.');
	});

	it('writes joined tokens separated by spaces', () => {
		const r = learnBpe(SLIDE_10_TEXT, { merges: 1, naming: 'joined' });
		expect(describeStep(r, 1)).toBe(
			'Merge 1: a + a is the most frequent adjacent pair (4 times); merge it into aa: aa a b d aa a b a c (9 tokens).'
		);
		expect(traceText(r, r.initial)).toBe('a a a b d a a a b a c');
	});

	it('leaves long texts out and shortens long tie lists', () => {
		const r = learnBpe(CORPUS_TEXT, { merges: 6, naming: 'joined' });
		expect(describeStep(r, 6)).toBe(
			`Merge 6: · + s, · + o, o + n and 4 more all occur 2 times, a tie; ${TIE_TEXT.older.rule}, so · + s → ·s (37 tokens now).`
		);
	});

	it('describes why learning stopped', () => {
		expect(describeResult(slide)).toBe('3 merges made, as asked: 5 tokens, vocabulary of 7.');
		expect(describeResult(learnBpe(SLIDE_10_TEXT, { merges: 9 }))).toBe(
			'No pair occurs more than once: stop after 3 merges with 5 tokens, vocabulary of 7.'
		);
		expect(describeResult(learnBpe('', { merges: 1 }))).toBe('The training text is empty.');
	});
});

describe('view', () => {
	it('tiles mark the new token', () => {
		const t = tilesAt(slide, 1);
		expect(t[0].map((x) => x.name).join('')).toBe('ZabdZabac');
		expect(t[0].filter((x) => x.isNew)).toHaveLength(2);
		expect(tilesAt(slide, 0)[0].every((x) => !x.isNew && !x.merged)).toBe(true);
		expect(clampStep(slide, 9)).toBe(3);
		expect(clampStep(slide, -1)).toBe(0);
	});

	it('count rows: the chosen pair and ties', () => {
		const zero = countRows(slide, 0);
		expect(zero[0]).toMatchObject({ label: 'aa', count: 4, chosen: false, tied: true });
		const two = countRows(slide, 2);
		expect(two.filter((r) => r.tied).map((r) => r.label)).toEqual(['ab', 'Za']);
		expect(two[0].chosen).toBe(true);
		expect(countRows(learnBpe('abc', { merges: 1 }), 0).every((r) => !r.tied)).toBe(true);
	});

	it('merge rows reproduce the slide 10 table', () => {
		expect(mergeRows(slide, 3)).toEqual([
			{ step: 0, merge: '(start)', text: 'aaabdaaabac' },
			{ step: 1, merge: 'aa → Z', text: 'ZabdZabac' },
			{ step: 2, merge: 'ab → Y', text: 'ZYdZYac' },
			{ step: 3, merge: 'ZY → X', text: 'XdXac' }
		]);
		expect(mergeRows(slide, 1)).toHaveLength(2);
		expect(vocabularyAt(slide, 1).map((v) => v.name)).toEqual(['a', 'b', 'c', 'd', 'Z']);
	});

	it('pieceCounts for slide 9', () => {
		expect(pieceCounts(SLIDE_9_TEXT)).toEqual({ letters: 35, words: 4 });
		expect(SLIDE_9_SPLIT).toHaveLength(7);
		expect(SLIDE_9_SPLIT.join('').replaceAll('·', ' ')).toBe(SLIDE_9_TEXT);
	});
});

describe('content', () => {
	it('tables and questions cite the deck', () => {
		expect(PIECES_TABLE.map((r) => r.pieces)).toEqual(['Letters', 'Whole words', 'Subwords']);
		for (const q of QUESTIONS) {
			expect(q.cite.deck).toBe('llm');
			if (q.preset) expect(presetById(q.preset.id)).toBeDefined();
			const s = q.cite.slide;
			expect(typeof s === 'number' ? s : s![1]).toBeLessThanOrEqual(decks.llm.slides);
		}
	});
});
