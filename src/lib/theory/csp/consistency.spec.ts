import { describe, expect, it } from 'vitest';
import { findSupport, revise } from './consistency';
import { parseCspText } from './text';
import type { Csp } from './types';

const parse = (text: string): Csp => parseCspText(text).csp!;

describe('findSupport', () => {
	it('finds the first supporting value in domain order', () => {
		const csp = parse('C in {1, 3, 4}\nD in {1, 2, 3, 4}\nC < D');
		const c = csp.constraints[0];
		const doms = csp.variables.map((v) => v.domain);
		expect(findSupport(c, 0, 1, doms)).toEqual([1, 2]);
		expect(findSupport(c, 0, 4, doms)).toBeNull();
		expect(findSupport(c, 1, 2, doms)).toEqual([1, 2]);
	});

	it('searches tuples of n-ary constraints and unary constraints', () => {
		const csp = parse('O, R, X1 in 0..9\nO + O = R + 10 * X1\nO != 0');
		const doms = csp.variables.map((v) => v.domain);
		expect(findSupport(csp.constraints[0], 0, 6, doms)).toEqual([6, 2, 1]);
		expect(findSupport(csp.constraints[1], 0, 0, doms)).toBeNull();
		expect(findSupport(csp.constraints[1], 0, 3, doms)).toEqual([3]);
	});

	it('gives up with a support when the budget runs out', () => {
		const csp = parse('A, B, C in 1..9\nA + B + C = 100');
		const doms = csp.variables.map((v) => v.domain);
		const budget = { left: 5 };
		expect(findSupport(csp.constraints[0], 0, 1, doms, budget)).not.toBeNull();
		expect(budget.left).toBeLessThanOrEqual(0);
		expect(findSupport(csp.constraints[0], 0, 1, doms)).toBeNull();
	});
});

describe('revise', () => {
	it('keeps supported values and removes the rest (slide 12)', () => {
		const csp = parse('C in {1, 3, 4}\nD in {1, 2, 3, 4}\nC < D');
		const r = revise(
			csp.constraints[0],
			0,
			csp.variables.map((v) => v.domain)
		);
		expect(r.removed).toEqual([4]);
		expect(r.kept).toEqual([
			{ value: 1, support: [1, 2] },
			{ value: 3, support: [3, 4] }
		]);
	});

	it('prunes with Alldiff on partial tuples', () => {
		const csp = parse('A in {1}\nB in {1, 2}\nC in {1, 2}\nalldiff(A, B, C)');
		const r = revise(
			csp.constraints[0],
			1,
			csp.variables.map((v) => v.domain)
		);
		expect(r.removed).toEqual([1, 2]);
	});
});
