import { describe, expect, it } from 'vitest';
import { MAX_PLAN, PLAN_TEXT, parsePlan } from './plan';

describe('plans', () => {
	it('reads slide 8’s plan and letters', () => {
		expect(parsePlan(PLAN_TEXT)).toEqual({ actions: [0, 0, 3, 3, 3], error: null });
		expect(parsePlan('u d,l;R').actions).toEqual([0, 1, 2, 3]);
	});

	it('reports bad plans', () => {
		expect(parsePlan('  ').error).toMatch(/at least one/);
		expect(parsePlan('Up Jump').error).toMatch(/“Jump” is not a move/);
		expect(parsePlan('U '.repeat(MAX_PLAN + 1)).error).toMatch(/At most/);
	});
});
