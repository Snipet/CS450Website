import { describe, expect, it } from 'vitest';
import { backtrack, onPathAt, type BtStep } from './backtracking';
import { formatAssignment, variableIndex } from './model';
import { AUSTRALIA_TEXT, SCHEDULING_TEXT, australiaText, queensText } from './problems';
import { formatDomain, parseCspText } from './text';
import type { Csp } from './types';

const parse = (text: string): Csp => parseCspText(text).csp!;
const aus = parse(AUSTRALIA_TEXT);
const v = (csp: Csp, name: string) => variableIndex(csp, name);
const name = (csp: Csp, i: number) => csp.variables[i].name;

/** "WA=red" for every consistent assignment made, in order. */
const assignments = (csp: Csp, steps: BtStep[]) =>
	steps.flatMap((s) =>
		s.kind === 'try' && s.consistent ? [`${name(csp, s.variable)}=${s.value}`] : []
	);
const selected = (csp: Csp, steps: BtStep[]) =>
	steps.flatMap((s) => (s.kind === 'select' ? [name(csp, s.variable)] : []));
/** The slide 32 table: one row of domains per assignment on the path. */
const row = (csp: Csp, domains: readonly (readonly (string | number)[])[]) =>
	csp.variables.map((x, i) => `${x.name}${formatDomain(domains[i])}`).join(' ');

