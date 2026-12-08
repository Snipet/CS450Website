import { describe, expect, it } from 'vitest';
import {
	assignmentFrom,
	assignmentRecord,
	assignmentSpace,
	checkAssignment,
	commonDomainSize,
	constraintGraphEdges,
	constraintStatus,
	constraintsOn,
	domainConsistency,
	domainText,
	formatAssignment,
	hasUnary,
	initialDomains,
	isBinary,
	neighbors,
	scopeNames,
	scopeValues,
	solveAll,
	toBinary,
	variableIndex
} from './model';
import {
	AUSTRALIA_SOLUTION,
	AUSTRALIA_TEXT,
	QUEENS_INVALID,
	QUEENS_SOLUTION,
	SCHEDULING_TEXT,
	queensText
} from './problems';
import { parseCspText } from './text';
import type { Csp } from './types';

const parse = (text: string): Csp => parseCspText(text).csp!;
const aus = parse(AUSTRALIA_TEXT);
const sched = parse(SCHEDULING_TEXT);

describe('CSP structure', () => {
	it('finds variables, scopes and neighbors', () => {
		expect(variableIndex(aus, 'SA')).toBe(5);
		expect(variableIndex(aus, 'X')).toBe(-1);
		expect(scopeNames(aus, aus.constraints[0])).toEqual(['WA', 'NT']);
		const nb = neighbors(aus).map((list) => list.map((i) => aus.variables[i].name));
		expect(nb[5]).toEqual(['WA', 'NT', 'Q', 'NSW', 'V']);
		expect(nb[6]).toEqual([]);
		// Degrees (slide 48): SA 5; NT, Q, NSW 3; WA, V 2; T 0.
		expect(neighbors(aus).map((l) => l.length)).toEqual([2, 3, 3, 3, 2, 5, 0]);
		expect(constraintGraphEdges(aus)).toHaveLength(9);
		expect(constraintsOn(sched)[1]).toEqual([0, 2, 3, 7, 10]);
	});

	it('tells binary from n-ary and finds unary constraints', () => {
		expect(isBinary(aus)).toBe(true);
		expect(hasUnary(aus)).toBe(false);
		expect(hasUnary(sched)).toBe(true);
		expect(isBinary(parse('A, B, C in 1..3\nalldiff(A, B, C)'))).toBe(false);
	});

	it('expands Alldiff into pairwise ≠ constraints', () => {
		const csp = parse('A, B, C in 1..3\nA < 3\nalldiff(A, B, C)');
		const bin = toBinary(csp);
		expect(bin.constraints.map((c) => [c.id, c.label, c.origin])).toEqual([
			[0, 'A < 3', undefined],
			[1, 'A ≠ B', 1],
			[2, 'A ≠ C', 1],
			[3, 'B ≠ C', 1]
		]);
		expect(bin.constraints[1].check([1, 1])).toBe(false);
		expect(bin.constraints[1].check([1, undefined])).toBeUndefined();
		expect(toBinary(aus)).toBe(aus);
	});
});

describe('checkAssignment', () => {
	it('accepts the slide 5 solution', () => {
		const r = checkAssignment(aus, assignmentFrom(aus, AUSTRALIA_SOLUTION));
		expect(r).toMatchObject({
			assigned: 7,
			complete: true,
			consistent: true,
			solution: true,
			violated: []
		});
	});

	it('finds the violated constraints of the slide 6 board', () => {
		const q = parse(queensText(4));
		const bad = checkAssignment(q, assignmentFrom(q, QUEENS_INVALID));
		expect(bad.violated.map((i) => q.constraints[i].label)).toEqual([
			'non-threatening(Q1, Q2)',
			'non-threatening(Q2, Q3)'
		]);
		expect(checkAssignment(q, assignmentFrom(q, QUEENS_SOLUTION)).solution).toBe(true);
	});

	it('leaves constraints unchecked until their variables are assigned', () => {
		const a = assignmentFrom(aus, { WA: 'red', NT: 'red' });
		const r = checkAssignment(aus, a);
		expect(r.complete).toBe(false);
		expect(r.consistent).toBe(false);
		expect(r.status.slice(0, 3)).toEqual(['violated', 'unchecked', 'unchecked']);
		expect(constraintStatus(aus.constraints[0], a)).toBe('violated');
		expect(scopeValues(aus.constraints[0], a)).toEqual(['red', 'red']);
		const outside = checkAssignment(aus, assignmentFrom(aus, { WA: 'pink' }));
		expect(outside.outside).toEqual([0]);
		expect(outside.consistent).toBe(false);
	});

	it('converts between records and assignments', () => {
		const a = assignmentFrom(aus, { WA: 'red', SA: 'blue', X: 'green' });
		expect(a).toEqual(['red', undefined, undefined, undefined, undefined, 'blue', undefined]);
		expect(assignmentRecord(aus, a)).toEqual({ WA: 'red', SA: 'blue' });
		expect(formatAssignment(aus, a)).toBe('WA = red, SA = blue');
	});
});

describe('domain consistency (CSPs and Arc Consistency, slides 7–8)', () => {
	it('removes B = 3 and C = 2 from the scheduling domains', () => {
		const r = domainConsistency(sched);
		expect(r.consistent).toBe(false);
		expect(r.removals).toEqual([
			{ variable: 1, constraint: 0, values: [3] },
			{ variable: 2, constraint: 1, values: [2] }
		]);
		expect(r.domains.map((d) => d.join(''))).toEqual(['1234', '124', '134', '1234', '1234']);
		expect(domainText(r.domains, 1)).toBe('{1, 2, 4}');
		expect(domainConsistency(aus).consistent).toBe(true);
	});
});

describe('assignment space and solutions', () => {
	it('counts dⁿ assignments (slide 4)', () => {
		expect(assignmentSpace(initialDomains(sched))).toBe(1024n);
		expect(assignmentSpace(initialDomains(aus))).toBe(2187n);
		expect(assignmentSpace([])).toBe(1n);
		expect(commonDomainSize(initialDomains(aus))).toBe(3);
		expect(commonDomainSize([[1], [1, 2]])).toBeNull();
		expect(commonDomainSize([])).toBeNull();
	});

	it('counts solutions exactly or up to a limit', () => {
		expect(solveAll(aus).count).toBe(18);
		expect(solveAll(aus, { limit: 5 })).toMatchObject({ count: 5, complete: false });
		expect(solveAll(parse(queensText(8))).count).toBe(92);
		expect(solveAll(sched).solutions).toEqual([[4, 2, 3, 4, 1]]);
		const capped = solveAll(parse(queensText(8)), { maxNodes: 10 });
		expect(capped.complete).toBe(false);
		expect(solveAll(aus, { keep: 2 }).solutions).toHaveLength(2);
	});

	it('extends a fixed partial assignment', () => {
		// No solution extends WA = red, Q = green (slide 27).
		const fixed = assignmentFrom(aus, { WA: 'red', Q: 'green' });
		expect(solveAll(aus, { fixed })).toMatchObject({ count: 0, complete: true });
		const ok = assignmentFrom(aus, { WA: 'red', NT: 'green' });
		expect(solveAll(aus, { fixed: ok }).count).toBe(3);
		expect(solveAll(aus, { fixed: assignmentFrom(aus, { WA: 'pink' }) }).count).toBe(0);
		expect(solveAll(aus, { fixed: assignmentFrom(aus, { WA: 'red', NT: 'red' }) }).count).toBe(0);
	});
});
