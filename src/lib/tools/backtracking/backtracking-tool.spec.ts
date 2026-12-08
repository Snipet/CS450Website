import { describe, expect, it } from 'vitest';
import { AUSTRALIA_TEXT, backtrack, parseCspText, queensText } from '$lib/theory/csp';
import { decode, encode } from '$lib/url-state';
import { NOTES, QUESTIONS } from './content';
import { describeResult, describeStep, solutionText } from './describe';
import { AUSTRALIA_BGR_TEXT, BACKTRACKING_PRESETS, matchPreset, presetById } from './presets';
import {
	completeBacktrackingState,
	defaultBacktrackingState,
	isSavedBacktrackingState,
	isValidCspText
} from './state';
import {
	PSEUDOCODE,
	drawingOf,
	layoutTreeView,
	lineOf,
	rowsAt,
	runSearch,
	searchFacts,
	treeAt,
	variableAt
} from './view';

const aus = parseCspText(AUSTRALIA_TEXT).csp!;
const settings = (patch: Partial<Parameters<typeof runSearch>[1]> = {}) => ({
	variableOrdering: 'static' as const,
	valueOrdering: 'static' as const,
	inference: 'none' as const,
	first: '',
	all: false,
	...patch
});
const sentences = (run: ReturnType<typeof backtrack>) =>
	run.steps.map((_, i) => describeStep(run, i));

describe('backtracking tool state', () => {
	it('round-trips and accepts the LinkStates shapes', () => {
		const d = defaultBacktrackingState();
		expect(isSavedBacktrackingState(d)).toBe(true);
		const s = { ...d, inference: 'fc' as const, step: 4 };
		expect(decode(encode(s), isSavedBacktrackingState)).toEqual(s);
		expect(isSavedBacktrackingState({ preset: 'mrv' })).toBe(true);
		expect(completeBacktrackingState({ preset: 'mrv' }, presetById).variableOrdering).toBe('mrv');
		expect(
			completeBacktrackingState({ preset: 'mrv', variableOrdering: 'degree' }, presetById)
				.variableOrdering
		).toBe('degree');
		expect(completeBacktrackingState({ text: queensText(4) }).text).toBe(queensText(4));
	});

	it('rejects bad values', () => {
		for (const bad of [
			null,
			{ text: 'A in' },
			{ text: 3 },
			{ variableOrdering: 'random' },
			{ valueOrdering: 'mrv' },
			{ inference: 'ac3' },
			{ first: 'x'.repeat(401) },
			{ all: 1 },
			{ rejected: 'no' },
			{ step: -1 },
			{ step: 1.5 }
		])
			expect(isSavedBacktrackingState(bad)).toBe(false);
		expect(isValidCspText(AUSTRALIA_TEXT)).toBe(true);
		expect(isValidCspText('A in')).toBe(false);
	});
});

describe('backtracking presets', () => {
	it('parse, cite the slides, and match themselves', () => {
		for (const p of BACKTRACKING_PRESETS) {
			expect(isValidCspText(p.value.text), p.id).toBe(true);
			expect(p.cite).toBeDefined();
			expect(matchPreset(p.value)?.id).toBe(p.id);
			const csp = parseCspText(p.value.text).csp!;
			expect(runSearch(csp, p.value).diagnostics, p.id).toEqual([]);
		}
		expect(presetById('nope')).toBeNull();
		expect(parseCspText(AUSTRALIA_BGR_TEXT).csp!.variables[0].domain).toEqual([
			'blue',
			'green',
			'red'
		]);
	});

	it('reproduce the slide figures', () => {
		const run = (id: string) => {
			const v = presetById(id)!;
			return runSearch(parseCspText(v.text).csp!, v).run;
		};
		const assigned = (r: ReturnType<typeof backtrack>) =>
			r.steps.flatMap((s) =>
				s.kind === 'try' && s.consistent ? [`${r.csp.variables[s.variable].name}=${s.value}`] : []
			);
		expect(assigned(run('mrv')).slice(0, 3)).toEqual(['WA=red', 'NT=green', 'SA=blue']);
		expect(assigned(run('degree')).slice(0, 3)).toEqual(['SA=blue', 'NT=green', 'Q=red']);
		expect(run('scheduling').counts).toMatchObject({ tried: 164, assigned: 41, solutions: 1 });
		const fc = run('forward-checking');
		expect(assigned(fc).slice(0, 3)).toEqual(['WA=red', 'Q=green', 'V=blue']);
	});
});

