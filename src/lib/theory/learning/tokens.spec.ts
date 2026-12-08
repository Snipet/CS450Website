import { describe, expect, it } from 'vitest';
import { isName, parseNumber, tokenize, writeName } from './tokens';

describe('tokenize', () => {
	it('splits words, strings, colons, commas, and comments with offsets', () => {
		const t = tokenize('S1: 4, "a b" # note', 10);
		expect(t.map((x) => [x.kind, x.text, x.start, x.end])).toEqual([
			['word', 'S1', 10, 12],
			['colon', ':', 12, 13],
			['word', '4', 14, 15],
			['comma', ',', 15, 16],
			['string', 'a b', 17, 22],
			['comment', '# note', 23, 29]
		]);
	});
	it('resolves escapes and reports an unclosed quote', () => {
		expect(tokenize('"a\\"b"', 0)[0].text).toBe('a"b');
		expect(tokenize('"abc', 0)[0].kind).toBe('bad-string');
	});
});

describe('parseNumber', () => {
	it('reads decimals with a sign', () => {
		expect(parseNumber('5')).toBe(5);
		expect(parseNumber('-2.5')).toBe(-2.5);
		expect(parseNumber('.5')).toBe(0.5);
		expect(parseNumber('−3')).toBe(-3);
		expect(parseNumber('1e3')).toBeNull();
		expect(parseNumber('abc')).toBeNull();
	});
});

describe('isName and writeName', () => {
	it('quotes when needed', () => {
		expect(writeName('red')).toBe('red');
		expect(writeName('class 1')).toBe('"class 1"');
		expect(writeName('5')).toBe('"5"');
		expect(writeName('a"b')).toBe('"a\\"b"');
		expect(isName(tokenize('x', 0)[0])).toBe(true);
		expect(isName(tokenize(':', 0)[0])).toBe(false);
		expect(isName(undefined)).toBe(false);
	});
});
