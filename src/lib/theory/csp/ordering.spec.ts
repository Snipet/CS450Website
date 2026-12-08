import { describe, expect, it } from 'vitest';
import { backtrack } from './backtracking';
import { AUSTRALIA_TEXT, australiaText } from './problems';
import { lcvOrderAt, orderingAt, type PartialAssignment } from './ordering';
import { parseCspText } from './text';
import type { Csp, Value } from './types';

const AUSTRALIA = parseCspText(AUSTRALIA_TEXT).csp!;
const idx = (csp: Csp, name: string) => csp.variables.findIndex((v) => v.name === name);
const names = (csp: Csp, list: readonly number[]) => list.map((i) => csp.variables[i].name);
const partial = (csp: Csp, pairs: [string, Value][]): PartialAssignment =>
	pairs.map(([name, value]) => ({ variable: idx(csp, name), value }));

describe('orderingAt', () => {
	it('counts legal values and unassigned neighbors on the empty map (slide 23 starts at SA)', () => {
		const o = orderingAt(AUSTRALIA, [])!;
		expect(
			o.candidates.map((c) => [AUSTRALIA.variables[c.variable].name, c.legal, c.degree])
		).toEqual([
			['WA', 3, 2],
			['NT', 3, 3],
			['Q', 3, 3],
			['NSW', 3, 3],
			['V', 3, 2],
			['SA', 3, 5],
			['T', 3, 0]
		]);
		// Every variable ties under MRV; the first listed is picked.
		expect(names(AUSTRALIA, [o.mrv.variable])).toEqual(['WA']);
		expect(o.mrv.tied).toHaveLength(7);
		expect(names(AUSTRALIA, [o.degree.variable])).toEqual(['SA']);
		expect(o.degree.tied).toEqual([]);
		expect(names(AUSTRALIA, [o.mrvDegree.variable])).toEqual(['SA']);
	});

	it('picks NT after WA = red with pure MRV (slide 21) and SA with the degree tie-breaker', () => {
		const o = orderingAt(AUSTRALIA, partial(AUSTRALIA, [['WA', 'red']]))!;
		expect(o.candidates.map((c) => c.legal)).toEqual([2, 3, 3, 3, 2, 3]);
		expect(names(AUSTRALIA, o.mrv.tied)).toEqual(['NT', 'SA']);
		expect(names(AUSTRALIA, [o.mrv.variable])).toEqual(['NT']);
		expect(names(AUSTRALIA, [o.mrvDegree.variable])).toEqual(['SA']);
		expect(o.mrvDegree.tied).toEqual([]);
		expect(o.legal[idx(AUSTRALIA, 'NT')]).toEqual(['green', 'blue']);
		expect(o.legal[idx(AUSTRALIA, 'WA')]).toEqual(['red']);
	});

	it('forces SA after WA = red, NT = green (slide 21)', () => {
		const o = orderingAt(
			AUSTRALIA,
			partial(AUSTRALIA, [
				['WA', 'red'],
				['NT', 'green']
			])
		)!;
		expect(names(AUSTRALIA, [o.mrv.variable])).toEqual(['SA']);
		expect(o.mrv.tied).toEqual([]);
		expect(o.legal[idx(AUSTRALIA, 'SA')]).toEqual(['blue']);
		// Degree alone: NSW and SA both have three unassigned neighbors; NSW is listed first.
		expect(names(AUSTRALIA, o.degree.tied)).toEqual(['NSW', 'SA']);
		expect(names(AUSTRALIA, [o.degree.variable])).toEqual(['NSW']);
	});

	it('follows the slide 23 strip: SA, then NT (list order among NT, Q, NSW), then Q', () => {
		const csp = parseCspText(australiaText({ colors: ['blue', 'green', 'red'] })).csp!;
		const afterSa = orderingAt(csp, partial(csp, [['SA', 'blue']]))!;
		expect(names(csp, afterSa.mrvDegree.tied)).toEqual(['NT', 'Q', 'NSW']);
		expect(names(csp, [afterSa.mrvDegree.variable])).toEqual(['NT']);
		const afterNt = orderingAt(
			csp,
			partial(csp, [
				['SA', 'blue'],
				['NT', 'green']
			])
		)!;
		expect(names(csp, afterNt.mrv.tied)).toEqual(['WA', 'Q']);
		expect(names(csp, [afterNt.mrvDegree.variable])).toEqual(['Q']);
	});

	it('matches the select step of the backtracking run it is read from', () => {
		const p = partial(AUSTRALIA, [
			['Q', 'green'],
			['V', 'blue']
		]);
		const o = orderingAt(AUSTRALIA, p)!;
		const run = backtrack(AUSTRALIA, {
			variableOrdering: 'mrv-degree',
			first: p,
			maxTried: 2
		});
		const select = run.steps.filter((s) => s.kind === 'select').at(-1)!;
		expect(select.kind === 'select' && select.variable).toBe(o.mrvDegree.variable);
	});

	it('is null for an inconsistent, repeated or complete assignment', () => {
		expect(
			orderingAt(
				AUSTRALIA,
				partial(AUSTRALIA, [
					['WA', 'red'],
					['NT', 'red']
				])
			)
		).toBeNull();
		expect(
			orderingAt(
				AUSTRALIA,
				partial(AUSTRALIA, [
					['WA', 'red'],
					['WA', 'green']
				])
			)
		).toBeNull();
		const full = partial(AUSTRALIA, [
			['WA', 'red'],
			['NT', 'green'],
			['Q', 'red'],
			['NSW', 'green'],
			['V', 'red'],
			['SA', 'blue'],
			['T', 'green']
		]);
		expect(orderingAt(AUSTRALIA, full)).toBeNull();
		expect(orderingAt(AUSTRALIA, [{ variable: 9, value: 'red' }])).toBeNull();
	});
});

