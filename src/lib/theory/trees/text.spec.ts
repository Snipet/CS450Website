import { describe, expect, it } from 'vitest';
import {
	CAR_DATA,
	FIGURE_4_20_DATA,
	LOAN_DATA,
	MAMMAL_DATA,
	RESTAURANT_DATA,
	SPAM_DATA,
	TENNIS_DATA
} from './lecture-data';
import type { Example } from './types';
import {
	MAX_ATTRIBUTES,
	MAX_ROWS,
	MAX_TEXT,
	formatDataset,
	highlightDataset,
	parseDataset
} from './text';

const errors = (text: string) =>
	parseDataset(text)
		.diagnostics.filter((d) => d.severity === 'error')
		.map((d) => d.message);

describe('parseDataset', () => {
	it('reads the loan table: id column, numeric Annual Income in K, a test record', () => {
		const { data, diagnostics } = parseDataset(LOAN_DATA);
		expect(diagnostics).toEqual([]);
		expect(data!.idName).toBe('Tid');
		expect(data!.className).toBe('Defaulted Borrower');
		expect(data!.classes).toEqual(['Yes', 'No']);
		expect(data!.attributes.map((a) => [a.name, a.kind, a.unit])).toEqual([
			['Home Owner', 'categorical', ''],
			['Marital Status', 'categorical', ''],
			['Annual Income', 'numeric', 'K']
		]);
		expect(data!.attributes[1].values).toEqual(['Single', 'Married', 'Divorced']);
		expect(data!.training).toHaveLength(10);
		expect(data!.training[0]).toEqual({
			id: '1',
			values: ['Yes', 'Single', 125],
			label: 'No',
			line: 5
		});
		expect(data!.test).toEqual([
			{ id: 'Test', values: ['No', 'Married', 80], label: null, line: 16 }
		]);
	});

	it('reads every lecture table without errors', () => {
		for (const text of [
			TENNIS_DATA,
			SPAM_DATA,
			MAMMAL_DATA,
			RESTAURANT_DATA,
			CAR_DATA,
			FIGURE_4_20_DATA
		])
			expect(errors(text)).toEqual([]);
		const mammals = parseDataset(MAMMAL_DATA).data!;
		expect(mammals.order.map((k) => mammals.attributes[k].name)).toEqual([
			'Gives Birth',
			'4 legged',
			'Hibernates',
			'Body Temp.'
		]);
		expect(mammals.test).toHaveLength(10);
	});

	it('names rows by number without an id column; the class can be any column', () => {
		const d = parseDataset('class: Play\nPlay, Wind\nYes, Weak\nNo, Strong').data!;
		expect(d.className).toBe('Play');
		expect(d.attributes.map((a) => a.name)).toEqual(['Wind']);
		expect(d.training.map((e) => e.id)).toEqual(['1', '2']);
	});

	it('reads tabs and Markdown tables, and validation sections', () => {
		const md = parseDataset(
			'| A | Class |\n| --- | --- |\n| x | p |\n| y | q |\nvalidation:\n| x | q |'
		).data!;
		expect(md.training.map((e) => e.values[0])).toEqual(['x', 'y']);
		expect(md.validation).toHaveLength(1);
		const tabs = parseDataset('A\tB\tC\n1\tx\tp\n2\ty\tq').data!;
		expect(tabs.attributes[0].kind).toBe('numeric');
	});

	it('forces categorical columns and appends classes missing from classes:', () => {
		const { data, diagnostics } = parseDataset(
			'categorical: Code\nclasses: p\nCode, Class\n1, p\n2, q'
		);
		expect(data!.attributes[0]).toEqual({
			name: 'Code',
			kind: 'categorical',
			values: ['1', '2'],
			unit: ''
		});
		expect(data!.classes).toEqual(['p', 'q']);
		expect(diagnostics.map((d) => d.severity)).toEqual(['warning']);
	});

	it('reports problems as diagnostics with spans', () => {
		expect(errors('')).toEqual([
			'No header line: the first line gives the column names, e.g. “Outlook, Wind, Play?”.'
		]);
		expect(errors('A, Class\nx, p, extra')).toEqual([
			'Line 2 has 3 cells; the header has 2.',
			'There are no training examples.'
		]);
		expect(errors('A, A\nx, p')).toEqual(['Two columns are named “A”.']);
		expect(errors('A, Class\n?, p')).toEqual([
			'Unknown values (?) are only allowed for the class of validation and test records.'
		]);
		expect(errors('A, Class\nx, ?')).toEqual(['A training example needs a class.']);
		expect(errors('id: Nope\nA, Class\nx, p')).toEqual(['“id:” names no column: “Nope”.']);
		expect(errors('order: B\nA, Class\nx, p')).toEqual(['“order:” names no attribute: “B”.']);
		expect(errors('A, Class\nx, p\nid: A')).toEqual(['Line 3 has 1 cell; the header has 2.']);
		expect(errors('Class\np')).toContain(
			'The header needs at least two columns: an attribute and the class.'
		);
		expect(errors(`A, Class\n${'x, p\n'.repeat(MAX_ROWS + 1)}`)[0]).toMatch(/At most 500 examples/);
		const wide = Array.from({ length: MAX_ATTRIBUTES + 1 }, (_, i) => `A${i}`).join(', ');
		expect(
			errors(
				`${wide}, Class\n${Array(MAX_ATTRIBUTES + 2)
					.fill('x')
					.join(', ')}`
			)[0]
		).toMatch(/At most 16 attributes/);
		expect(errors('x'.repeat(MAX_TEXT + 1))[0]).toMatch(/too long/);
		const d = parseDataset('A, Class\nx, p, q').diagnostics[0];
		expect(d.span).toEqual({ start: 9, end: 16, source: null });
	});

	it('warns about repeated row names', () => {
		const { diagnostics } = parseDataset('id: N\nN, A, Class\na, x, p\na, y, q');
		expect(diagnostics.map((d) => d.message)).toEqual(['Row name “a” is used twice.']);
	});
});

