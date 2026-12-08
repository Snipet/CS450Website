import { describe, expect, it } from 'vitest';
import {
	fieldsText,
	gradeChoice,
	gradeFields,
	gradeSelection,
	readNumber,
	verdict
} from './answers';

describe('readNumber', () => {
	it('reads decimals, fractions and percentages', () => {
		expect(readNumber('0.615')).toBe(0.615);
		expect(readNumber(' .5 ')).toBe(0.5);
		expect(readNumber('−1.41')).toBe(-1.41);
		expect(readNumber('-2')).toBe(-2);
		expect(readNumber('8/13')).toBeCloseTo(0.6153846, 6);
		expect(readNumber('61.5%')).toBeCloseTo(0.615, 9);
		expect(readNumber('0,25')).toBe(0.25);
	});

	it('gives null for a blank field and NaN for other text', () => {
		expect(readNumber('')).toBeNull();
		expect(readNumber('   ')).toBeNull();
		expect(readNumber('abc')).toBeNaN();
		expect(readNumber('1/0')).toBeNaN();
		expect(readNumber('1e3')).toBeNaN();
		expect(readNumber('1'.repeat(30))).toBeNaN();
	});
});

describe('gradeFields', () => {
	it('accepts values within the tolerance and blanks where none is expected', () => {
		const g = gradeFields(['0.62', '', '0.385'], [0.6153846, null, 0.3846154], 0.005);
		expect(g).toMatchObject({ status: 'right', wrong: [], unreadable: [] });
		expect(g.total).toBeCloseTo(1.005, 9);
		expect(gradeFields(['0.61', '0', '0.39'], [0.6153846, null, 0.3846154], 0.005).status).toBe(
			'wrong'
		);
	});

	it('marks wrong, missing, extra and unreadable fields', () => {
		const g = gradeFields(['0.5', 'x', '0.2', ''], [0.5, 0.3, null, 0.2], 0.005);
		expect(g.status).toBe('wrong');
		expect(g.wrong).toEqual([1, 2, 3]);
		expect(g.unreadable).toEqual([1]);
		expect(g.total).toBeNull();
	});

	it('is blank when nothing is typed', () => {
		expect(gradeFields(['', ''], [0.5, 0.5], 0.005).status).toBe('blank');
	});
});

describe('gradeSelection and gradeChoice', () => {
	it('compares marked items with the expected set', () => {
		expect(gradeSelection([true, true, false], [true, true, false])).toEqual({
			status: 'right',
			wrong: [],
			marked: 2,
			expected: 2
		});
		expect(gradeSelection([true, false, true], [true, true, false])).toMatchObject({
			status: 'wrong',
			wrong: [1, 2]
		});
		expect(gradeSelection([false, false], [true, false]).status).toBe('blank');
		expect(gradeChoice(null, 2)).toBe('blank');
		expect(gradeChoice(2, 2)).toBe('right');
		expect(gradeChoice(1, 2)).toBe('wrong');
	});
});

describe('feedback text', () => {
	it('says right, wrong or not answered without the values', () => {
		expect(verdict('right')).toBe('right.');
		expect(verdict('blank')).toBe('not answered.');
		const wrong = gradeFields(['0.5', '0.3'], [0.6, 0.4], 0.005);
		expect(fieldsText('Weights', wrong, 2, { sumsToOne: true }).text).toBe(
			'Weights: 2 of 2 wrong (outlined in red). Your values add up to 0.8, not 1.'
		);
		const unreadable = gradeFields(['zero', '0.4'], [0.6, 0.4], 0.005);
		expect(fieldsText('Weights', unreadable, 2).text).toBe(
			'Weights: 1 of 2 wrong (outlined in red). One field is not a number (write 0.615, 8/13 or 61.5%).'
		);
		expect(fieldsText('Weights', gradeFields(['', ''], [0.6, 0.4], 0.005), 2)).toEqual({
			status: 'blank',
			text: 'Weights: not answered.'
		});
	});
});
