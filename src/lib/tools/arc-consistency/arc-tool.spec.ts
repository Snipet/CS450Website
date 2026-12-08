import { describe, expect, it } from 'vitest';
import { SCHEDULING_TEXT, gac, parseCspText, type Csp } from '$lib/theory/csp';
import { decode, encode } from '$lib/url-state';
import { NOTES, QUESTIONS } from './content';
import { OUTCOME_TEXT, describeAc3Step, describeGacStep, pmArcText } from './describe';
import { ARC_PRESETS, AUSTRALIA_FC_TEXT, SLIDE_ARCS, matchPreset, presetById } from './presets';
import { completeArcState, defaultArcState, isSavedArcState, isValidCspText } from './state';
import {
	AC3_PSEUDOCODE,
	ac3Lines,
	domainRowAt,
	focusAt,
	gacLines,
	gacPseudocode,
	runArc,
	splitDepths,
	splitTreeAt,
	stepsOf,
	supportRows,
	type ArcRun
} from './view';

const parse = (text: string): Csp => parseCspText(text).csp!;
const runPreset = (id: string) => {
	const v = presetById(id)!;
	return runArc(parse(v.text), v);
};
const sentences = (arc: ArcRun) =>
	stepsOf(arc).map((_, i) =>
		arc.kind === 'gac'
			? describeGacStep(arc.run, i, { split: true })
			: describeAc3Step(arc.run, i, { script: arc.script })
	);

describe('arc tool state', () => {
	it('round-trips and accepts the LinkStates shapes', () => {
		const d = defaultArcState();
		expect(isSavedArcState(d)).toBe(true);
		const s = { ...d, algorithm: 'ac3' as const, arcs: 'A → B', step: 3 };
		expect(decode(encode(s), isSavedArcState)).toEqual(s);
		expect(completeArcState({ preset: 'crossword' }, presetById)).toMatchObject({
			split: true,
			step: 0
		});
		expect(completeArcState({ algorithm: 'ac3', arcs: SLIDE_ARCS })).toMatchObject({
			algorithm: 'ac3',
			text: SCHEDULING_TEXT
		});
		expect(completeArcState({ preset: 'x' }, presetById).text).toBe(SCHEDULING_TEXT);
	});

	it('rejects bad values', () => {
		for (const bad of [
			[],
			{ algorithm: 'ac4' },
			{ text: 'A in' },
			{ revisit: 'some' },
			{ split: 'yes' },
			{ arcs: 'x'.repeat(2001) },
			{ step: -2 },
			{ preset: 1 }
		])
			expect(isSavedArcState(bad)).toBe(false);
		expect(isValidCspText('A in {1}')).toBe(true);
	});
});

describe('arc presets', () => {
	it('parse, cite the slides and match themselves', () => {
		for (const p of ARC_PRESETS) {
			expect(isValidCspText(p.value.text), p.id).toBe(true);
			expect(p.cite).toBeDefined();
			expect(matchPreset(p.value)?.id).toBe(p.id);
			expect(runPreset(p.id).diagnostics, p.id).toEqual([]);
		}
		expect(presetById('nope')).toBeNull();
		expect(matchPreset({ ...presetById('scheduling')!, split: true })).toBeUndefined();
	});

	it('give the computed results their descriptions state', () => {
		const sched = runPreset('scheduling').arc;
		expect(sched.kind === 'gac' && [sched.run.checks, sched.run.outcome]).toEqual([36, 'unique']);
		const lit = runPreset('scheduling-slide-14').arc;
		expect(lit.kind === 'gac' && lit.run.checks).toBe(43);
		const cw = runPreset('crossword').arc;
		expect(cw.kind === 'gac' && cw.run.solutions).toHaveLength(2);
		const k4 = runPreset('no-solution').arc;
		expect(k4.kind === 'gac' && k4.run.outcome).toBe('several');
		const k4ac3 = runPreset('ac3-k4').arc;
		expect(k4ac3.kind === 'ac3' && k4ac3.run.checks).toBe(12);
		const map = runPreset('ac3-map').arc;
		expect(
			map.kind === 'ac3' && map.run.steps.some((s) => s.kind === 'revise' && s.removed.length)
		).toBe(false);
		const tree = runPreset('ac3-tree').arc;
		const removed =
			tree.kind === 'ac3'
				? tree.run.steps.flatMap((s) =>
						s.kind === 'revise' && s.removed.length
							? [`${tree.run.csp.variables[s.arc[0]].name}:${s.removed.join(',')}`]
							: []
					)
				: [];
		expect(removed.sort()).toEqual(['A:blue', 'B:green', 'D:blue']);
	});
});

