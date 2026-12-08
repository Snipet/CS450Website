import { describe, expect, it } from 'vitest';
import {
	FIGURE_4_20_DATA,
	FIGURE_4_20_TREE,
	LOAN_DATA,
	LOAN_MODEL_1,
	LOAN_MODEL_2,
	MAMMAL_DATA,
	MAMMAL_TREE,
	MODEL_M1,
	MODEL_M2,
	RESTAURANT_DATA,
	RESTAURANT_TREE,
	TENNIS_DATA,
	TENNIS_TREE
} from './lecture-data';
import { parseDataset } from './text';
import {
	MAX_TREE_DEPTH,
	MAX_TREE_LINES,
	formatTreeText,
	highlightTreeText,
	parseComparison,
	parseTreeText
} from './tree-text';

const loan = parseDataset(LOAN_DATA).data!;

const messages = (text: string, withData = true) =>
	parseTreeText(
		text,
		withData ? loan.attributes : undefined,
		withData ? loan.classes : undefined
	).diagnostics.map((d) => `${d.severity}: ${d.message}`);

describe('parseTreeText', () => {
	it('reads Model #1 (slide 5) with value groups and comparisons', () => {
		const { tree, diagnostics } = parseTreeText(LOAN_MODEL_1, loan.attributes, loan.classes);
		expect(diagnostics).toEqual([]);
		expect(tree!.nodes.map((n) => n.attribute ?? n.label)).toEqual([
			'Home Owner',
			'No',
			'Marital Status',
			'Annual Income',
			'No',
			'Yes',
			'No'
		]);
		expect(tree!.nodes.map((n) => n.condition)).toEqual([
			null,
			{ op: 'in', values: ['Yes'] },
			{ op: 'in', values: ['No'] },
			{ op: 'in', values: ['Single', 'Divorced'] },
			{ op: '<', value: 80 },
			{ op: '>', value: 80 },
			{ op: 'in', values: ['Married'] }
		]);
		expect(tree!.nodes[3].parent).toBe(2);
		expect(tree!.nodes[4].depth).toBe(3);
	});

	it('reads every lecture tree against its data', () => {
		const pairs: [string, string][] = [
			[LOAN_MODEL_2, LOAN_DATA],
			[TENNIS_TREE, TENNIS_DATA],
			[MAMMAL_TREE, MAMMAL_DATA],
			[MODEL_M1, MAMMAL_DATA],
			[MODEL_M2, MAMMAL_DATA],
			[RESTAURANT_TREE, RESTAURANT_DATA],
			[FIGURE_4_20_TREE, FIGURE_4_20_DATA]
		];
		for (const [tree, text] of pairs) {
			const d = parseDataset(text).data!;
			expect(parseTreeText(tree, d.attributes, d.classes).diagnostics).toEqual([]);
		}
	});

	it('uses the attribute kind: ">60" is a value of a categorical attribute', () => {
		const d = parseDataset(RESTAURANT_DATA).data!;
		const t = parseTreeText(RESTAURANT_TREE, d.attributes, d.classes).tree!;
		expect(
			t.nodes.find((n) => n.condition?.op === 'in' && n.condition.values[0] === '>60')
		).toBeTruthy();
		const loose = parseTreeText('A?\n  >60: x\n  <= 60: y').tree!;
		expect(loose.nodes[1].condition).toEqual({ op: '>', value: 60 });
	});

	it('a single class is a one-leaf tree', () => {
		const t = parseTreeText('# just a leaf\nNo').tree!;
		expect(t.nodes).toEqual([
			{ id: 0, parent: null, depth: 0, condition: null, attribute: null, children: [], label: 'No' }
		]);
	});

	it('reports problems with spans', () => {
		expect(messages('')).toEqual([
			'error: The tree is empty: write the root, e.g. “Outlook?”, then its branches.'
		]);
		expect(messages('Color?\n  red: No\n  blue: Yes')).toEqual([
			'error: No attribute is named “Color”.'
		]);
		expect(messages('Home Owner?')).toEqual([
			'error: “Home Owner?” has no branches: indent its branches below it.'
		]);
		expect(messages('Home Owner?\n  Yes: No')).toEqual([
			'warning: “Home Owner?” has one branch; an internal node has two or more (slide 14).'
		]);
		expect(messages('Home Owner?\n  Yes: No\n  Yes: Yes')).toEqual([
			'error: “Yes” already has a branch at this node.'
		]);
		expect(messages('Home Owner?\n  Yes: Maybe\n  No: No')).toEqual([
			'warning: “Maybe” is not a class of the data (Yes, No).'
		]);
		expect(messages('Home Owner?\n  Perhaps: No\n  No: No')).toEqual([
			'warning: “Perhaps” is not a value of “Home Owner” in the data.'
		]);
		expect(messages('Annual Income?\n  Rich: No\n  > 80K: Yes')).toEqual([
			'error: “Annual Income” is numeric: write a comparison such as “<= 80K”.'
		]);
		expect(messages('Annual Income?\n  < 80: No\n  > 80K: Yes')).toEqual([
			'warning: Values of “Annual Income” are written with K.'
		]);
		expect(messages('Home Owner?\nYes: No')).toEqual([
			'error: Only the root is at the left margin; indent the branches below it.',
			'error: “Home Owner?” has no branches: indent its branches below it.'
		]);
		expect(messages('Home Owner?\n  Yes No')).toContain(
			'error: A branch is “condition: class” or “condition: attribute?”.'
		);
		expect(messages('Home Owner?\n  Yes: No\n    No: No\n  No: Yes')).toEqual([
			'error: “No” is a leaf; a leaf has no branches.'
		]);
		expect(messages('Outlook: Sunny', false)).toEqual([
			'error: The first line is the root: an attribute followed by ?, or a class.'
		]);
		expect(messages('Home Owner?\n  : No\n  No: Yes')).toContain(
			'error: The condition before the colon is empty.'
		);
		expect(messages('Home Owner?\n  Yes,: No\n  No: Yes')).toContain(
			'error: A value in the list is empty.'
		);
		expect(messages('Home Owner?\n  Yes:\n  No: Yes')).toContain(
			'error: A branch needs a class or an attribute followed by ?.'
		);
		const deep = Array.from(
			{ length: MAX_TREE_DEPTH + 2 },
			(_, i) => `${'  '.repeat(i)}${i ? 'v: ' : ''}A?`
		).join('\n');
		expect(messages(deep, false)).toContain(`error: At most ${MAX_TREE_DEPTH} levels.`);
		expect(messages(`A?\n${'  v: x\n'.repeat(MAX_TREE_LINES)}`, false)).toEqual([
			`error: At most ${MAX_TREE_LINES} nodes.`
		]);
		const span = parseTreeText('Color?\n  red: No', loan.attributes).diagnostics[0].span;
		expect(span).toEqual({ start: 0, end: 6, source: null });
	});

	it('reads comparisons', () => {
		expect(parseComparison('<= 97.5K')).toEqual({ op: '<=', value: 97.5, unit: 'K' });
		expect(parseComparison('≥ −1')).toEqual({ op: '>=', value: -1, unit: '' });
		expect(parseComparison('Sunny')).toBeNull();
	});
});

