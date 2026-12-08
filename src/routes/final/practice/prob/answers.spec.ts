import { describe, expect, it } from 'vitest';
import {
	close,
	feedbackTone,
	gradeChoice,
	gradeCount,
	gradeProbability,
	readCount,
	readProbability,
	verdict
} from './answers';

describe('readProbability', () => {
	it('reads decimals, fractions and percentages', () => {
		expect(readProbability('0.0776')).toBeCloseTo(0.0776);
		expect(readProbability(' .5 ')).toBe(0.5);
		expect(readProbability('25/322')).toBeCloseTo(25 / 322);
		expect(readProbability('7.76%')).toBeCloseTo(0.0776);
		expect(readProbability('≈ 0.111')).toBeCloseTo(0.111);
		expect(readProbability('= 1/9')).toBeCloseTo(1 / 9);
	});

	it('returns null for a blank field and NaN for other text', () => {
		expect(readProbability('  ')).toBeNull();
		expect(readProbability('abc')).toBeNaN();
		expect(readProbability('-0.2')).toBeNaN();
		expect(readProbability('1/0')).toBeNaN();
		expect(readProbability('0.'.padEnd(40, '1'))).toBeNaN();
	});
});

describe('readCount', () => {
	it('reads whole numbers, with or without thousands separators', () => {
		expect(readCount('31')).toBe(31);
		expect(readCount(' 1,023 ')).toBe(1023);
		expect(readCount('')).toBeNull();
		expect(readCount('2.5')).toBeNaN();
		expect(readCount('2^5')).toBeNaN();
		expect(readCount('1,02')).toBeNaN();
	});
});

describe('grading', () => {
	it('accepts three significant digits and rejects coarser rounding', () => {
		expect(close(0.0776, 25 / 322)).toBe(true);
		expect(close(0.078, 25 / 322)).toBe(true);
		expect(close(0.08, 25 / 322)).toBe(false);
		expect(close(0.111, 1 / 9)).toBe(true);
		expect(close(0.113, 1 / 9)).toBe(false);
	});

	it('grades a probability against every accepted value', () => {
		expect(gradeProbability('0.113', [1 / 9, 0.0126 / 0.1112]).status).toBe('right');
		expect(gradeProbability('0.2', [1 / 9])).toEqual({
			status: 'wrong',
			unreadable: false,
			value: 0.2
		});
		expect(gradeProbability('', [1 / 9]).status).toBe('blank');
		expect(gradeProbability('x', [1 / 9])).toEqual({
			status: 'wrong',
			unreadable: true,
			value: null
		});
	});

	it('grades counts exactly', () => {
		expect(gradeCount('10', 10).status).toBe('right');
		expect(gradeCount('11', 10).status).toBe('wrong');
		expect(gradeCount(' ', 10).status).toBe('blank');
		expect(gradeCount('ten', 10).unreadable).toBe(true);
	});

	it('grades choices and words the verdicts', () => {
		expect(gradeChoice(null, true)).toBe('blank');
		expect(gradeChoice(true, true)).toBe('right');
		expect(gradeChoice('a', 'b')).toBe('wrong');
		expect(verdict('right')).toBe('right.');
		expect(verdict('blank')).toBe('not answered.');
		expect(verdict('wrong', 'no.')).toBe('no.');
	});

	it('picks the feedback tone', () => {
		expect(feedbackTone([{ status: 'right', text: '' }])).toBe('success');
		expect(
			feedbackTone([
				{ status: 'right', text: '' },
				{ status: 'wrong', text: '' }
			])
		).toBe('error');
		expect(
			feedbackTone([
				{ status: 'right', text: '' },
				{ status: 'blank', text: '' }
			])
		).toBe('info');
	});
});
