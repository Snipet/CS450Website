import { describe, expect, it } from 'vitest';
import {
	gac,
	networkArcs,
	outcomeOf,
	revisitArcs,
	splitDomain,
	type GacStep,
	type PmArc
} from './gac';
import { checkAssignment } from './model';
import { CROSSWORD_TEXT, K4_TEXT, SCHEDULING_TEXT } from './problems';
import { parseCspText } from './text';
import type { Csp } from './types';

const parse = (text: string): Csp => parseCspText(text).csp!;
const sched = parse(SCHEDULING_TEXT);
const arcName = (csp: Csp, a: PmArc) =>
	`<${csp.variables[a.variable].name},${csp.constraints[a.constraint].label.replace(/ /g, '')}>`;
const traceLine = (csp: Csp, s: GacStep) => {
	if (s.kind !== 'arc') return null;
	const head = arcName(csp, s.arc);
	return s.removed.length
		? `${head} remove [${s.removed.join(',')}] add ${s.added.map((a) => arcName(csp, a)).join(' ')}`
		: `${head} consistent`;
};

describe('networkArcs and the revisit rule', () => {
	it('lists the 18 arcs of slide 10 in constraint order', () => {
		const arcs = networkArcs(sched).map((a) => arcName(sched, a));
		expect(arcs).toHaveLength(18);
		expect(arcs.slice(0, 6)).toEqual([
			'<A,A≠B>',
			'<B,A≠B>',
			'<B,B≠C>',
			'<C,B≠C>',
			'<C,C<D>',
			'<D,C<D>'
		]);
	});

	it('adds the other arcs of X’s constraints, with or without the constraint just used', () => {
		const c = 4; // C < D
		const x = 2; // C
		expect(revisitArcs(sched, x, c, 'other').map((a) => arcName(sched, a))).toEqual([
			'<B,B≠C>',
			'<E,E<C>'
		]);
		expect(revisitArcs(sched, x, c, 'all').map((a) => arcName(sched, a))).toEqual([
			'<B,B≠C>',
			'<D,C<D>',
			'<E,E<C>'
		]);
	});

	it('splits domains in half and classifies outcomes (slide 15)', () => {
		expect(splitDomain([1, 2, 3])).toEqual([[1, 2], [3]]);
		expect(splitDomain(['a', 'b'])).toEqual([['a'], ['b']]);
		expect(outcomeOf([[1], []])).toEqual({ outcome: 'empty', empty: 1 });
		expect(outcomeOf([[1], [2]])).toEqual({ outcome: 'unique', empty: null });
		expect(outcomeOf([[1], [2, 3]])).toEqual({ outcome: 'several', empty: null });
	});
});

describe('gac on the scheduling network (slides 3, 10)', () => {
	it('makes the network domain consistent first (slides 7–8, 10)', () => {
		const r = gac(sched);
		const dc = r.steps.filter((s) => s.kind === 'domain');
		expect(
			dc.map(
				(s) => s.kind === 'domain' && `${sched.variables[s.variable].name}-${s.removed.join(',')}`
			)
		).toEqual(['B-3', 'C-2']);
		const init = r.steps.find((s) => s.kind === 'init')!;
		expect(init.domains.map((d) => d.join(''))).toEqual(['1234', '124', '134', '1234', '1234']);
		expect(init.todo).toHaveLength(18);
	});

	it('reproduces the 36-check trace and the unique solution (computed)', () => {
		const r = gac(sched);
		expect(r.checks).toBe(36);
		expect(r.outcome).toBe('unique');
		expect(r.domains.map((d) => d.join(','))).toEqual(['4', '2', '3', '4', '1']);
		const lines = r.steps.map((s) => traceLine(sched, s)).filter(Boolean);
		expect(lines.slice(0, 14)).toEqual([
			'<A,A≠B> consistent',
			'<B,A≠B> consistent',
			'<B,B≠C> consistent',
			'<C,B≠C> consistent',
			'<C,C<D> remove [4] add <B,B≠C>',
			'<D,C<D> remove [1] add ',
			'<A,A=D> remove [1] add <B,A≠B>',
			'<D,A=D> consistent',
			'<E,E<A> remove [4] add ',
			'<A,E<A> consistent',
			'<E,E<B> consistent',
			'<B,E<B> remove [1] add <A,A≠B> <C,B≠C>',
			'<E,E<C> remove [3] add <A,E<A> <B,E<B>',
			'<C,E<C> remove [1] add <D,C<D>'
		]);
		expect(lines.slice(24, 26)).toEqual([
			'<D,C<D> remove [2,3] add <A,A=D> <E,E<D> <B,B≠D>',
			'<A,A=D> remove [2,3] add <B,A≠B> <E,E<A>'
		]);
		expect(lines[32]).toBe('<E,E<B> remove [2] add <A,E<A> <C,E<C> <D,E<D>');
		const outcome = r.steps.find((s) => s.kind === 'outcome')!;
		expect(outcome).toMatchObject({ kind: 'outcome', outcome: 'unique' });
		expect(r.steps.at(-1)).toMatchObject({ kind: 'end', result: 'done' });
		expect(r.tree).toHaveLength(1);
	});

	it('checks more arcs with the slide 14 rule as written, with the same result', () => {
		const r = gac(sched, { revisit: 'all' });
		expect(r.checks).toBe(43);
		expect(r.domains.map((d) => d.join(','))).toEqual(['4', '2', '3', '4', '1']);
		const fifth = r.steps.filter((s) => s.kind === 'arc')[4];
		expect(fifth.kind === 'arc' && fifth.added.map((a) => arcName(sched, a))).toEqual(['<B,B≠C>']);
		expect(fifth.kind === 'arc' && fifth.already.map((a) => arcName(sched, a))).toEqual([
			'<D,C<D>',
			'<E,E<C>'
		]);
	});
});