describe('describeStep', () => {
	it('words each step of the slides 15–18 run', () => {
		const r = backtrack(aus);
		const s = sentences(r);
		expect(s[0]).toBe('Start with the empty assignment: RECURSIVE-BACKTRACKING({}, csp).');
		expect(s[1]).toBe('SELECT-UNASSIGNED-VARIABLE: WA, the first unassigned variable in the list.');
		expect(s[2]).toBe('ORDER-DOMAIN-VALUES(WA): red, green, blue.');
		expect(s[3]).toBe(
			'WA = red is consistent with the assignment: add {WA = red} to the assignment.'
		);
		expect(s).toContain('NT = red is not consistent with the assignment: it violates WA ≠ NT.');
		expect(s.at(-2)).toBe('The assignment is complete: return it.');
		expect(s.at(-1)).toBe(
			'Solution: WA = red, NT = green, Q = red, NSW = green, V = red, SA = blue, T = red. 11 values tried, 7 assignments, 0 backtracks.'
		);
	});

	it('words the heuristics', () => {
		const mrv = sentences(backtrack(aus, { variableOrdering: 'mrv' }));
		expect(mrv).toContain(
			'Minimum remaining values: NT and SA have 2 legal values, the fewest; NT comes first in the list.'
		);
		expect(mrv).toContain('Minimum remaining values: SA has 1 legal value, the fewest.');
		const deg = sentences(backtrack(aus, { variableOrdering: 'mrv-degree' }));
		expect(deg[1]).toBe(
			'Minimum remaining values: WA, NT, Q, NSW, V, SA and T have 3 legal values; the tie-breaker picks SA, the most constraining (5 unassigned neighbors).'
		);
		expect(deg).toContain(
			'Minimum remaining values: WA, NT, Q, NSW and V have 2 legal values; NT, Q and NSW constrain the most unassigned variables (2); NT comes first in the list.'
		);
		const degree = sentences(backtrack(aus, { variableOrdering: 'degree' }));
		expect(degree[1]).toBe('Most constraining variable: SA has the most unassigned neighbors (5).');
		expect(degree).toContain(
			'Most constraining variable: NT, Q and NSW have 2 unassigned neighbors, the most; NT comes first in the list.'
		);
		const lcv = sentences(backtrack(aus, { valueOrdering: 'lcv' }));
		expect(lcv).toContain(
			'ORDER-DOMAIN-VALUES(Q), least constraining value first: red rules out 1 value (NSW: red), blue rules out 2 values (NSW: blue; SA: blue); green is not consistent with the assignment.'
		);
	});

	it('words inference, backtracking and failure', () => {
		const v = (n: string) => aus.variables.findIndex((x) => x.name === n);
		const first = [
			{ variable: v('WA'), value: 'red' },
			{ variable: v('Q'), value: 'green' },
			{ variable: v('V'), value: 'blue' }
		];
		const fc = sentences(backtrack(aus, { inference: 'fc', first }));
		expect(fc[2]).toBe(
			'ORDER-DOMAIN-VALUES(WA): red, green, blue. WA = red first, as listed under “Assign first”.'
		);
		expect(fc[1]).toBe('SELECT-UNASSIGNED-VARIABLE: WA, as listed under “Assign first”.');
		expect(fc[4]).toBe('Forward checking: NT loses red; SA loses red.');
		expect(fc).toContain(
			'Forward checking: NSW loses blue; SA loses blue. SA has no legal values left: terminate this branch.'
		);
		expect(fc).toContain(
			'Remove {V = blue} from the assignment (its inference left a variable without values).'
		);
		expect(fc).toContain('Remove {Q = green} from the assignment: no solution below it.');
		expect(fc).toContain('No values of NT left: return failure to the previous level.');
		const mac = sentences(backtrack(aus, { inference: 'mac', first: first.slice(0, 2) }));
		expect(
			mac.some(
				(s) => s.startsWith('Arc consistency (MAC): ') && s.endsWith('terminate this branch.')
			)
		).toBe(true);
		const none = backtrack(parseCspText('A, B in {1}\nA != B').csp!);
		const ns = sentences(none);
		expect(ns).toContain('No values of A left at the top level: the CSP has no solution.');
		expect(ns.at(-1)).toBe(
			'No solution: every value failed. 2 values tried, 1 assignment, 1 backtrack.'
		);
		expect(describeStep(none, 999)).toBe(ns.at(-1));
	});

	it('summarizes all-solution runs and limits', () => {
		const all = backtrack(parseCspText(queensText(4)).csp!, { all: true, inference: 'fc' });
		expect(describeResult(all)).toMatch(
			/^Search finished: 2 solutions\. \d+ values tried, \d+ assignments, \d+ backtracks, \d+ values removed by inference\.$/
		);
		expect(sentences(all)).toContain(
			'The assignment is complete: solution 1. Keep searching for more.'
		);
		// Backing out of a branch that held a solution, and the last failure, after solutions.
		const plain = sentences(backtrack(parseCspText(queensText(4)).csp!, { all: true }));
		expect(plain).toContain(
			'Remove {Q4 = 3} from the assignment (1 solution below it) and keep searching.'
		);
		expect(plain).toContain(
			'Remove {Q1 = 2} from the assignment (1 solution below it) and keep searching.'
		);
		expect(plain).toContain('Remove {Q2 = 4} from the assignment: no solution below it.');
		expect(plain.at(-2)).toBe(
			'No values of Q1 left at the top level: every branch has been searched.'
		);
		expect(plain.some((s) => s.includes('the CSP has no solution'))).toBe(false);
		const limit = backtrack(parseCspText(queensText(8)).csp!, { maxTried: 10 });
		expect(describeResult(limit)).toBe(
			'Stopped after 10 values tried (the limit for this run); 0 solutions found so far.'
		);
		expect(solutionText(limit)).toBe('');
		const empty = backtrack(aus, { valueOrdering: 'lcv' });
		expect(describeStep({ ...empty, steps: [] }, 0)).toBe('No steps.');
	});
});

