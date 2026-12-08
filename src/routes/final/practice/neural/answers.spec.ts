import { describe, expect, it } from 'vitest';
import {
	MAX_ANSWER_LENGTH,
	feedbackTone,
	fieldsLine,
	gradeChoice,
	gradeFields,
	gradeNumber,
	line,
	near,
	numberLine,
	readNumber
} from './answers';

describe('readNumber', () => {
	it('reads decimals, signs, fractions and percentages', () => {
		expect(readNumber('0.705')).toBe(0.705);
		expect(readNumber(' −1.5 ')).toBe(-1.5);
		expect(readNumber('+1')).toBe(1);
		expect(readNumber('-1')).toBe(-1);
		expect(readNumber('.5')).toBe(0.5);
		expect(readNumber('0,76')).toBe(0.76);
		expect(readNumber('7.39/10.48')).toBeCloseTo(0.70515, 5);
		expect(readNumber('70.5%')).toBeCloseTo(0.705, 12);
	});

	it('gives null for a blank field and NaN for anything else', () => {
		expect(readNumber('')).toBeNull();
		expect(readNumber('   ')).toBeNull();
		expect(readNumber('abc')).toBeNaN();
		expect(readNumber('1/0')).toBeNaN();
		expect(readNumber('e^2')).toBeNaN();
		expect(readNumber('1'.repeat(MAX_ANSWER_LENGTH + 1))).toBeNaN();
	});
});

describe('grading', () => {
	it('compares within a tolerance, against one or several accepted values', () => {
		expect(near(0.76, 0.7624, 0.005)).toBe(true);
		expect(near(0.77, 0.7624, 0.005)).toBe(false);
		expect(near(1.35, [1.349, 2], 0.01)).toBe(true);
		expect(gradeNumber('0.90', 0.9002, 0.005)).toEqual({ status: 'right', unreadable: false });
		expect(gradeNumber('', 1, 0)).toEqual({ status: 'blank', unreadable: false });
		expect(gradeNumber('x', 1, 0)).toEqual({ status: 'wrong', unreadable: true });
		expect(gradeNumber('−1', 1, 0).status).toBe('wrong');
	});

	it('grades rows of fields; blanks among answered fields are wrong', () => {
		expect(gradeFields(['', ''], [1, 2], 0.01)).toEqual({
			status: 'blank',
			wrong: [],
			unreadable: []
		});
		expect(gradeFields(['1', '2.004'], [1, 2], 0.005).status).toBe('right');
		expect(gradeFields(['1', ''], [1, 2], 0.005)).toEqual({
			status: 'wrong',
			wrong: [1],
			unreadable: []
		});
		expect(gradeFields(['?', '2'], [1, 2], 0.005)).toEqual({
			status: 'wrong',
			wrong: [0],
			unreadable: [0]
		});
		expect(gradeChoice(null, 'a')).toBe('blank');
		expect(gradeChoice('a', 'a')).toBe('right');
		expect(gradeChoice('b', 'a')).toBe('wrong');
	});

	it('writes feedback lines and picks the tone', () => {
		expect(line('Output', 'right').text).toBe('Output: right.');
		expect(line('Output', 'blank').text).toBe('Output: not answered.');
		expect(numberLine('Loss', { status: 'wrong', unreadable: true }).text).toContain(
			'not a number'
		);
		expect(fieldsLine('Softmax', { status: 'wrong', wrong: [0, 2], unreadable: [2] }, 3).text).toBe(
			'Softmax: 2 of 3 wrong (outlined in red). One field is not a number.'
		);
		expect(feedbackTone([line('a', 'right'), line('b', 'right')])).toBe('success');
		expect(feedbackTone([line('a', 'right'), line('b', 'blank')])).toBe('info');
		expect(feedbackTone([line('a', 'wrong'), line('b', 'blank')])).toBe('error');
	});
});