describe('formatTreeText', () => {
	it('round-trips the lecture trees', () => {
		for (const [text, data] of [
			[LOAN_MODEL_1, LOAN_DATA],
			[TENNIS_TREE, TENNIS_DATA],
			[RESTAURANT_TREE, RESTAURANT_DATA],
			[FIGURE_4_20_TREE, FIGURE_4_20_DATA]
		]) {
			const d = parseDataset(data).data!;
			const t = parseTreeText(text, d.attributes, d.classes).tree!;
			const body = text
				.split('\n')
				.filter((l) => !l.startsWith('#'))
				.join('\n');
			expect(formatTreeText(t, d.attributes)).toBe(body);
		}
	});
});

describe('highlightTreeText', () => {
	it('colors attributes, values, comparisons, and classes', () => {
		const text =
			'Home Owner?\n  Yes: No # leaf\n  No: Annual Income?\n    < 80K: No\n    > 80K: Yes';
		const tokens = highlightTreeText(text, ['Yes', 'No']).map((t) => [
			text.slice(t.from, t.to),
			t.className
		]);
		expect(tokens).toContainEqual(['Home Owner', 'hl-name']);
		expect(tokens).toContainEqual(['?', 'hl-punct']);
		expect(tokens).toContainEqual(['Yes', 'hl-string']);
		expect(tokens).toContainEqual(['No', 'hl-tok-2']);
		expect(tokens).toContainEqual(['Yes', 'hl-tok-1']);
		expect(tokens).toContainEqual(['<', 'hl-operator']);
		expect(tokens).toContainEqual(['80K', 'hl-number']);
		expect(tokens).toContainEqual(['# leaf', 'hl-comment']);
		const groups = highlightTreeText('A?\n  x, y: p').map((t) => t.className);
		expect(groups).toEqual([
			'hl-name',
			'hl-punct',
			'hl-string',
			'hl-punct',
			'hl-string',
			'hl-punct',
			'hl-tok-1'
		]);
	});

	it('shows a categorical branch that reads as a comparison as a value (">60", slide 15)', () => {
		const restaurant = parseDataset(RESTAURANT_DATA).data!;
		const text = RESTAURANT_TREE;
		const at = text.indexOf('>60');
		const classOf = (tokens: { from: number; className: string }[]) =>
			tokens.find((t) => t.from === at)?.className;
		expect(classOf(highlightTreeText(text, restaurant.classes, restaurant.attributes))).toBe(
			'hl-string'
		);
		// Without the data, the text alone reads as a comparison.
		expect(classOf(highlightTreeText(text, restaurant.classes))).toBe('hl-operator');
		const model = highlightTreeText(LOAN_MODEL_1, loan.classes, loan.attributes);
		expect(model.find((t) => t.from === LOAN_MODEL_1.indexOf('< 80K'))?.className).toBe(
			'hl-operator'
		);
	});
});
