import { describe, expect, it } from 'vitest';
import {
	feedbackTone,
	gradeChoice,
	gradeCount,
	gradeSet,
	readCount,
	setProblems,
	verdict
} from './answers';

describe('readCount and gradeCount', () => {
	it('reads whole numbers; blank is null and anything else NaN', () => {
		expect(readCount(' 3 ')).toBe(3);
		expect(readCount('')).toBeNull();
		expect(readCount('2.5')).toBeNaN();
		expect(readCount('three')).toBeNaN();
		expect(readCount('1'.repeat(30))).toBeNaN();
		expect(gradeCount('3', 3)).toBe('right');
		expect(gradeCount('4', 3)).toBe('wrong');
		expect(gradeCount('x', 3)).toBe('wrong');
		expect(gradeCount(' ', 3)).toBe('blank');
	});
});

describe('gradeChoice and gradeSet', () => {
	it('grades a choice', () => {
		expect(gradeChoice(null, 2)).toBe('blank');
		expect(gradeChoice(2, 2)).toBe('right');
		expect(gradeChoice(1, 2)).toBe('wrong');
	});

	it('compares sets in any order and counts what is missing and extra', () => {
		expect(gradeSet(['b', 'a'], ['a', 'b'])).toEqual({ status: 'right', missing: 0, extra: 0 });
		expect(gradeSet([], ['a'])).toEqual({ status: 'blank', missing: 1, extra: 0 });
		expect(gradeSet(['a', 'c'], ['a', 'b'])).toEqual({ status: 'wrong', missing: 1, extra: 1 });
		expect(setProblems({ status: 'wrong', missing: 2, extra: 0 }, 'missing', 'extra')).toBe(
			'2 missing'
		);
		expect(setProblems({ status: 'wrong', missing: 1, extra: 3 }, 'missing', 'extra')).toBe(
			'1 missing; 3 extra'
		);
	});
});

describe('verdict and feedbackTone', () => {
	it('words a status and picks the box tone', () => {
		expect(verdict('right')).toBe('right.');
		expect(verdict('blank')).toBe('not answered.');
		expect(verdict('wrong', 'wrong (2 extra).')).toBe('wrong (2 extra).');
		expect(feedbackTone([{ status: 'right', text: '' }])).toBe('success');
		expect(
			feedbackTone([
				{ status: 'right', text: '' },
				{ status: 'blank', text: '' }
			])
		).toBe('info');
		expect(
			feedbackTone([
				{ status: 'wrong', text: '' },
				{ status: 'blank', text: '' }
			])
		).toBe('error');
	});
});