describe('descriptions', () => {
	it('word the scheduling trace in the slides’ notation', () => {
		const s = sentences(runPreset('scheduling').arc);
		expect(s[0]).toBe('Domain consistency: B = 3 violates B ≠ 3, so dom(B) = {1, 2, 4}.');
		expect(s[1]).toBe('Domain consistency: C = 2 violates C ≠ 2, so dom(C) = {1, 3, 4}.');
		expect(s[2]).toBe('TDA starts with all 18 arcs ⟨X, c⟩ of the network, in constraint order.');
		expect(s[3]).toBe('⟨A, A ≠ B⟩ is arc consistent: every value of A has a support in dom(B).');
		expect(s[7]).toBe(
			'⟨C, C < D⟩: C = 4 has no support in dom(D) that satisfies C < D; delete it: dom(C) = {1, 3}. Add ⟨B, B ≠ C⟩ to TDA. ⟨E, E < C⟩ is already on TDA.'
		);
		expect(s.at(-2)).toBe(
			'TDA is empty. Each domain has a single value ⟹ unique solution: A = 4, B = 2, C = 3, D = 4, E = 1.'
		);
		expect(s.at(-1)).toBe(
			'Done: each domain has a single value ⟹ unique solution (36 arc checks).'
		);
	});

	it('word splitting, empty outcomes and limits', () => {
		const s = sentences(runPreset('crossword').arc);
		expect(s).toContain(
			'TDA is empty. Some domains have more than one value ⟹ there may or may not be a solution. Split a domain.'
		);
		expect(s).toContain('Split dom(1A) = {bus, has} in half: {bus} and {has}; solve each half.');
		expect(s).toContain(
			'Continue with dom(1A) = {bus}. Only the arcs of 1A’s constraints go back on TDA: ⟨1D, 1A[1] = 1D[1]⟩, ⟨2D, 1A[3] = 2D[1]⟩.'
		);
		expect(s.at(-1)).toBe('Done: domain splitting found 2 solutions (26 arc checks in all).');
		const v = presetById('crossword')!;
		const restart = runArc(parse(v.text), { ...v, restart: true }).arc;
		expect(
			restart.kind === 'gac' &&
				describeGacStep(
					restart.run,
					restart.run.steps.findIndex((x) => x.kind === 'branch'),
					{ restart: true }
				)
		).toBe('Continue with dom(1A) = {bus} and every arc back on TDA (restart from scratch).');
		const k4 = runArc(parse(presetById('no-solution')!.text), {
			...presetById('no-solution')!,
			split: true
		}).arc;
		const ks = sentences(k4);
		expect(
			ks.some((x) => x.startsWith('TDA is empty in this half. One domain is empty ⟹ no solution'))
		).toBe(true);
		expect(ks.at(-1)).toBe(
			'Done: domain splitting found 0 solutions (' +
				(k4.kind === 'gac' ? k4.run.checks : 0) +
				' arc checks in all).'
		);
		expect(ks.some((x) => x.includes('is empty; nothing to check'))).toBe(true);
		const empty = runPreset('scheduling').arc;
		expect(empty.kind === 'gac' && describeGacStep({ ...empty.run, steps: [] }, 0)).toBe(
			'No steps.'
		);
		// The three limits each get their own closing sentence.
		const wide = parse(
			'A, B, C, D, E, F in 0..59\nA + B + C + D + E = F\nA + B + C + D + E + F = 100'
		);
		const tuples = runArc(wide, { ...defaultArcState(), text: '' }).arc;
		expect(tuples.kind === 'gac' && describeGacStep(tuples.run, 999)).toMatch(
			/^Stopped after \d+ arc checks?: finding supports for an arc of a constraint on many variables tried too many combinations of values \(the limit for this run\)\.$/
		);
		const nodes = gac(parse('A, B, C in 1..8\nA != B\nB != C'), { split: true, maxNodes: 3 });
		expect(describeGacStep(nodes, 999)).toBe(
			'Stopped after 3 splits of the domain-splitting tree (the limit for this run).'
		);
		const checks = gac(parse(SCHEDULING_TEXT), { maxChecks: 5 });
		expect(describeGacStep(checks, 999)).toBe(
			'Stopped after 5 arc checks (the limit for this run).'
		);
	});

	it('word the slides 34–40 arcs and the AC-3 queue', () => {
		const s = sentences(runPreset('ac3-slides').arc);
		expect(s[0]).toBe('Check the arcs in the order listed: SA → NSW, NSW → SA, V → NSW, SA → NT.');
		expect(s[1]).toBe(
			'SA → NSW is consistent: every value of SA has an allowed value of NSW (blue: red).'
		);
		expect(s[2]).toBe(
			'NSW → SA: NSW = blue has no allowed value of SA; delete it. All pairs Z → NSW need to be rechecked: Q → NSW, V → NSW, SA → NSW.'
		);
		expect(s[4]).toBe(
			'SA → NT: SA = blue has no allowed value of NT; delete it. DOMAIN[SA] is empty: no solution. All pairs Z → SA need to be rechecked: WA → SA, NT → SA, Q → SA, NSW → SA, V → SA.'
		);
		expect(s.at(-1)).toBe('All listed arcs checked. One domain is empty ⟹ no solution (SA empty).');
		const q = sentences(runPreset('ac3-queue').arc);
		expect(q[0]).toBe('The queue starts with all 18 arcs (Xi, Xj) of the CSP.');
		expect(q[5]).toBe(
			'NT → SA: NT = blue has no allowed value of SA; delete it. DOMAIN[NT] is empty: no solution. Add (WA, NT) to the queue. (Q, NT) and (SA, NT) are already in the queue.'
		);
		expect(q.some((x) => x.includes('DOMAIN[') && x.includes('is empty; nothing to delete'))).toBe(
			true
		);
		const d = sentences(
			runArc(parse('A, B in 1..3\nA != 1\nA < B'), { ...defaultArcState(), algorithm: 'ac3' }).arc
		);
		expect(d[0]).toBe('Domain consistency: A = 1 violates A ≠ 1, so dom(A) = {2, 3}.');
		const lim = runArc(parse(AUSTRALIA_FC_TEXT), { ...defaultArcState(), algorithm: 'ac3' });
		expect(lim.arc.kind === 'ac3' && describeAc3Step({ ...lim.arc.run, steps: [] }, 0)).toBe(
			'No steps.'
		);
		expect(pmArcText(parse(SCHEDULING_TEXT), { variable: 0, constraint: 2 })).toBe('⟨A, A ≠ B⟩');
		expect(OUTCOME_TEXT.unique).toBe('Each domain has a single value ⟹ unique solution');
	});
});

