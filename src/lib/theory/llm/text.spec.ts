import { describe, expect, it } from 'vitest';
import {
	MAX_WORDS,
	MAX_WORDS_CHARS,
	estimateTokens,
	joinWords,
	readWords,
	splitWords,
	trainingPairs
} from './text';

describe('splitWords and joinWords', () => {
	it('splits at spaces with punctuation as its own token', () => {
		expect(splitWords('The cat sat on the').map((t) => t.text)).toEqual([
			'The',
			'cat',
			'sat',
			'on',
			'the'
		]);
		expect(splitWords('the glass was full.').map((t) => t.text)).toEqual([
			'the',
			'glass',
			'was',
			'full',
			'.'
		]);
		expect(splitWords("didn't  cross")).toEqual([
			{ text: "didn't", start: 0, end: 6 },
			{ text: 'cross', start: 8, end: 13 }
		]);
		expect(splitWords('   ')).toEqual([]);
	});

	it('joins without a space before punctuation', () => {
		expect(joinWords(['the', 'mat', '.'])).toBe('the mat.');
		expect(joinWords(['f', '(', 'a', ',', 'b', ')'])).toBe('f (a, b)');
		expect(joinWords([])).toBe('');
	});
});

describe('trainingPairs', () => {
	it('reproduces the slide 8 table: n tokens give n − 1 pairs', () => {
		const pairs = trainingPairs(['The', 'cat', 'sat', 'on', 'the']);
		expect(pairs.map((p) => [p.context.join(' '), p.target])).toEqual([
			['The', 'cat'],
			['The cat', 'sat'],
			['The cat sat', 'on'],
			['The cat sat on', 'the']
		]);
		expect(trainingPairs(['The', 'cat', 'sat', 'on', 'the', 'mat'])).toHaveLength(5);
		expect(trainingPairs(['one'])).toEqual([]);
		expect(trainingPairs([])).toEqual([]);
	});
});

describe('readWords', () => {
	it('caps characters and tokens with warnings', () => {
		expect(readWords('The cat').diagnostics).toEqual([]);
		const long = readWords('a '.repeat(MAX_WORDS_CHARS));
		expect(long.tokens).toHaveLength(MAX_WORDS);
		expect(long.diagnostics.map((d) => d.severity)).toEqual(['warning', 'warning']);
		const many = readWords('w '.repeat(MAX_WORDS + 5));
		expect(many.tokens).toHaveLength(MAX_WORDS);
		expect(many.diagnostics).toHaveLength(1);
	});
});

describe('estimateTokens', () => {
	it('applies the slide 11 rules of thumb', () => {
		const e = estimateTokens('Tokenization is unbelievably useful');
		expect(e).toEqual({ characters: 35, words: 4, byCharacters: 9, byWords: 5 });
		const words75 = Array.from({ length: 75 }, () => 'word').join(' ');
		expect(estimateTokens(words75).byWords).toBe(100);
		expect(estimateTokens('')).toEqual({ characters: 0, words: 0, byCharacters: 0, byWords: 0 });
	});
});