describe('formatDataset', () => {
	it('round-trips the lecture tables', () => {
		for (const text of [
			LOAN_DATA,
			TENNIS_DATA,
			MAMMAL_DATA,
			RESTAURANT_DATA,
			CAR_DATA,
			FIGURE_4_20_DATA
		]) {
			const d = parseDataset(text).data!;
			const again = parseDataset(formatDataset(d)).data!;
			const noLine = (e: Example) => ({ id: e.id, values: e.values, label: e.label });
			const strip = (x: typeof d) => ({
				...x,
				training: x.training.map(noLine),
				validation: x.validation.map(noLine),
				test: x.test.map(noLine)
			});
			expect(strip(again)).toEqual(strip(d));
		}
	});

	it('writes settings only where they differ from the defaults', () => {
		const d = parseDataset('A, Class\nx, p\ny, q').data!;
		expect(formatDataset(d)).toBe('A, Class\nx, p\ny, q');
	});
});

describe('highlightDataset', () => {
	it('colors settings, the header, numbers, ids, and classes in class order', () => {
		const text = 'id: Tid\nclasses: Yes, No\nTid, Income, Class # loan\n1, 125K, No\n2, 90K, Yes';
		const tokens = highlightDataset(text).map((t) => [text.slice(t.from, t.to), t.className]);
		expect(tokens).toContainEqual(['id:', 'hl-keyword']);
		expect(tokens).toContainEqual(['Income', 'hl-name']);
		expect(tokens).toContainEqual(['125K', 'hl-number']);
		expect(tokens).toContainEqual(['1', 'hl-special']);
		expect(tokens).toContainEqual(['No', 'hl-tok-2']);
		expect(tokens).toContainEqual(['Yes', 'hl-tok-1']);
		expect(tokens).toContainEqual(['# loan', 'hl-comment']);
		expect(tokens).toContainEqual([',', 'hl-punct']);
		expect(highlightDataset('A, Class\ntest:\nx, ?').map((t) => [t.className])).toContainEqual([
			'hl-special'
		]);
		expect(highlightDataset('x'.repeat(MAX_TEXT + 1))).toEqual([]);
	});
});
