import { describe, expect, it } from 'vitest';
import {
	MAX_BPE_CHARS,
	MAX_MERGES,
	SPACE_MARK,
	applyMerge,
	countPairs,
	learnBpe,
	mergeLabel,
	pairLabel,
	splitWordsForBpe,
	tokenizeBpe,
	wordsAfter,
	wordsText
} from './bpe';

const SLIDE = 'aaabdaaabac';

describe('learnBpe on the slide 10 example', () => {
	const r = learnBpe(SLIDE, { merges: 3 });

	it('reproduces the slide table: aa → Z, ab → Y, ZY → X', () => {
		expect(r.steps.map((s) => mergeLabel(r, s))).toEqual(['aa → Z', 'ab → Y', 'ZY → X']);
		expect([wordsText(r, r.initial), ...r.steps.map((s) => wordsText(r, s.after))]).toEqual([
			'aaabdaaabac',
			'ZabdZabac',
			'ZYdZYac',
			'XdXac'
		]);
		expect(r.stop).toBe('merges');
		expect(r.diagnostics).toEqual([]);
	});

	it('counts pairs with overlaps (aa 4) and surfaces the step-2 tie', () => {
		const label = (s: (typeof r.steps)[number]) =>
			s.counts.map((c) => `${pairLabel(r, c)} ${c.count}`);
		expect(label(r.steps[0])).toEqual(['aa 4', 'ab 2', 'bd 1', 'da 1', 'ba 1', 'ac 1']);
		// Ties at every count follow the tie rule: pairs of single characters first.
		expect(label(r.steps[1])).toEqual(['ab 2', 'Za 2', 'bd 1', 'ba 1', 'ac 1', 'dZ 1']);
		expect(r.steps[1].tied.map((c) => pairLabel(r, c))).toEqual(['ab', 'Za']);
		expect(label(r.steps[2])).toEqual(['ZY 2', 'ac 1', 'dZ 1', 'Yd 1', 'Ya 1']);
		expect(r.steps[0].tied).toHaveLength(1);
		expect(r.steps.map((s) => s.replaced)).toEqual([2, 2, 2]);
	});

	it('builds the vocabulary: characters in code-point order, then the merges', () => {
		expect(r.vocabulary.map((v) => `${v.id}:${v.name}=${v.text}`)).toEqual([
			'0:a=a',
			'1:b=b',
			'2:c=c',
			'3:d=d',
			'4:Z=aa',
			'5:Y=ab',
			'6:X=aaab'
		]);
		expect(r.vocabulary[6].parts).toEqual([4, 5]);
		expect(r.vocabulary[6].step).toBe(3);
	});

	it('stops when no pair occurs more than once', () => {
		const more = learnBpe(SLIDE, { merges: 10 });
		expect(more.steps).toHaveLength(3);
		expect(more.stop).toBe('no-repeats');
		expect(more.finalCounts.every((c) => c.count === 1)).toBe(true);
	});
});

describe('tie rules', () => {
	it('first occurrence and alphabetical order merge Za at step 2 (YbdYbac → XdXac)', () => {
		for (const tie of ['first', 'alphabetical'] as const) {
			const r = learnBpe(SLIDE, { merges: 3, tie });
			expect(r.steps.map((s) => mergeLabel(r, s))).toEqual(['aa → Z', 'Za → Y', 'Yb → X']);
			expect(r.steps.map((s) => wordsText(r, s.after))).toEqual(['ZabdZabac', 'YbdYbac', 'XdXac']);
		}
	});
});

describe('joined naming and words', () => {
	it('writes merged tokens as their text', () => {
		const r = learnBpe(SLIDE, { merges: 3, naming: 'joined' });
		expect(r.steps.map((s) => mergeLabel(r, s))).toEqual([
			'a + a → aa',
			'a + b → ab',
			'aa + ab → aaab'
		]);
	});

	it('splits at spaces with a leading "·" and never counts across words', () => {
		expect(splitWordsForBpe('the cat').map((w) => w.map((s) => s.char).join(''))).toEqual([
			'the',
			`${SPACE_MARK}cat`
		]);
		expect(splitWordsForBpe(' a\nb')[1][0]).toEqual({ char: SPACE_MARK, start: 2, end: 3 });
		const r = learnBpe('ab ab', { merges: 5, naming: 'joined' });
		const pairs = r.steps[0].counts.map((c) => pairLabel(r, c));
		expect(pairs).not.toContain(`b + ${SPACE_MARK}`);
		expect(r.steps.map((s) => s.token.text)).toEqual(['ab']);
	});

	it('reuses an existing token when joined text repeats', () => {
		const r = learnBpe('aaaa aaa aa', { merges: 5, naming: 'joined' });
		expect(r.steps.some((s) => !s.added)).toBe(false);
		const texts = r.vocabulary.map((v) => v.text);
		expect(new Set(texts).size).toBe(texts.length);
	});
});

