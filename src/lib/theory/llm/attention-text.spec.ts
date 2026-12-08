import { describe, expect, it } from 'vitest';
import {
	MAX_ATTENTION_WORDS,
	formatAttention,
	highlightAttention,
	parseAttention
} from './attention-text';

const SLIDE_18 = `# Slide 18: the query for "it"
q = [1, 1]
animal: key [2, 1], value [1, 0]
street: key [0, 1], value [0, 1]
tired: key [1, 1], value [1, 1]`;

const errors = (text: string) =>
	parseAttention(text)
		.diagnostics.filter((d) => d.severity === 'error')
		.map((d) => d.message);

describe('parseAttention', () => {
	it('reads the slide 18 example', () => {
		const r = parseAttention(SLIDE_18);
		expect(r.diagnostics).toEqual([]);
		expect(r.input).toEqual({
			query: [1, 1],
			words: [
				{ word: 'animal', key: [2, 1], value: [1, 0] },
				{ word: 'street', key: [0, 1], value: [0, 1] },
				{ word: 'tired', key: [1, 1], value: [1, 1] }
			]
		});
	});

	it('accepts the shorter and looser forms', () => {
		const r = parseAttention(
			'query: [1 1]\nanimal v=[1 0] k=[2 1]\n"the street" k [0, 1] v [0, 1]\nq [2, 0.5]'
		);
		expect(errors('query: [1 1]\nanimal v=[1 0] k=[2 1]')).toEqual([]);
		expect(r.diagnostics.map((d) => d.message)).toEqual(['A second query: write q once.']);
		const ok = parseAttention('q [1, -1]\nx: k [−0.5, .5], v [1], masked\ny k [1, 1] v [2]');
		expect(ok.input?.query).toEqual([1, -1]);
		expect(ok.input?.words[0]).toEqual({ word: 'x', key: [-0.5, 0.5], value: [1], masked: true });
		expect(ok.input?.words[1].masked).toBeUndefined();
	});

	it('a word named q is a word when key or value follows', () => {
		const r = parseAttention('q = [1]\nq: key [1], value [2]');
		expect(r.input?.words.map((w) => w.word)).toEqual(['q']);
	});

	it('reports errors with spans', () => {
		expect(errors('animal: key [2, 1], value [1, 0]')).toEqual([
			'Write the query first, e.g. q = [1, 1].'
		]);
		expect(errors('q = [1, 1]')).toEqual([
			'List at least one word with its key and value, e.g. animal: key [2, 1], value [1, 0].'
		]);
		expect(errors('q = [1, 1]\nanimal: key [2, 1]')).toEqual([
			'“animal” needs a value, e.g. animal: key [2, 1], value [1, 0].'
		]);
		expect(errors('q = [1, 1]\nanimal: key [2], value [1]')).toEqual([
			'The key of “animal” has 1 number; the query has 2.'
		]);
		expect(errors('q = [1]\na: key [2], value [1]\nb: key [1], value [1, 2]')).toEqual([
			'The value of “b” has 2 numbers; the first value has 1.'
		]);
		expect(errors('q = [1]\na: key [2], value [1]\na: key [1], value [1]')).toEqual([
			'“a” is listed twice.'
		]);
		expect(errors('q = [1]\na: key [2], value [1], masked')).toEqual([
			'Every word is masked: at least one word must be visible to the query.'
		]);
		expect(errors('q = [11]')).toEqual(['Numbers are between −10 and 10.']);
		expect(errors('q = [1, 2, 3, 4, 5]')).toEqual(['Vectors have at most 4 numbers.']);
		expect(errors('q = []')).toEqual(['The query is empty.']);
		expect(errors('q = [1, 2')).toEqual(['The query has no closing bracket.']);
		expect(errors('q = [1, x]')).toEqual(['“x” is not a number.']);
		expect(errors('q = [1.2.3]')).toEqual(['“1.2.3” is not a number.']);
		expect(errors('q = [1] extra')).toEqual(['Unexpected “extra” after the query.']);
		expect(errors('q = [1]\na: key 2')).toEqual([
			'Write the key as numbers in brackets, e.g. [2, 1].'
		]);
		expect(errors('q = [1]\na: key [1], key [2]')).toEqual(['A second key for “a”.']);
		expect(errors('q = [1]\na: foo')).toEqual([
			'Unexpected “foo”: write key [..] and value [..] after the word.'
		]);
		expect(errors('[1]')).toEqual(['Start a line with q (the query) or a word.']);
		expect(errors('"abc')).toEqual(['Unclosed quote.']);
		expect(errors('@')).toEqual(['Unexpected “@”.']);
		expect(errors('q = [1]\n"": key [1], value [1]')).toEqual(['The word is empty.']);
		expect(errors('x'.repeat(2100))).toHaveLength(1);
		const many = [
			'q = [1]',
			...Array.from({ length: MAX_ATTENTION_WORDS + 1 }, (_, i) => `w${i}: key [1], value [1]`)
		].join('\n');
		expect(errors(many)).toEqual([`At most ${MAX_ATTENTION_WORDS} words.`]);
		const span = parseAttention('q = [1, 1]\nanimal: key [2], value [1]').diagnostics[0].span;
		expect(span).toEqual({ start: 23, end: 26, source: null });
	});
});

describe('formatAttention', () => {
	it('round-trips', () => {
		const input = parseAttention(SLIDE_18).input!;
		const text = formatAttention(input);
		expect(text).toBe(
			'q = [1, 1]\nanimal: key [2, 1], value [1, 0]\nstreet: key [0, 1], value [0, 1]\ntired: key [1, 1], value [1, 1]'
		);
		expect(parseAttention(text).input).toEqual(input);
		const odd = {
			query: [-0.5],
			words: [
				{ word: 'two words', key: [1.25], value: [0], masked: true },
				{ word: '42', key: [1], value: [2] }
			]
		};
		expect(formatAttention(odd)).toBe(
			'q = [-0.5]\n"two words": key [1.25], value [0], masked\n"42": key [1], value [2]'
		);
		expect(parseAttention(formatAttention(odd)).input).toEqual(odd);
	});
});

describe('highlightAttention', () => {
	it('colors keywords, words, numbers, punctuation and comments', () => {
		const h = highlightAttention('q = [1]\nanimal: key [2] # x');
		const classes = (from: number) => h.find((t) => t.from === from)?.className;
		expect(classes(0)).toBe('hl-keyword');
		expect(classes(5)).toBe('hl-number');
		expect(classes(8)).toBe('hl-name');
		expect(classes(16)).toBe('hl-keyword');
		expect(h.at(-1)?.className).toBe('hl-comment');
	});
});
