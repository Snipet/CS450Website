import { describe, expect, it } from 'vitest';
import {
	ac3,
	allArcs,
	arcText,
	binaryNeighbors,
	parseArcList,
	removeInconsistentValues,
	type Ac3Step
} from './ac3';
import {
	AUSTRALIA_FC_DOMAINS,
	AUSTRALIA_TEXT,
	K4_TEXT,
	TWO_TWO_FOUR,
	australiaText
} from './problems';
import { formatDomain, parseCspText } from './text';
import type { Csp } from './types';

const parse = (text: string): Csp => parseCspText(text).csp!;
const aus = parse(AUSTRALIA_TEXT);
const fc = parse(australiaText({ domains: AUSTRALIA_FC_DOMAINS }));
const revisions = (csp: Csp, steps: Ac3Step[]) =>
	steps.flatMap((s) =>
		s.kind === 'revise'
			? [`${arcText(csp, s.arc)}${s.removed.length ? ` −${s.removed.join(',')}` : ''}`]
			: []
	);

describe('arcs and neighbors', () => {
	it('lists the 18 arcs of the map in variable order', () => {
		const arcs = allArcs(aus).map((a) => arcText(aus, a));
		expect(arcs).toHaveLength(18);
		expect(arcs.slice(0, 5)).toEqual(['WA → NT', 'WA → SA', 'NT → WA', 'NT → Q', 'NT → SA']);
		expect(binaryNeighbors(aus)[5].map((i) => aus.variables[i].name)).toEqual([
			'WA',
			'NT',
			'Q',
			'NSW',
			'V'
		]);
	});

	it('removes the values of Xi without an allowed value of Xj', () => {
		const r = removeInconsistentValues(
			fc,
			[3, 5],
			fc.variables.map((v) => v.domain)
		);
		expect(r).toEqual({ kept: [{ value: 'red', support: 'blue' }], removed: ['blue'] });
	});
});

describe('the slides 34–40 arc sequence', () => {
	it('checks SA → NSW, NSW → SA, V → NSW, SA → NT and empties SA', () => {
		const { arcs, diagnostics } = parseArcList(fc, 'SA → NSW, NSW -> SA\nV NSW; SA-NT');
		expect(diagnostics).toEqual([]);
		const r = ac3(fc, { script: arcs });
		expect(revisions(fc, r.steps)).toEqual([
			'SA → NSW',
			'NSW → SA −blue',
			'V → NSW −red',
			'SA → NT −blue'
		]);
		const nsw = r.steps.filter((s) => s.kind === 'revise')[1];
		// "If X loses a value, all pairs Z → X need to be rechecked" (slide 36).
		expect(nsw.kind === 'revise' && nsw.recheck.map((a) => arcText(fc, a))).toEqual([
			'Q → NSW',
			'V → NSW',
			'SA → NSW'
		]);
		expect(nsw.kind === 'revise' && nsw.added).toEqual([]);
		expect(r.outcome).toBe('empty');
		expect(fc.variables[r.steps.at(-1)!.kind === 'end' ? 5 : 0].name).toBe('SA');
		expect(formatDomain(r.domains[5])).toBe('{}');
		expect(formatDomain(r.domains[4])).toBe('{green, blue}');
	});

	it('reports arcs it cannot read', () => {
		const msgs = (t: string) => parseArcList(fc, t).diagnostics.map((d) => d.message);
		expect(msgs('SA')).toEqual(['Write an arc as "X → Y": "SA".']);
		expect(msgs('SA → X')).toEqual(['X is not a variable.']);
		expect(msgs('WA → V')).toEqual(['There is no binary constraint between WA and V.']);
		expect(msgs(Array(201).fill('SA → NT').join(','))).toEqual(['At most 200 arcs.']);
		expect(parseArcList(fc, ' , ').arcs).toEqual([]);
	});
});

describe('ac3 (slide 41)', () => {
	it('empties NT on the fifth arc after WA = red, Q = green (computed)', () => {
		const r = ac3(fc, { stopOnEmpty: true });
		expect(revisions(fc, r.steps)).toEqual([
			'WA → NT',
			'WA → SA',
			'NT → WA',
			'NT → Q',
			'NT → SA −blue'
		]);
		expect(r.outcome).toBe('empty');
		expect(r.checks).toBe(5);
	});

	it('re-adds (Xk, Xi) for every neighbor, Xj included, and keeps going as printed', () => {
		const r = ac3(fc);
		const fifth = r.steps.filter((s) => s.kind === 'revise')[4];
		expect(fifth.kind === 'revise' && fifth.added.map((a) => arcText(fc, a))).toEqual(['WA → NT']);
		expect(fifth.kind === 'revise' && fifth.already.map((a) => arcText(fc, a))).toEqual([
			'Q → NT',
			'SA → NT'
		]);
		expect(r.checks).toBeGreaterThan(5);
		expect(r.outcome).toBe('empty');
		const textbook = ac3(fc, { excludeSource: true });
		const t5 = textbook.steps.filter((s) => s.kind === 'revise')[4];
		expect(t5.kind === 'revise' && [...t5.added, ...t5.already].map((a) => arcText(fc, a))).toEqual(
			['WA → NT', 'Q → NT']
		);
	});

	it('removes nothing on the unassigned map or on K4 (slide 42)', () => {
		expect(ac3(aus).steps.every((s) => s.kind !== 'revise' || !s.removed.length)).toBe(true);
		const k4 = parse(K4_TEXT);
		const r = ac3(k4);
		expect(r.outcome).toBe('several');
		expect(r.checks).toBe(12);
	});

	it('applies unary constraints first and leaves out n-ary ones', () => {
		const r = ac3(parse('A, B in 1..3\nA != 1\nA < B'));
		expect(r.steps[0]).toMatchObject({ kind: 'domain', variable: 0, removed: [1] });
		expect(r.domains).toEqual([[2], [3]]);
		const crypt = ac3(parse(TWO_TWO_FOUR.text));
		expect(crypt.diagnostics.map((d) => d.message)).toEqual([
			'AC-3 works on binary constraints; O + O = R + 10 * X1 has 3 variables and is left out.',
			'AC-3 works on binary constraints; W + W + X1 = U + 10 * X2 has 4 variables and is left out.',
			'AC-3 works on binary constraints; T + T + X2 = O + 10 * F has 4 variables and is left out.'
		]);
		const capped = ac3(aus, { maxChecks: 3 });
		expect(capped.limited).toBe(true);
	});
});