describe('limits and edge cases', () => {
	it('empty text, zero merges, too many merges, long text', () => {
		expect(learnBpe('', { merges: 3 }).stop).toBe('empty');
		expect(learnBpe('   ', { merges: 3 }).steps).toEqual([]);
		const zero = learnBpe(SLIDE, { merges: 0 });
		expect(zero.steps).toEqual([]);
		expect(zero.stop).toBe('merges');
		expect(learnBpe(SLIDE, { merges: 99 }).diagnostics[0].message).toBe(
			`At most ${MAX_MERGES} merges.`
		);
		const long = learnBpe('ab'.repeat(MAX_BPE_CHARS), { merges: 1 });
		expect(long.text).toHaveLength(MAX_BPE_CHARS);
		expect(long.diagnostics[0].severity).toBe('warning');
	});

	it('runs out of letters for new tokens', () => {
		const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXY';
		const r = learnBpe(`${alphabet} aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`, { merges: 10 });
		expect(r.steps.map((s) => s.token.name)).toEqual(['Z']);
		expect(r.stop).toBe('names');
	});

	it('wordsAfter clamps the step', () => {
		const r = learnBpe(SLIDE, { merges: 3 });
		expect(wordsText(r, wordsAfter(r, 0))).toBe(SLIDE);
		expect(wordsText(r, wordsAfter(r, 2))).toBe('ZYdZYac');
		expect(wordsText(r, wordsAfter(r, 9))).toBe('XdXac');
	});
});

describe('countPairs and applyMerge', () => {
	it('count overlapping pairs and replace without overlaps', () => {
		const counts = countPairs([[0, 0, 0, 1]], (id) => 'ab'[id]);
		expect(counts.map((c) => [c.text, c.count, c.first])).toEqual([
			['aa', 2, 0],
			['ab', 1, 2]
		]);
		expect(applyMerge([[0, 0, 0, 1]], 0, 0, 9)).toEqual({ words: [[9, 0, 1]], replaced: 1 });
		expect(applyMerge([[0, 0, 0, 0]], 0, 0, 9)).toEqual({ words: [[9, 9]], replaced: 2 });
	});
});

describe('tokenizeBpe', () => {
	const r = learnBpe(SLIDE, { merges: 3 });

	it('applies the merges in order to new text', () => {
		const t = tokenizeBpe('aaabaab', r);
		expect(t.tokens.map((p) => p.name)).toEqual(['X', 'Z', 'b']);
		expect(t.tokens.map((p) => p.id)).toEqual([6, 4, 1]);
		expect(t.tokens[0]).toMatchObject({ text: 'aaab', start: 0, end: 4 });
		expect(t.diagnostics).toEqual([]);
		expect(tokenizeBpe('aaab', r, 1).tokens.map((p) => p.name)).toEqual(['Z', 'a', 'b']);
	});

	it('keeps unknown characters as tokens without an id, with a warning', () => {
		const t = tokenizeBpe('abq', r);
		expect(t.tokens.map((p) => [p.name, p.id])).toEqual([
			['Y', 5],
			['q', null]
		]);
		expect(t.diagnostics[0]).toMatchObject({ severity: 'warning', span: { start: 2, end: 3 } });
	});

	it('handles words and caps the length', () => {
		const words = learnBpe('the cat the hat', { merges: 4, naming: 'joined' });
		const t = tokenizeBpe('the that', words);
		expect(t.words).toHaveLength(2);
		expect(t.words[1][0].text.startsWith(SPACE_MARK)).toBe(true);
		const long = tokenizeBpe('a'.repeat(500), r);
		expect(long.diagnostics[0].severity).toBe('warning');
	});
});