describe('backtrack', () => {
	it('reproduces slides 15–18 and assigns in list order without backtracking', () => {
		const r = backtrack(aus);
		expect(r.result).toBe('solution');
		expect(formatAssignment(aus, r.solution!)).toBe(
			'WA = red, NT = green, Q = red, NSW = green, V = red, SA = blue, T = red'
		);
		const rejected = r.steps.flatMap((s) =>
			s.kind === 'try' && !s.consistent ? [`${name(aus, s.variable)}=${s.value}`] : []
		);
		expect(rejected).toEqual(['NT=red', 'NSW=red', 'SA=red', 'SA=green']);
		expect(r.counts).toEqual({ tried: 11, assigned: 7, backtracks: 0, pruned: 0, solutions: 1 });
		// Slide 18: under WA = red, NT = green the consistent values of Q are red and blue.
		const ntGreen = r.nodes.find((n) => n.variable === v(aus, 'NT') && n.value === 'green')!;
		expect(name(aus, ntGreen.childVariable!)).toBe('Q');
		expect(ntGreen.consistentValues).toEqual(['red', 'blue']);
		const waRed = r.nodes.find((n) => n.variable === v(aus, 'WA') && n.value === 'red')!;
		expect(waRed.consistentValues).toEqual(['green', 'blue']);
		expect(r.nodes[0].consistentValues).toEqual(['red', 'green', 'blue']);
		// The rejected NT = red names the constraint it violates.
		const nt = r.steps.find((s) => s.kind === 'try' && !s.consistent)!;
		expect(nt.kind === 'try' && aus.constraints[nt.violated!].label).toBe('WA ≠ NT');
	});

	it('picks NT, then SA by minimum remaining values (slide 21)', () => {
		const r = backtrack(aus, { variableOrdering: 'mrv' });
		expect(selected(aus, r.steps).slice(0, 3)).toEqual(['WA', 'NT', 'SA']);
		expect(assignments(aus, r.steps).slice(0, 3)).toEqual(['WA=red', 'NT=green', 'SA=blue']);
		const second = r.steps.filter((s) => s.kind === 'select')[1];
		expect(second.kind === 'select' && second.tied.map((i) => name(aus, i))).toEqual(['NT', 'SA']);
		expect(
			second.kind === 'select' &&
				second.candidates.map((c) => `${name(aus, c.variable)}:${c.legal}`).join(' ')
		).toBe('NT:2 Q:3 NSW:3 V:3 SA:2 T:3');
	});

	it('picks SA, NT, Q with the degree tie-breaker (slide 23)', () => {
		const csp = parse(australiaText({ colors: ['blue', 'green', 'red'] }));
		const r = backtrack(csp, { variableOrdering: 'mrv-degree' });
		expect(assignments(csp, r.steps).slice(0, 3)).toEqual(['SA=blue', 'NT=green', 'Q=red']);
		const first = r.steps.find((s) => s.kind === 'select')!;
		expect(
			first.kind === 'select' &&
				first.candidates.map((c) => `${name(csp, c.variable)}:${c.degree}`).join(' ')
		).toBe('WA:2 NT:3 Q:3 NSW:3 V:2 SA:5 T:0');
		// With red, green, blue the same variables get red, green, blue.
		const plain = backtrack(aus, { variableOrdering: 'mrv-degree' });
		expect(assignments(aus, plain.steps).slice(0, 3)).toEqual(['SA=red', 'NT=green', 'Q=blue']);
		const degreeOnly = backtrack(aus, { variableOrdering: 'degree' });
		expect(selected(aus, degreeOnly.steps).slice(0, 2)).toEqual(['SA', 'NT']);
	});

	it('orders Q’s values by least constraining value (slide 25)', () => {
		const r = backtrack(aus, { valueOrdering: 'lcv' });
		const q = r.steps.find((s) => s.kind === 'order' && name(aus, s.variable) === 'Q')!;
		expect(q.kind).toBe('order');
		if (q.kind !== 'order') return;
		expect(q.values).toEqual(['red', 'blue', 'green']);
		expect(q.ranks!.map((x) => x.ruledOut)).toEqual([1, 2, null]);
		const sa = v(aus, 'SA');
		const left = (i: number) => q.ranks![i].effects.find((e) => e.variable === sa)!.left;
		// "Allows 1 value for SA" / "Allows 0 values for SA".
		expect(left(0)).toBe(1);
		expect(left(1)).toBe(0);
	});

	it('reproduces the forward-checking table of slides 29–32', () => {
		const first = [
			{ variable: v(aus, 'WA'), value: 'red' },
			{ variable: v(aus, 'Q'), value: 'green' },
			{ variable: v(aus, 'V'), value: 'blue' }
		];
		const r = backtrack(aus, { inference: 'fc', first });
		const wipe = r.steps.find((s) => s.kind === 'infer' && s.emptied !== null)!;
		expect(wipe.kind === 'infer' && name(aus, wipe.emptied!)).toBe('SA');
		const rows = wipe.path.map((id) => row(aus, r.nodes[id].domains));
		expect(rows).toEqual([
			'WA{red, green, blue} NT{red, green, blue} Q{red, green, blue} NSW{red, green, blue} V{red, green, blue} SA{red, green, blue} T{red, green, blue}',
			'WA{red} NT{green, blue} Q{red, green, blue} NSW{red, green, blue} V{red, green, blue} SA{green, blue} T{red, green, blue}',
			'WA{red} NT{blue} Q{green} NSW{red, blue} V{red, green, blue} SA{blue} T{red, green, blue}',
			'WA{red} NT{blue} Q{green} NSW{red} V{blue} SA{} T{red, green, blue}'
		]);
		expect(r.result).toBe('solution');
	});

	it('detects the slide 27 failure at once with MAC, not with forward checking', () => {
		const first = [
			{ variable: v(aus, 'WA'), value: 'red' },
			{ variable: v(aus, 'Q'), value: 'green' }
		];
		const mac = backtrack(aus, { inference: 'mac', first });
		const infers = mac.steps.filter((s) => s.kind === 'infer');
		expect(infers[1].kind === 'infer' && infers[1].emptied).not.toBeNull();
		const fc = backtrack(aus, { inference: 'fc', first });
		const fcInfers = fc.steps.filter((s) => s.kind === 'infer');
		expect(fcInfers[1].kind === 'infer' && fcInfers[1].emptied).toBeNull();
		const none = backtrack(aus, { first });
		expect(none.counts.tried).toBeGreaterThan(fc.counts.tried);
		expect(fc.counts.tried).toBeGreaterThan(mac.counts.tried);
	});

	it('searches the whole scheduling tree (CSPs and Arc Consistency, slides 3, 5)', () => {
		const csp = parse(SCHEDULING_TEXT);
		const r = backtrack(csp, { all: true });
		expect(r.result).toBe('all');
		expect(r.counts.tried).toBe(164);
		expect(r.counts.assigned).toBe(41);
		expect(r.solutions.map((s) => formatAssignment(csp, s))).toEqual([
			'A = 4, B = 2, C = 3, D = 4, E = 1'
		]);
	});

	it('solves 4-queens and records backtracking', () => {
		const csp = parse(queensText(4));
		const r = backtrack(csp);
		expect(formatAssignment(csp, r.solution!)).toBe('Q1 = 2, Q2 = 4, Q3 = 1, Q4 = 3');
		expect(r.counts.backtracks).toBeGreaterThan(0);
		const undo = r.steps.find((s) => s.kind === 'undo')!;
		const node = r.nodes[undo.node];
		expect(node.closed).toBe(r.steps.indexOf(undo));
		expect(onPathAt(node, node.created)).toBe(true);
		expect(onPathAt(node, node.closed!)).toBe(false);
		expect(r.steps.some((s) => s.kind === 'fail')).toBe(true);
	});

	it('reports failure and the step limit', () => {
		const none = parse('A, B in {1}\nA != B');
		const r = backtrack(none);
		expect(r.result).toBe('failure');
		expect(r.steps[r.steps.length - 1]).toMatchObject({ kind: 'end', result: 'failure' });
		const big = backtrack(parse(queensText(8)), { maxTried: 20 });
		expect(big.result).toBe('limit');
		expect(big.counts.tried).toBe(20);
	});

	it('checks Alldiff as pairwise ≠ and handles n-ary constraints', () => {
		const csp = parse('A, B, C in 1..3\nalldiff(A, B, C)\nA + B = C');
		const r = backtrack(csp, { inference: 'fc', all: true });
		expect(r.solutions.map((s) => s.join(''))).toEqual(['123', '213']);
		expect(r.csp.constraints.map((c) => c.label)).toEqual(['A ≠ B', 'A ≠ C', 'B ≠ C', 'A + B = C']);
	});
});
