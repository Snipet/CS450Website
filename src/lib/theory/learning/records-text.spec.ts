import { describe, expect, it } from 'vitest';
import { MAX_RECORDS, formatRecords, highlightRecords, parseRecords } from './records-text';

const errors = (text: string) =>
	parseRecords(text)
		.diagnostics.filter((d) => d.severity === 'error')
		.map((d) => d.message);

describe('parseRecords', () => {
	it('reads named records and a class order', () => {
		const { data, diagnostics } = parseRecords(
			'classes: Yes, No\nHuman: Yes No\nLeopard Shark: No No\nYes Yes'
		);
		expect(diagnostics).toEqual([]);
		expect(data).toEqual({
			classes: ['Yes', 'No'],
			records: [
				{ name: 'Human', actual: 'Yes', predicted: 'No' },
				{ name: 'Leopard Shark', actual: 'No', predicted: 'No' },
				{ actual: 'Yes', predicted: 'Yes' }
			]
		});
	});
	it('orders classes by first appearance without a classes: line', () => {
		expect(parseRecords('cat dog\nship cat').data?.classes).toEqual(['cat', 'dog', 'ship']);
	});
	it('notes a single class', () => {
		expect(parseRecords('a a').diagnostics[0].severity).toBe('info');
	});
	it('reports errors', () => {
		expect(errors('Yes')).toEqual([
			'Expected the actual class, then the predicted class, e.g. “Yes No”.'
		]);
		expect(errors('a b c')).toEqual(['Unexpected “c” after the predicted class.']);
		expect(errors(': a b')).toEqual(['Write a name before the colon, or leave the colon out.']);
		expect(errors('n: a: b')).toEqual(['Only one colon per line: after the record’s name.']);
		expect(errors('classes: a, b\na c')).toEqual(['“c” is not one of the listed classes (a, b).']);
		expect(errors('classes: a')).toEqual(['List at least two classes after “classes:”.']);
		expect(errors('a b\nclasses: a, b')).toEqual(['Put the “classes:” line before the records.']);
		expect(errors('"a b')).toEqual(['This quote is not closed.']);
		expect(errors('')).toEqual([
			'No records yet: write one per line as actual class, then predicted class.'
		]);
		expect(errors('a b\nc d\ne f\ng h')).toEqual(['At most 6 classes.']);
		expect(errors('classes: a, b\nclasses: a, b')).toEqual([
			'The classes are already listed on an earlier line.'
		]);
	});
	it('limits the records', () => {
		const many = Array.from({ length: MAX_RECORDS + 2 }, () => 'a b').join('\n');
		expect(errors(many)).toEqual([`At most ${MAX_RECORDS} records.`]);
	});
});

describe('formatRecords', () => {
	it('round-trips', () => {
		const set = {
			classes: ['Yes', 'No'],
			records: [
				{ name: 'Spiny Anteater', actual: 'Yes', predicted: 'No' },
				{ actual: 'No', predicted: 'No' }
			]
		};
		const text = formatRecords(set);
		expect(text).toBe('classes: Yes, No\nSpiny Anteater: Yes No\nNo No');
		expect(parseRecords(text).data).toEqual(set);
	});
});

describe('highlightRecords', () => {
	it('colors the directive, names, and classes', () => {
		const text = 'classes: a, b\nX Y: b a # c';
		const out = highlightRecords(text).map((t) => [text.slice(t.from, t.to), t.className]);
		expect(out).toEqual([
			['classes', 'hl-keyword'],
			[':', 'hl-punct'],
			['a', 'hl-tok-0'],
			[',', 'hl-punct'],
			['b', 'hl-tok-1'],
			['X Y', 'hl-name'],
			[':', 'hl-punct'],
			['b', 'hl-tok-1'],
			['a', 'hl-tok-0'],
			['# c', 'hl-comment']
		]);
	});
});
