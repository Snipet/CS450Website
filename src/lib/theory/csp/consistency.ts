/**
 * Supports and revision, shared by arc consistency (gac.ts, ac3.ts) and the
 * inference steps of backtracking search.
 */
import type { Constraint, Domains, Value } from './types';

/** Largest number of tuples one support search may try (n-ary constraints). */
export const MAX_SUPPORT_TUPLES = 50_000;

/**
 * A tuple of values (in `c`'s scope order) with `x` at scope position `k`
 * and the other values taken from `domains`, that satisfies `c`; null when
 * there is none. "There is some value ȳ ∈ dom(Ȳ) such that r(x, ȳ) is
 * satisfied" (CSPs and Arc Consistency, slide 11). Tuples are tried in
 * domain order, so the support found is the first one. `budget` counts the
 * tuples tried across calls; the search gives up (and reports a support) when
 * it runs out, so a value is never removed without proof.
 */
export function findSupport(
	c: Constraint,
	k: number,
	x: Value,
	domains: Domains,
	budget: { left: number } = { left: MAX_SUPPORT_TUPLES }
): Value[] | null {
	const n = c.scope.length;
	const vals: (Value | undefined)[] = new Array(n).fill(undefined);
	vals[k] = x;
	if (n === 1) return c.check(vals) === false ? null : [x];
	const order: number[] = [];
	for (let i = 0; i < n; i++) if (i !== k) order.push(i);
	let found: Value[] | null = null;
	let exhausted = false;
	const go = (d: number): boolean => {
		const pos = order[d];
		const last = d === order.length - 1;
		for (const y of domains[c.scope[pos]]) {
			if (budget.left <= 0) {
				exhausted = true;
				return true;
			}
			budget.left--;
			vals[pos] = y;
			// Alldiff can fail early on a partial tuple.
			const r = c.check(vals);
			if (r === false) continue;
			if (last) {
				if (r === true) {
					found = vals.slice() as Value[];
					return true;
				}
			} else if (go(d + 1)) return true;
		}
		vals[pos] = undefined;
		return false;
	};
	go(0);
	if (exhausted && !found) return vals.map((v, i) => v ?? domains[c.scope[i]][0]) as Value[];
	return found;
}

export interface Revision {
	/** Values of the variable that keep a support, with the first support found. */
	kept: { value: Value; support: Value[] }[];
	/** Values with no support: deleted. */
	removed: Value[];
}

/**
 * Makes the arc from scope position `k` of `c` consistent: the values of
 * that variable with no support in the other variables' domains are removed
 * (CSPs and Arc Consistency, slide 12; REMOVE-INCONSISTENT-VALUES,
 * Constraint Satisfaction Problems, slide 41).
 */
export function revise(
	c: Constraint,
	k: number,
	domains: Domains,
	budget?: { left: number }
): Revision {
	const kept: Revision['kept'] = [];
	const removed: Value[] = [];
	for (const x of domains[c.scope[k]]) {
		const s = findSupport(c, k, x, domains, budget);
		if (s) kept.push({ value: x, support: s });
		else removed.push(x);
	}
	return { kept, removed };
}
