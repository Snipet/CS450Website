import { describe, expect, it } from 'vitest';
import * as lecture from './lecture-data';
import { parseDataset } from './text';
import { parseTreeText } from './tree-text';

describe('lecture data', () => {
	it('every table parses without problems', () => {
		for (const [name, text] of Object.entries(lecture)) {
			if (!name.endsWith('_DATA')) continue;
			expect(parseDataset(text).diagnostics, name).toEqual([]);
		}
	});

	it('every tree parses (without a data set)', () => {
		const trees = Object.entries(lecture).filter(([name]) => !name.endsWith('_DATA'));
		expect(trees.length).toBe(8);
		for (const [name, text] of trees) expect(parseTreeText(text).diagnostics, name).toEqual([]);
	});

	it('the loan table holds 3 Yes and 7 No; the tennis table 9 Yes and 5 No', () => {
		const loan = parseDataset(lecture.LOAN_DATA).data!;
		expect(loan.training.filter((e) => e.label === 'Yes')).toHaveLength(3);
		const tennis = parseDataset(lecture.TENNIS_DATA).data!;
		expect(tennis.training.filter((e) => e.label === 'Yes')).toHaveLength(9);
		expect(tennis.training).toHaveLength(14);
	});
});
