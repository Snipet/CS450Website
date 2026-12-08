import { describe, expect, it } from 'vitest';
import { AUSTRALIA_TEXT, TREE_TEXT, queensText } from './problems';
import { parseCspText } from './text';
import {
	MAX_CUTSET_CASES,
	cutsetConditioning,
	findLoop,
	solveTree,
	structureCosts,
	treeDiagnostics,
	treeOrder
} from './tree';
import type { Csp } from './types';

const parse = (text: string): Csp => parseCspText(text).csp!;
const tree = parse(TREE_TEXT);
const aus = parse(AUSTRALIA_TEXT);
const names = (csp: Csp, vs: readonly number[]) => vs.map((v) => csp.variables[v].name);
const v = (csp: Csp, n: string) => csp.variables.findIndex((x) => x.name === n);

describe('tree structure', () => {
	it('finds loops in the constraint graph', () => {
		expect(findLoop(tree)).toBeNull();
		const loop = findLoop(aus)!;
		expect(loop.length).toBeGreaterThanOrEqual(3);
		const rest = new Set(aus.variables.map((_, i) => i).filter((i) => i !== v(aus, 'SA')));
		expect(findLoop(aus, rest)).toBeNull();
		expect(treeDiagnostics(tree)).toEqual([]);
		expect(treeDiagnostics(aus)[0].message).toMatch(/^The constraint graph has a loop: /);
		expect(treeDiagnostics(parse('A, B, C in 1..2\nA + B = C'))[0].message).toBe(
			'A + B = C has 3 variables; the tree algorithm needs binary constraints.'
		);
	});

	it('orders the variables from the root (slide 44: A B C D E F)', () => {
		const { order, parent } = treeOrder(tree, 0);
		expect(names(tree, order)).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
		expect(parent.map((p) => (p === null ? '-' : tree.variables[p].name)).join('')).toBe('-ABBDD');
		expect(names(tree, treeOrder(tree, v(tree, 'D')).order)).toEqual([
			'D',
			'B',
			'E',
			'F',
			'A',
			'C'
		]);
		const rest = new Set(aus.variables.map((_, i) => i).filter((i) => i !== v(aus, 'SA')));
		expect(names(aus, treeOrder(aus, 0, rest).order)).toEqual(['WA', 'NT', 'Q', 'NSW', 'V', 'T']);
	});
});

describe('solveTree (slides 45–46)', () => {
	it('removes D: blue, B: green, A: blue going backwards', () => {
		const r = solveTree(tree, 0);
		const removals = r.steps.flatMap((s) =>
			s.kind === 'remove'
				? [
						`${tree.variables[s.parent].name}←${tree.variables[s.variable].name}:${s.removed.join(',')}`
					]
				: []
		);
		expect(removals).toEqual(['D←F:blue', 'D←E:', 'B←D:', 'B←C:green', 'A←B:blue']);
		expect(r.domains.map((d) => d.join(' '))).toEqual([
			'red',
			'blue',
			'green',
			'red green',
			'blue green',
			'blue'
		]);
	});

	it('assigns left to right: first values, or the slide’s picks with the last values', () => {
		expect(solveTree(tree, 0).solution).toEqual(['red', 'blue', 'green', 'red', 'blue', 'blue']);
		const last = solveTree(tree, 0, { pick: 'last' });
		expect(last.solution).toEqual(['red', 'blue', 'green', 'green', 'blue', 'blue']);
		const d = last.steps.find((s) => s.kind === 'assign' && s.variable === 3)!;
		expect(d.kind === 'assign' && d.choices).toEqual(['red', 'green']);
		expect(last.steps.at(-1)!.kind).toBe('done');
	});

	it('fails when a domain empties', () => {
		const r = solveTree(parse('A in {red}\nB in {red}\nA != B'), 0);
		expect(r.solution).toBeNull();
		expect(r.steps.at(-1)).toMatchObject({ kind: 'fail', variable: 0 });
		const e = solveTree(parse('A in {}\nB in {1}'), 0);
		expect(e.steps.at(-1)).toMatchObject({ kind: 'fail', variable: 0 });
	});

	it('applies unary constraints before the backward phase', () => {
		const r = solveTree(parse(`${TREE_TEXT}\nA != red`), 0);
		expect(r.steps[1]).toMatchObject({
			kind: 'unary',
			removals: [{ variable: 0, values: ['red'] }]
		});
		// A = blue leaves B nothing but green, which C rules out.
		expect(r.solution).toBeNull();
		const d = solveTree(parse(`${TREE_TEXT}\nD != red`), 0);
		expect(d.solution).toEqual(['red', 'blue', 'green', 'green', 'blue', 'blue']);
		const gone = solveTree(parse('A, B in {1}\nA != 1\nA != B'), 1);
		expect(gone.steps.at(-1)).toMatchObject({ kind: 'fail', variable: 0 });
	});
});

describe('cutset conditioning (slide 48)', () => {
	it('instantiates SA three ways and solves the remaining tree', () => {
		const r = cutsetConditioning(aus, [v(aus, 'SA')]);
		expect(r.diagnostics).toEqual([]);
		expect(names(aus, r.rest)).toEqual(['WA', 'NT', 'Q', 'NSW', 'V', 'T']);
		expect(r.cases.map((c) => c.values[0])).toEqual(['red', 'green', 'blue']);
		const red = r.cases[0];
		expect(
			red.pruned.map((p) => `${aus.variables[p.variable].name}:${p.values.join(',')}`)
		).toEqual(['WA:red', 'NT:red', 'Q:red', 'NSW:red', 'V:red']);
		expect(red.solution!.join(' ')).toBe('green blue green blue green red red');
		expect(r.cases.every((c) => c.solution)).toBe(true);
	});

	it('reports cutsets that leave loops and inconsistent cutset values', () => {
		expect(cutsetConditioning(aus, [v(aus, 'NT')]).diagnostics[0].message).toMatch(/loop/);
		const two = cutsetConditioning(aus, [v(aus, 'SA'), v(aus, 'NT')]);
		expect(two.cases).toHaveLength(9);
		expect(two.cases.filter((c) => !c.consistent)).toHaveLength(3);
		expect(two.cases[0].tree).toBeNull();
		const all = cutsetConditioning(parse('A, B in {1, 2}\nA != B'), [0, 1]);
		expect(all.cases.filter((c) => c.solution)).toHaveLength(2);
		const big = cutsetConditioning(parse(queensText(8)), [0, 1, 2, 3, 4]);
		expect(big.diagnostics.some((d) => d.message.includes(`at most ${MAX_CUTSET_CASES}`))).toBe(
			true
		);
	});

	it('computes the running times of slides 47–48', () => {
		expect(structureCosts(7, 3, 1)).toEqual({ tree: 63, cutset: 162, backtracking: 2187 });
	});
});
