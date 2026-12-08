import { describe, expect, it } from 'vitest';
import { AUSTRALIA_TEXT, TREE_TEXT, parseCspText, solveTree, type Csp } from '$lib/theory/csp';
import { decode, encode } from '$lib/url-state';
import { NOTES, QUESTIONS } from './content';
import { describeTreeStep } from './describe';
import { STRUCTURE_PRESETS, matchPreset, presetById } from './presets';
import {
	completeStructureState,
	defaultStructureState,
	isSavedStructureState,
	isValidCspText
} from './state';
import { caseText, linearAt, rootIndex, runCutset, runTree } from './view';

const parse = (text: string): Csp => parseCspText(text).csp!;
const tree = parse(TREE_TEXT);

describe('structure tool state', () => {
	it('round-trips and accepts the LinkStates shapes', () => {
		const d = defaultStructureState();
		expect(isSavedStructureState(d)).toBe(true);
		const s = { ...d, mode: 'cutset' as const, cutset: ['SA'], step: 2 };
		expect(decode(encode(s), isSavedStructureState)).toEqual(s);
		expect(completeStructureState({ preset: 'cutset' }, presetById)).toMatchObject({
			mode: 'cutset',
			cutset: ['SA']
		});
		expect(completeStructureState({ text: AUSTRALIA_TEXT }).root).toBe('');
		for (const bad of [
			null,
			{ mode: 'x' },
			{ text: 'A in' },
			{ root: 5 },
			{ pick: 'any' },
			{ cutset: 'SA' },
			{ cutset: [''] },
			{ step: -1 }
		])
			expect(isSavedStructureState(bad)).toBe(false);
		expect(isValidCspText(TREE_TEXT)).toBe(true);
	});

	it('has presets that match themselves', () => {
		for (const p of STRUCTURE_PRESETS) {
			expect(p.cite).toBeDefined();
			expect(matchPreset(p.value)?.id).toBe(p.id);
		}
		expect(presetById('nope')).toBeNull();
		expect(matchPreset({ ...presetById('tree')!, root: 'B' })).toBeUndefined();
	});
});

describe('describeTreeStep', () => {
	it('words the slide 44–46 run', () => {
		const r = solveTree(tree, 0, { pick: 'last' });
		const s = r.steps.map((_, i) => describeTreeStep(tree, r, i, 'last'));
		expect(s[0]).toBe('Root A; order A, B, C, D, E, F: every node’s parent precedes it.');
		expect(s[1]).toBe('Backward removal, D → F: D loses blue (no value of F allows it).');
		expect(s[2]).toBe(
			'Backward removal, D → E: consistent, every value of D has an allowed value of E.'
		);
		expect(s[6]).toBe('Forward assignment: A = red, the last value of {red} (the root).');
		expect(s[9]).toBe(
			'Forward assignment: D = green, the last value of {red, green} consistent with B = blue.'
		);
		expect(s.at(-1)).toBe(
			'Every variable has a value: A = red, B = blue, C = green, D = green, E = blue, F = blue. No backtracking was needed.'
		);
		const fail = solveTree(parse('A in {red}\nB in {red}\nA != B'), 0);
		expect(describeTreeStep(parse('A in {red}\nB in {red}\nA != B'), fail, 9)).toBe(
			'dom(A) is empty: the CSP has no solution.'
		);
		expect(describeTreeStep(tree, { ...r, steps: [] }, 0)).toBe('No steps.');
		const forest = parse('A, B in {1, 2}\nC in {1}');
		const fr = solveTree(forest, 0);
		expect(fr.steps.map((_, i) => describeTreeStep(forest, fr, i))).toContain(
			'Forward assignment: C = 1, the first value of {1} (the first of its component).'
		);
		const unary = parse(`${TREE_TEXT}\nD != red`);
		const ur = solveTree(unary, 0);
		expect(describeTreeStep(unary, ur, 1)).toBe(
			'Unary constraints first (domain consistency): D loses red.'
		);
		expect(linearAt(unary, ur, 1).nodes[3].values.map((x) => x.removed)).toEqual([
			true,
			false,
			false
		]);
	});
});

describe('view', () => {
	it('lays out the linear order with removed and chosen values', () => {
		const r = solveTree(tree, 0, { pick: 'last' });
		const end = linearAt(tree, r, r.steps.length - 1);
		expect(end.nodes.map((n) => n.parent)).toEqual([null, 0, 1, 1, 3, 3]);
		const d = end.nodes[3];
		expect(d.values.map((v) => `${v.value}${v.removed ? 'x' : ''}${v.chosen ? 'o' : ''}`)).toEqual([
			'red',
			'greeno',
			'bluex'
		]);
		const first = linearAt(tree, r, 1);
		expect(first.arc).toEqual([3, 5]);
		expect(first.nodes[3].current).toBe(true);
		expect(linearAt(tree, r, 0).arc).toBeNull();
	});

	it('runs the tree algorithm and cutset conditioning by name', () => {
		expect(rootIndex(tree, 'C')).toBe(2);
		expect(rootIndex(tree, 'Z')).toBe(0);
		expect(runTree(tree, 'A', 'first').solve?.solution).toEqual([
			'red',
			'blue',
			'green',
			'red',
			'blue',
			'blue'
		]);
		const aus = parse(AUSTRALIA_TEXT);
		expect(runTree(aus, 'WA', 'first').diagnostics[0].message).toMatch(/loop/);
		const cut = runCutset(aus, ['SA', 'nope'], 'first');
		expect(cut.cases).toHaveLength(3);
		expect(caseText(aus, cut, 2)).toBe('SA = blue');
	});
});

describe('content', () => {
	it('cites every note and question', () => {
		for (const x of [...NOTES, ...QUESTIONS]) expect(x.cite).toBeDefined();
	});
});
