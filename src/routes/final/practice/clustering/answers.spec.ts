import { describe, expect, it } from 'vitest';
import {
	MAX_ANSWER_LENGTH,
	choicesLine,
	feedbackTone,
	fieldsLine,
	gradeChoice,
	gradeChoices,
	gradeFields,
	gradeNumber,
	line,
	near,
	numberLine,
	readNumber
} from './answers';

describe('readNumber', () => {
	it('reads decimals, signs, fractions and percentages', () => {
		expect(readNumber('0.185')).toBe(0.185);
		expect(readNumber(' −3.079 ')).toBe(-3.079);
		expect(readNumber('+1')).toBe(1);
		expect(readNumber('-1')).toBe(-1);
		expect(readNumber('.5')).toBe(0.5);
		expect(readNumber('0,247')).toBe(0.247);
		expect(readNumber('11/4')).toBe(2.75);
		expect(readNumber('6%')).toBeCloseTo(0.06, 12);
	});

	it('gives null for a blank field and NaN for anything else', () => {
		expect(readNumber('')).toBeNull();
		expect(readNumber('   ')).toBeNull();
		expect(readNumber('abc')).toBeNaN();
		expect(readNumber('1/0')).toBeNaN();
		expect(readNumber('log2(3)')).toBeNaN();
		expect(readNumber('1'.repeat(MAX_ANSWER_LENGTH + 1))).toBeNaN();
	});
});

describe('grading', () => {
	it('compares within a tolerance, against one or several accepted values', () => {
		expect(near(0.247, 0.24675, 0.003)).toBe(true);
		expect(near(0.252, 0.24675, 0.003)).toBe(false);
		expect(near(0.06, [0.0604, 1], 0.001)).toBe(true);
		expect(gradeNumber('0.940', 0.94029, 0.003)).toEqual({ status: 'right', unreadable: false });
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

	it('grades rows of choices; blanks among answered choices are wrong', () => {
		expect(gradeChoices([null, null], [0, 1])).toEqual({ status: 'blank', wrong: [] });
		expect(gradeChoices([0, 1], [0, 1])).toEqual({ status: 'right', wrong: [] });
		expect(gradeChoices([1, null, 2], [0, 1, 2])).toEqual({ status: 'wrong', wrong: [0, 1] });
		expect(choicesLine('Assignment', { status: 'wrong', wrong: [0, 1] }, 8, 'points').text).toBe(
			'Assignment: 2 of 8 points wrong (outlined in red).'
		);
		expect(choicesLine('Assignment', { status: 'right', wrong: [] }, 8, 'points').text).toBe(
			'Assignment: right.'
		);
	});

	it('writes feedback lines and picks the tone', () => {
		expect(line('Next merge', 'right').text).toBe('Next merge: right.');
		expect(line('Next merge', 'blank').text).toBe('Next merge: not answered.');
		expect(numberLine('SSE', { status: 'wrong', unreadable: true }).text).toContain('not a number');
		expect(
			fieldsLine('New centroids', { status: 'wrong', wrong: [0, 2], unreadable: [2] }, 3).text
		).toBe('New centroids: 2 of 3 wrong (outlined in red). One field is not a number.');
		expect(feedbackTone([line('a', 'right'), line('b', 'right')])).toBe('success');
		expect(feedbackTone([line('a', 'right'), line('b', 'blank')])).toBe('info');
		expect(feedbackTone([line('a', 'wrong'), line('b', 'blank')])).toBe('error');
	});
});
