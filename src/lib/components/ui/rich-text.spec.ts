import { describe, expect, it } from 'vitest';
import {
	leadOf,
	parseRich,
	parseScripts,
	plainText,
	richProblems,
	type RichNode
} from './rich-text';

const t = (text: string): RichNode => ({ kind: 'text', text });

describe('parseRich', () => {
	it('leaves text without marks alone', () => {
		expect(parseRich('A solution is a complete, consistent assignment.')).toEqual([
			t('A solution is a complete, consistent assignment.')
		]);
		expect(parseRich('')).toEqual([]);
	});

	it('reads a bold lead, code, subscripts and superscripts', () => {
		expect(parseRich('**Domain**: D_{B} = {1, 2, 4}, and `e^{z}` in code.')).toEqual([
			{ kind: 'strong', children: [t('Domain')] },
			t(': D'),
			{ kind: 'sub', children: [t('B')] },
			t(' = {1, 2, 4}, and '),
			{ kind: 'code', children: [t('e'), { kind: 'sup', children: [t('z')] }] },
			t(' in code.')
		]);
	});

	it('nests subscripts and keeps paired braces inside them', () => {
		expect(parseRich('D_{V_{i}}')).toEqual([
			t('D'),
			{ kind: 'sub', children: [t('V'), { kind: 'sub', children: [t('i')] }] }
		]);
		expect(parseRich('Σ_{x ∈ {1, 2}} x')).toEqual([
			t('Σ'),
			{ kind: 'sub', children: [t('x ∈ {1, 2}')] },
			t(' x')
		]);
	});

	it('keeps bare underscores, carets and blanks as typed', () => {
		expect(parseRich('`max_depth` and a blank ____.')).toEqual([
			{ kind: 'code', children: [t('max_depth')] },
			t(' and a blank ____.')
		]);
		expect(plainText('model-___ learning')).toBe('model-___ learning');
	});

	it('does not read marks inside code as bold', () => {
		expect(parseRich('`2**k` and `a**b`')).toEqual([
			{ kind: 'code', children: [t('2**k')] },
			t(' and '),
			{ kind: 'code', children: [t('a**b')] }
		]);
	});

	it('treats a mark that is never closed as text', () => {
		expect(parseRich('**open and `tick and x_{1')).toEqual([t('**open and `tick and x_{1')]);
		expect(parseRich('x^{} and ****')).toEqual([t('x^{} and ****')]);
	});
});

describe('plainText and leadOf', () => {
	it('drops the marks', () => {
		expect(plainText('**Softmax**: `e^{z_{i}} / Σ_{j} e^{z_{j}}`')).toBe('Softmax: ezi / Σj ezj');
		expect(plainText('no marks')).toBe('no marks');
	});

	it('gives the lead only when the text opens with one', () => {
		expect(leadOf('**Arc consistent**: every value has a support.')).toBe('Arc consistent');
		expect(leadOf('**`max_depth`**: the depth limit.')).toBe('max_depth');
		expect(leadOf('An arc is **arc consistent** when …')).toBeNull();
		expect(leadOf('')).toBeNull();
	});
});

describe('richProblems', () => {
	it('accepts well-formed text', () => {
		for (const text of [
			'**Domain**: D_{B} = {1, 2, 4}.',
			'`max_depth` and `min_samples_leaf` limit the tree.',
			'Fill in the blank: model-___ learning needs a ____.',
			'`softmax(z_{i}) = e^{z_{i}} / Σ_{j} e^{z_{j}}`',
			'0.25^{10} is about one in a million.'
		])
			expect(richProblems(text), text).toEqual([]);
	});

	it('reports marks left open', () => {
		expect(richProblems('**Lead: text')).toEqual(['“**” is not closed']);
		expect(richProblems('the `code span')).toEqual(['“`” is not closed']);
		expect(richProblems('x_{1 + 2')).toEqual(['a “_{” or “^{” is not closed']);
	});

	it('reports notation typed raw', () => {
		expect(richProblems('D_B = {1, 2}')).toHaveLength(1);
		expect(richProblems('the scale √d_k')).toHaveLength(1);
		expect(richProblems('e^z and e^−x')).toEqual(['“^” without braces: write e^{z}']);
		expect(richProblems('tune max_depth')).toHaveLength(1);
		expect(richProblems('`e^z`')).toEqual(['“^” without braces: write e^{z}']);
	});

	it('checks a code block for sub- and superscripts only', () => {
		const block = 'scores = cross_val_score(model, X, y)\nIG_{SW} = 1   2**k   `tick`';
		expect(richProblems(block, { code: true })).toEqual([]);
		expect(parseScripts('`a` **b** x_{1}')).toEqual([
			t('`a` **b** x'),
			{ kind: 'sub', children: [t('1')] }
		]);
		expect(richProblems('e^z', { code: true })).toHaveLength(1);
		expect(richProblems('x_{1', { code: true })).toHaveLength(1);
	});
});
