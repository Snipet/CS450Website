import { describe, expect, it } from 'vitest';
import {
	MAX_ANSWER_LENGTH,
	feedbackTone,
	fieldsLine,
	gradeChoice,
	gradeFields,
	gradeNumber,
	line,
	numberLine,
	readNumber
} from './answers';

describe('readNumber', () => {
	it('reads decimals, signs, fractions and percentages', () => {
		expect(readNumber('0.918')).toBe(0.918);
		expect(readNumber(' −0.04 ')).toBe(-0.04);
		expect(readNumber('+1')).toBe(1);
		expect(readNumber('.5')).toBe(0.5);
		expect(readNumber('0,5')).toBe(0.5);
		expect(readNumber('37/40')).toBe(0.925);
		expect(readNumber('92.5%')).toBeCloseTo(0.925, 12);
	});

	it('gives null for a blank field and NaN for anything else', () => {
		expect(readNumber('   ')).toBeNull();
		expect(readNumber('abc')).toBeNaN();
		expect(readNumber('1/0')).toBeNaN();
		expect(readNumber('1/x')).toBeNaN();
		expect(readNumber('1'.repeat(MAX_ANSWER_LENGTH + 1))).toBeNaN();
	});
});

describe('grading', () => {
	it('grades a number within the tolerance', () => {
		expect(gradeNumber('0.917', 0.9178, 0.002)).toEqual({ status: 'right', unreadable: false });
		expect(gradeNumber('0.92', 0.9178, 0.002).status).toBe('wrong');
		expect(gradeNumber('', 0.9178, 0.002).status).toBe('blank');
		expect(gradeNumber('x', 0.9178, 0.002)).toEqual({ status: 'wrong', unreadable: true });
	});

	it('grades a row of fields, blanks among answers counting as wrong', () => {
		expect(gradeFields(['', ''], [1, 2], 0.01)).toEqual({
			status: 'blank',
			wrong: [],
			unreadable: []
		});
		expect(gradeFields(['1', '2'], [1, 2], 0.01).status).toBe('right');
		expect(gradeFields(['1', '', 'q'], [1, 2, 3], 0.01)).toEqual({
			status: 'wrong',
			wrong: [1, 2],
			unreadable: [2]
		});
	});

	it('grades choices and writes feedback lines', () => {
		expect(gradeChoice(null, 1)).toBe('blank');
		expect(gradeChoice(1, 1)).toBe('right');
		expect(gradeChoice(0, 1)).toBe('wrong');
		expect(line('Greedy action', 'right').text).toBe('Greedy action: right.');
		expect(numberLine('V₂(2,3)', { status: 'wrong', unreadable: true }).text).toBe(
			'V₂(2,3): not a number (write 0.918, −0.04 or 3/4).'
		);
		expect(fieldsLine('Row', { status: 'wrong', wrong: [0, 2], unreadable: [2] }, 3).text).toBe(
			'Row: 2 of 3 wrong (outlined in red). One field is not a number.'
		);
		expect(feedbackTone([line('a', 'right')])).toBe('success');
		expect(feedbackTone([line('a', 'right'), line('b', 'blank')])).toBe('info');
		expect(feedbackTone([line('a', 'wrong'), line('b', 'blank')])).toBe('error');
	});
});