describe('view', () => {
	it('shows the domains, the focus and the supports of a step', () => {
		const arc = runPreset('scheduling').arc;
		const removal = stepsOf(arc).findIndex((s) => s.kind === 'arc' && s.removed.length);
		const row = domainRowAt(arc, removal);
		expect(row.removed?.[2]).toEqual([4]);
		expect(row.domains[2]).toEqual([1, 3]);
		expect(focusAt(arc, removal)).toEqual({ variable: 2, other: null });
		expect(supportRows(arc, removal)).toEqual([
			{ value: '1', support: 'D = 2' },
			{ value: '3', support: 'D = 4' },
			{ value: '4', support: null }
		]);
		expect(supportRows(arc, 0)).toEqual([]);
		expect(domainRowAt(arc, 0).removed?.[1]).toEqual([3]);
		expect(focusAt(arc, 2)).toEqual({ variable: null, other: null });
		const ac = runPreset('ac3-slides').arc;
		expect(focusAt(ac, 2)).toEqual({ variable: 3, other: 5 });
		expect(supportRows(ac, 2)).toEqual([
			{ value: 'red', support: 'SA = blue' },
			{ value: 'blue', support: null }
		]);
		expect(domainRowAt(ac, 2).removed?.[3]).toEqual(['blue']);
	});

	it('maps steps to pseudocode lines', () => {
		expect(gacPseudocode('other')[6]).toContain('c′ ≠ c');
		expect(gacPseudocode('all')[6]).not.toContain('c′ ≠ c');
		const arc = runPreset('crossword').arc;
		const lines = new Set(
			stepsOf(arc).flatMap((s) => (arc.kind === 'gac' ? gacLines(s as never) : []))
		);
		expect([...lines].sort((a, b) => a - b)).toEqual([1, 2, 4, 5, 6, 7, 8, 9, 10]);
		expect(gacLines(undefined)).toEqual([]);
		const ac = runPreset('ac3-queue').arc;
		const l2 = new Set(stepsOf(ac).flatMap((s) => ac3Lines(s as never)));
		expect([...l2].sort((a, b) => a - b)).toEqual([3, 4, 5, 6, 7, 8, 12, 13, 14]);
		expect(ac3Lines(undefined)).toEqual([]);
		expect(AC3_PSEUDOCODE[12]).toBe(
			'      if no value y in DOMAIN[Xj] allows (x,y) to satisfy the constraint Xi ↔ Xj'
		);
	});

	it('builds the split tree up to a step', () => {
		const arc = runPreset('crossword').arc;
		if (arc.kind !== 'gac') throw new Error('gac');
		const end = splitTreeAt(arc.run, arc.run.steps.length - 1);
		expect(end.map((t) => [t.label, t.outcome])).toEqual([
			['All domains', 'several'],
			['dom(1A) = {bus}', 'unique'],
			['dom(1A) = {has}', 'unique']
		]);
		expect(end[1].solution).toBe('1A = bus, 1D = buys, 2D = search, 3A = year, 4A = car');
		expect([...splitDepths(end).values()]).toEqual([0, 1, 1]);
		const early = splitTreeAt(arc.run, 3);
		expect(early).toHaveLength(1);
		expect(early[0].outcome).toBeNull();
		expect(early[0].current).toBe(true);
	});

	it('reports a bad arc list and n-ary constraints', () => {
		const csp = parse(AUSTRALIA_FC_TEXT);
		const r = runArc(csp, {
			...defaultArcState(),
			algorithm: 'ac3',
			text: AUSTRALIA_FC_TEXT,
			arcs: 'SA → X'
		});
		expect(r.diagnostics.map((d) => d.message)).toEqual(['X is not a variable.']);
		expect(r.arc.kind === 'ac3' && r.arc.script).toBe(false);
		const crypt = runArc(parse('A, B, C in 1..3\nA + B = C'), {
			...defaultArcState(),
			algorithm: 'ac3'
		});
		expect(crypt.diagnostics).toHaveLength(1);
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