describe('gac with domain splitting (slide 16)', () => {
	it('leaves two words per crossword slot, then splitting finds both solutions', () => {
		const csp = parse(CROSSWORD_TEXT);
		const r = gac(csp, { split: true });
		expect(r.outcome).toBe('several');
		expect(r.domains.map((d) => d.join(' '))).toEqual([
			'bus has',
			'buys hold',
			'search syntax',
			'lane year',
			'ant car'
		]);
		expect(r.solutions).toEqual([
			['bus', 'buys', 'search', 'year', 'car'],
			['has', 'hold', 'syntax', 'lane', 'ant']
		]);
		expect(r.tree.map((t) => [t.parent, t.variable, t.half, t.outcome])).toEqual([
			[null, null, null, 'several'],
			[0, 0, ['bus'], 'unique'],
			[0, 0, ['has'], 'unique']
		]);
		const branch = r.steps.find((s) => s.kind === 'branch')!;
		// Only the arcs of 1A's constraints go back on the to-do list.
		expect(branch.kind === 'branch' && branch.added.map((a) => arcName(csp, a))).toEqual([
			'<1D,1A[1]=1D[1]>',
			'<2D,1A[3]=2D[1]>'
		]);
		const restart = gac(csp, { split: true, restart: true });
		expect(restart.solutions).toEqual(r.solutions);
		expect(restart.checks).toBeGreaterThan(r.checks);
	});

	it('does not split without the option, and finds nothing to split on K4', () => {
		const csp = parse(CROSSWORD_TEXT);
		expect(gac(csp).tree).toHaveLength(1);
		const k4 = parse(K4_TEXT);
		const r = gac(k4, { split: true });
		// Arc consistency alone removes nothing (slide 42) …
		expect(
			r.steps.filter((s) => s.kind === 'arc' && s.node === 0 && s.removed.length)
		).toHaveLength(0);
		expect(r.outcome).toBe('several');
		// … splitting B shows that there is no solution.
		expect(r.solutions).toEqual([]);
		expect(r.tree.slice(1).map((t) => t.outcome)).toEqual(['empty', 'empty']);
	});

	it('finds empty halves, stops at an empty domain on request, and respects the limits', () => {
		const csp = parse('A, B in 1..4\nA < B\nB < 3');
		const r = gac(csp, { split: true });
		expect(r.solutions).toEqual([[1, 2]]);
		const none = parse('A in {1}\nB in {1}\nC in {1, 2}\nA != B\nB != C');
		const stop = gac(none, { stopOnEmpty: true });
		expect(stop.outcome).toBe('empty');
		const go = gac(none);
		expect(go.checks).toBeGreaterThan(stop.checks);
		const capped = gac(parse(CROSSWORD_TEXT), { maxChecks: 5 });
		expect(capped.limited).toBe(true);
		expect(capped.steps.at(-1)).toMatchObject({ kind: 'end', result: 'limit' });
		expect(capped.limit).toBe('checks');
		const small = gac(parse('A, B, C in 1..8\nA != B\nB != C'), { split: true, maxNodes: 3 });
		expect(small.limited).toBe(true);
		expect(small.limit).toBe('nodes');
	});

	it('stops when a support search runs out of value combinations instead of keeping unproven values', () => {
		// Some values of A have no support among 60⁵ combinations: the search cannot prove it.
		const wide = parse(
			'A, B, C, D, E, F in 0..59\nA + B + C + D + E = F\nA + B + C + D + E + F = 100'
		);
		const r = gac(wide, { split: true });
		expect(r.limited).toBe(true);
		expect(r.limit).toBe('tuples');
		expect(r.steps.at(-1)).toMatchObject({ kind: 'end', result: 'limit', limit: 'tuples' });
		// No "solution" that violates the constraints.
		for (const s of r.solutions) expect(checkAssignment(wide, s).solution).toBe(true);
	});
});
