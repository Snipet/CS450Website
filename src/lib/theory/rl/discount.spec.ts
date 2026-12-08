import { describe, expect, it } from 'vitest';
import {
	MAX_REWARDS,
	discountWeight,
	discountedReturn,
	foreverTotal,
	parseRewards
} from './discount';

describe('discounting (slide 12)', () => {
	it('reproduces the slide 12 table', () => {
		expect(discountWeight(0.9, 10).toFixed(2)).toBe('0.35');
		expect(discountWeight(0.99, 10).toFixed(2)).toBe('0.90');
		expect(foreverTotal(0.9)).toBeCloseTo(10, 12);
		expect(foreverTotal(0.99)).toBeCloseTo(100, 10);
		expect(foreverTotal(1)).toBe(Infinity);
		expect(discountWeight(0, 0)).toBe(1);
	});

	it('discounts a reward sequence term by term', () => {
		// The corridor: the Goal's 10 is one step away from C.
		const r = discountedReturn([0, 10], 0.9);
		expect(r.total).toBe(9);
		expect(r.terms[1]).toEqual({ k: 1, reward: 10, weight: 0.9, value: 9 });
	});

	it('parses rewards', () => {
		expect(parseRewards('0, 0 , 10 −1').rewards).toEqual([0, 0, 10, -1]);
		const bad = parseRewards('1 x 2');
		expect(bad.rewards).toBeNull();
		expect(bad.diagnostics[0]).toMatchObject({ span: { start: 2, end: 3 } });
		expect(parseRewards('').diagnostics[0].message).toMatch(/Type the rewards/);
		expect(parseRewards('1e9').rewards).toBeNull();
		expect(parseRewards('5000000').rewards).toBeNull();
		expect(parseRewards('1 '.repeat(MAX_REWARDS + 1)).rewards).toBeNull();
	});
});