describe('view', () => {
	it('draws the slide 18 tree at Q = red: consistent values not tried yet are pending', () => {
		const r = backtrack(aus);
		const at = r.steps.findIndex(
			(s) =>
				s.kind === 'try' &&
				s.consistent &&
				s.value === 'red' &&
				r.csp.variables[s.variable].name === 'Q'
		);
		const t = treeAt(r, at, { rejected: false });
		const byStatus = (st: string) => t.items.filter((i) => i.status === st).map((i) => i.label);
		expect(byStatus('root')).toEqual(['{ }']);
		expect(byStatus('path')).toEqual(['WA=red', 'NT=green', 'Q=red']);
		expect(byStatus('pending')).toEqual(['WA=green', 'WA=blue', 'NT=blue', 'Q=blue']);
		expect(byStatus('rejected')).toEqual([]);
		expect(
			treeAt(r, at)
				.items.filter((i) => i.status === 'rejected')
				.map((i) => i.label)
		).toEqual(['NT=red']);
		expect(t.current).toBe(r.steps[at].node);
		const end = treeAt(r, r.steps.length - 1);
		expect(end.items.filter((i) => i.status === 'solution').map((i) => i.label)).toEqual(['T=red']);
		const small = treeAt(r, r.steps.length - 1, { maxNodes: 3 });
		expect(small.items.filter((i) => i.status !== 'pending')).toHaveLength(3);
		expect(small.hidden).toBeGreaterThan(0);
	});

	it('marks failed branches and wipeouts', () => {
		const v = (n: string) => aus.variables.findIndex((x) => x.name === n);
		const r = backtrack(aus, {
			inference: 'fc',
			first: [
				{ variable: v('WA'), value: 'red' },
				{ variable: v('Q'), value: 'green' },
				{ variable: v('V'), value: 'blue' }
			]
		});
		const wipe = r.steps.findIndex((s) => s.kind === 'infer' && s.emptied !== null);
		expect(treeAt(r, wipe).items.find((i) => i.label === 'V=blue')!.status).toBe('wipeout');
		const t = treeAt(r, r.steps.length - 1);
		expect(t.items.find((i) => i.label === 'Q=green')!.status).toBe('failed');
		const layout = layoutTreeView(t, () => 60, 26);
		expect(layout.pos.size).toBe(t.items.length);
		expect(layout.width).toBeGreaterThan(0);
		expect(layoutTreeView({ items: [], current: 0, hidden: 0 }, () => 10, 20).width).toBe(0);
		// The slide 32 table at the wipeout: four rows, SA empty in the last.
		const rows = rowsAt(r, wipe);
		expect(rows.map((x) => x.label)).toEqual(['Start', 'WA = red', 'Q = green', 'V = blue']);
		expect(rows[3].domains[v('SA')]).toEqual([]);
		expect(rows[3].removed?.[v('SA')]).toEqual(['blue']);
		expect(rows[3].assigned?.[v('V')]).toBe('blue');
		expect(rows[3].current).toBe(true);
	});

	it('maps steps to pseudocode lines and variables', () => {
		const r = backtrack(aus, { inference: 'fc' });
		// With forward checking no inconsistent value is tried (line 5 never fails).
		const lines = new Set(r.steps.map((s) => lineOf(s)));
		expect([...lines].sort()).toEqual([1, 2, 3, 4, 6, 7, null].sort());
		const fail = backtrack(parseCspText('A, B in {1}\nA != B').csp!);
		expect(fail.steps.map((s) => lineOf(s))).toEqual([1, 3, 4, 6, 3, 4, 5, 11, 10, 11, null]);
		expect(lineOf(undefined)).toBeNull();
		expect(PSEUDOCODE).toHaveLength(11);
		expect(variableAt(r.steps[0])).toBeNull();
		expect(variableAt(r.steps[1])).toBe(0);
		expect(variableAt(undefined)).toBeNull();
	});

	it('chooses a drawing and computes the search facts of slides 13–14', () => {
		expect(drawingOf(aus)).toEqual({ kind: 'map' });
		expect(drawingOf(parseCspText(queensText(5)).csp!)).toEqual({ kind: 'queens', n: 5 });
		expect(drawingOf(parseCspText('A in {1}').csp!)).toEqual({ kind: 'graph' });
		expect(searchFacts(aus)).toEqual({ n: 7, m: 3, paths: 11_022_480n, leaves: 2187n });
		expect(searchFacts(parseCspText('A in {1}\nB in {1, 2}').csp!)).toEqual({
			n: 2,
			m: null,
			paths: 4n,
			leaves: 2n
		});
	});

	it('reports problems in “Assign first”', () => {
		expect(runSearch(aus, settings({ first: 'WA = pink' })).diagnostics[0].message).toBe(
			'pink is not in the domain of WA, {red, green, blue}.'
		);
		expect(runSearch(aus, settings({ first: 'X = red' })).diagnostics[0].message).toBe(
			'X is not a variable.'
		);
		expect(runSearch(aus, settings({ first: 'WA red' })).diagnostics[0].message).toMatch(
			/Write an assignment/
		);
		expect(runSearch(aus, settings({ first: 'WA = red, WA: green' })).diagnostics[0].message).toBe(
			'WA is assigned twice.'
		);
		expect(runSearch(aus, settings({ first: 'SA = blue; NT=green' })).run.steps[1]).toMatchObject({
			kind: 'select',
			reason: 'first',
			variable: 5
		});
	});
});

describe('content', () => {
	it('cites every note and question and names existing presets', () => {
		for (const x of [...NOTES, ...QUESTIONS]) {
			expect(x.cite).toBeDefined();
			if (x.preset) expect(presetById(x.preset.id), x.id).not.toBeNull();
		}
	});
});