describe('lcvOrderAt', () => {
	it('orders Q after WA = red, NT = green as slide 25: red allows 1 value for SA, blue 0', () => {
		const p = partial(AUSTRALIA, [
			['WA', 'red'],
			['NT', 'green']
		]);
		const ranks = lcvOrderAt(AUSTRALIA, p, idx(AUSTRALIA, 'Q'))!;
		expect(ranks.map((r) => [r.value, r.ruledOut])).toEqual([
			['red', 1],
			['blue', 2],
			['green', null]
		]);
		const sa = idx(AUSTRALIA, 'SA');
		const nsw = idx(AUSTRALIA, 'NSW');
		const effects = (value: string) =>
			Object.fromEntries(
				ranks.find((r) => r.value === value)!.effects.map((e) => [e.variable, [e.left, e.removed]])
			);
		expect(effects('red')).toEqual({ [nsw]: [2, ['red']], [sa]: [1, []] });
		expect(effects('blue')).toEqual({ [nsw]: [2, ['blue']], [sa]: [0, ['blue']] });
	});

	it('keeps domain order for ties and works for any unassigned variable', () => {
		const ranks = lcvOrderAt(AUSTRALIA, [], idx(AUSTRALIA, 'T'))!;
		expect(ranks.map((r) => [r.value, r.ruledOut])).toEqual([
			['red', 0],
			['green', 0],
			['blue', 0]
		]);
		const sa = lcvOrderAt(AUSTRALIA, partial(AUSTRALIA, [['WA', 'red']]), idx(AUSTRALIA, 'SA'))!;
		// SA = green rules out green in NT, Q, NSW, V; SA = blue the same for blue; red is taken by WA.
		expect(sa.map((r) => [r.value, r.ruledOut])).toEqual([
			['green', 4],
			['blue', 4],
			['red', null]
		]);
	});

	it('is null for an assigned variable or an unusable assignment', () => {
		const p = partial(AUSTRALIA, [['WA', 'red']]);
		expect(lcvOrderAt(AUSTRALIA, p, idx(AUSTRALIA, 'WA'))).toBeNull();
		expect(
			lcvOrderAt(
				AUSTRALIA,
				partial(AUSTRALIA, [
					['WA', 'red'],
					['SA', 'red']
				]),
				idx(AUSTRALIA, 'Q')
			)
		).toBeNull();
	});
});
