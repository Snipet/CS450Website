import { describe, expect, it } from 'vitest';
import { CAVITY_TOOTHACHE, DENTIST, TOOTHACHE_WEATHER, TWO_DICE } from './builtins';
import {
	assignments,
	atomicEventText,
	chainRule,
	checkIndependence,
	conditionalDistribution,
	conditionalProbability,
	describeEvent,
	eventFacts,
	eventProbability,
	factorize,
	fullJointCount,
	independentCount,
	independentOfRest,
	isOrdering,
	marginal,
	matches,
	probabilityOf,
	rowAssignment,
	rowIndex,
	rowValues,
	rowsMatching,
	sameProbability,
	tableSize,
	totalProbability,
	variableIndex,
	type JointDistribution
} from './joint';
import { parseJointText } from './joint-text';
import { formatDecimals } from './numbers';

const table = (text: string): JointDistribution => parseJointText(text).joint!;
const ct = table(CAVITY_TOOTHACHE);
const dentist = table(DENTIST);
const weather = table(TOOTHACHE_WEATHER);
const dice = table(TWO_DICE);
const d3 = (x: number) => formatDecimals(x, 3);

describe('rows and atomic events', () => {
	it('keeps the slide 14 row order: Cavity outer, false before true', () => {
		expect(ct.variables.map((v) => v.name)).toEqual(['Cavity', 'Toothache']);
		expect(ct.p).toEqual([0.8, 0.1, 0.05, 0.05]);
		expect([0, 1, 2, 3].map((r) => atomicEventText(ct, r))).toEqual([
			'Cavity = false ∧ Toothache = false',
			'Cavity = false ∧ Toothache = true',
			'Cavity = true ∧ Toothache = false',
			'Cavity = true ∧ Toothache = true'
		]);
		expect(rowValues(ct, 2)).toEqual(['true', 'false']);
		expect(rowIndex(ct, ['true', 'false'])).toBe(2);
		expect(rowIndex(ct, ['maybe', 'false'])).toBe(-1);
		expect(rowIndex(ct, ['true'])).toBe(-1);
		expect(rowAssignment(ct, 1)).toEqual({ Cavity: 'false', Toothache: 'true' });
		expect(variableIndex(ct, 'Toothache')).toBe(1);
		expect(matches(ct, 1, { Toothache: 'true' })).toBe(true);
		expect(matches(ct, 1, { Weather: 'Sunny' })).toBe(false);
		expect(rowsMatching(ct, { Cavity: 'true' })).toEqual([2, 3]);
		expect(totalProbability(ct)).toBeCloseTo(1, 12);
	});

	it('counts table sizes: dⁿ entries, dⁿ − 1 independent numbers (slides 15, 29)', () => {
		expect(tableSize(dentist.variables)).toBe(8);
		expect(fullJointCount(dentist.variables)).toBe(7);
		expect(independentCount(dentist.variables)).toBe(3);
		expect(fullJointCount(weather.variables)).toBe(7);
		expect(independentCount(weather.variables)).toBe(4);
		expect(tableSize(dice.variables)).toBe(36);
		expect(assignments(ct.variables)).toEqual([
			['false', 'false'],
			['false', 'true'],
			['true', 'false'],
			['true', 'true']
		]);
	});
});

describe('marginalization (slides 17, 18, 20)', () => {
	it('sums out the other variable', () => {
		const cav = marginal(ct, ['Cavity']);
		expect(cav.variables.map((v) => v.name)).toEqual(['Cavity']);
		expect(cav.entries.map((e) => [e.values[0], d3(e.value), e.rows])).toEqual([
			['false', '0.9', [0, 1]],
			['true', '0.1', [2, 3]]
		]);
		const tooth = marginal(ct, ['Toothache']);
		expect(tooth.entries.map((e) => d3(e.value))).toEqual(['0.85', '0.15']);
		expect(tooth.entries[0].rows).toEqual([0, 2]);
		expect(probabilityOf(ct, {}).value).toBeCloseTo(1, 12);
		expect(marginal(dentist, ['Cavity']).entries.map((e) => d3(e.value))).toEqual(['0.8', '0.2']);
	});
});

describe('conditional probability (slides 19–21)', () => {
	it('reproduces slide 20', () => {
		const a = conditionalProbability(ct, { Cavity: 'true' }, { Toothache: 'false' });
		expect([a.joint, d3(a.evidence), d3(a.value)]).toEqual([0.05, '0.85', '0.059']);
		const b = conditionalProbability(ct, { Cavity: 'false' }, { Toothache: 'true' });
		expect([a.jointRows, b.joint, d3(b.evidence), d3(b.value)]).toEqual([
			[2],
			0.1,
			'0.15',
			'0.667'
		]);
	});

	it('handles conflicting values and impossible evidence', () => {
		const c = conditionalProbability(ct, { Cavity: 'true' }, { Cavity: 'false' });
		expect(c.joint).toBe(0);
		expect(c.value).toBe(0);
		const z = conditionalProbability(ct, { Cavity: 'true' }, { Toothache: 'maybe' });
		expect(Number.isNaN(z.value)).toBe(true);
	});

	it('reproduces the four conditional distributions of slide 21', () => {
		const dist = (q: string, ev: Record<string, string>) =>
			conditionalDistribution(ct, [q], ev).entries.map((e) => d3(e.value));
		expect(dist('Cavity', { Toothache: 'true' })).toEqual(['0.667', '0.333']);
		expect(dist('Cavity', { Toothache: 'false' })).toEqual(['0.941', '0.059']);
		expect(dist('Toothache', { Cavity: 'true' })).toEqual(['0.5', '0.5']);
		expect(dist('Toothache', { Cavity: 'false' })).toEqual(['0.889', '0.111']);
	});
});

describe('the normalization trick (slide 22)', () => {
	it('selects 0.8 and 0.1, sums to 0.9, renormalizes to 0.889 and 0.111', () => {
		const r = conditionalDistribution(ct, ['Toothache'], { Cavity: 'false' });
		expect(r.query.map((v) => v.name)).toEqual(['Toothache']);
		expect(r.hidden).toEqual([]);
		expect(r.selected).toEqual([
			{ row: 0, value: 0.8 },
			{ row: 1, value: 0.1 }
		]);
		expect(d3(r.total)).toBe('0.9');
		expect(r.entries.map((e) => [e.values[0], d3(e.value)])).toEqual([
			['false', '0.889'],
			['true', '0.111']
		]);
	});

	it('sums out hidden variables after selecting', () => {
		const r = conditionalDistribution(dentist, ['Cavity'], { Toothache: 'true' });
		expect(r.hidden.map((v) => v.name)).toEqual(['Catch']);
		expect(r.selected.map((s) => s.value)).toEqual([0.064, 0.012, 0.016, 0.108]);
		expect(r.summed.map((s) => d3(s.value))).toEqual(['0.08', '0.12']);
		expect(d3(r.total)).toBe('0.2');
		expect(r.entries.map((e) => d3(e.value))).toEqual(['0.4', '0.6']);
		// Evidence on unknown variables is ignored; impossible evidence gives NaN.
		expect(
			conditionalDistribution(ct, ['Cavity'], { Nope: 'x' }).entries.map((e) => d3(e.value))
		).toEqual(['0.9', '0.1']);
		const none = conditionalDistribution(ct, ['Cavity'], { Toothache: 'maybe' });
		expect(none.total).toBe(0);
		expect(none.entries.every((e) => Number.isNaN(e.value))).toBe(true);
	});
});

describe('events (slides 11, 12, 19, 24, 26)', () => {
	it('computes the axioms and the product rule for Cavity = true and Toothache = true', () => {
		const A = rowsMatching(ct, { Cavity: 'true' });
		const B = rowsMatching(ct, { Toothache: 'true' });
		const f = eventFacts(ct, A, B);
		expect(d3(f.pA)).toBe('0.1');
		expect(d3(f.pB)).toBe('0.15');
		expect(d3(f.pNotA)).toBe('0.9');
		expect(f.pAandB).toBe(0.05);
		expect(d3(f.pAorB)).toBe('0.2');
		expect(sameProbability(f.inclusionExclusion, f.pAorB)).toBe(true);
		expect(f.mutuallyExclusive).toBe(false);
		// Derived (not on the slides): P(A) P(B) = 0.015 ≠ 0.05, so not independent.
		expect(f.independent).toBe(false);
		expect(d3(f.pAgivenB)).toBe('0.333');
		expect(d3(f.pBgivenA)).toBe('0.5');
		expect(eventProbability(ct, [0, 3])).toBeCloseTo(0.85, 12);
	});

	it('mutually exclusive events with positive probability are not independent (slide 26)', () => {
		const eleven = [rowIndex(dice, ['5', '6']), rowIndex(dice, ['6', '5'])];
		const two = [rowIndex(dice, ['1', '1'])];
		const f = eventFacts(dice, eleven, two);
		expect(f.mutuallyExclusive).toBe(true);
		expect(f.pAandB).toBe(0);
		expect(f.independent).toBe(false);
		expect(d3(f.pA)).toBe('0.056');
		expect(sameProbability(f.pAorB, f.pA + f.pB)).toBe(true);
		const none = eventFacts(ct, [], []);
		expect(Number.isNaN(none.pAgivenB)).toBe(true);
	});

	it('writes events as propositions (slides 11, 13)', () => {
		expect(describeEvent(dice, [rowIndex(dice, ['5', '6']), rowIndex(dice, ['6', '5'])])).toBe(
			'(Die1, Die2) ∈ {(5, 6), (6, 5)}'
		);
		const w = rowsMatching(weather, { Weather: 'Cloudy' }).concat(
			rowsMatching(weather, { Weather: 'Snow' })
		);
		expect(describeEvent(weather, w)).toBe('Weather = Cloudy ∨ Weather = Snow');
		expect(
			describeEvent(weather, rowsMatching(weather, { Toothache: 'true', Weather: 'Snow' }))
		).toBe('Toothache = true ∧ Weather = Snow');
		const tc = rowsMatching(weather, { Toothache: 'true', Weather: 'Cloudy' }).concat(
			rowsMatching(weather, { Toothache: 'true', Weather: 'Snow' })
		);
		expect(describeEvent(weather, tc)).toBe(
			'Toothache = true ∧ (Weather = Cloudy ∨ Weather = Snow)'
		);
		expect(describeEvent(dice, rowsMatching(dice, { Die1: '1' }).slice(0, 4))).toBe(
			'Die1 = 1 ∧ Die2 ∈ {1, 2, 3, 4}'
		);
		expect(describeEvent(ct, [])).toBe('False');
		expect(describeEvent(ct, [0, 1, 2, 3])).toBe('True');
		expect(describeEvent(dice, [0, 7, 14, 21, 28, 35, 1])).toBe('7 atomic events');
		expect(describeEvent(ct, [0, 3])).toBe('(Cavity, Toothache) ∈ {(false, false), (true, true)}');
	});
});

describe('independence (slides 26–29)', () => {
	it('finds Cavity and Toothache dependent (derived: 0.05 ≠ 0.1 × 0.15)', () => {
		const r = checkIndependence(ct, 'Cavity', 'Toothache')!;
		expect(r.independent).toBe(false);
		expect(r.groups).toHaveLength(1);
		const cell = r.groups[0].cells.find((c) => c.x === 'true' && c.y === 'true')!;
		expect([cell.pxy, d3(cell.product)]).toEqual([0.05, '0.015']);
	});

	it('finds Toothache and Weather independent', () => {
		const r = checkIndependence(weather, 'Toothache', 'Weather')!;
		expect(r.independent).toBe(true);
		expect(r.groups[0].cells).toHaveLength(8);
	});

	it('finds Toothache and Catch dependent, but independent given Cavity (slide 28)', () => {
		expect(checkIndependence(dentist, 'Toothache', 'Catch')!.independent).toBe(false);
		const r = checkIndependence(dentist, 'Toothache', 'Catch', ['Cavity'])!;
		expect(r.independent).toBe(true);
		expect(r.groups.map((g) => [g.given, d3(g.pz)])).toEqual([
			[['false'], '0.8'],
			[['true'], '0.2']
		]);
		const c = r.groups[1].cells.find((x) => x.x === 'true' && x.y === 'true')!;
		expect([d3(c.pxy), d3(c.px), d3(c.py)]).toEqual(['0.54', '0.6', '0.9']);
	});

	it('rejects bad variable choices and skips impossible conditions', () => {
		expect(checkIndependence(ct, 'Cavity', 'Cavity')).toBeNull();
		expect(checkIndependence(ct, 'Cavity', 'Nope')).toBeNull();
		expect(checkIndependence(dentist, 'Toothache', 'Catch', ['Toothache'])).toBeNull();
		const zero = parseJointText('A B C P\nt t t 0.5\nt f t 0.5\nf t f 0\nf f f 0\n').joint!;
		const r = checkIndependence(zero, 'A', 'B', ['C'])!;
		expect(r.groups.find((g) => g.given[0] === 'f')!.skipped).toBe(true);
	});
});

describe('chain rule and factorization (slides 25, 29)', () => {
	it('multiplies P(xᵢ | x₁ … xᵢ₋₁) back to the table entry', () => {
		const order = ['Cavity', 'Catch', 'Toothache'];
		expect(isOrdering(dentist, order)).toBe(true);
		expect(isOrdering(dentist, ['Cavity', 'Catch'])).toBe(false);
		expect(isOrdering(dentist, ['Cavity', 'Catch', 'Catch'])).toBe(false);
		const row = rowIndex(dentist, ['true', 'true', 'true']);
		const { factors, product } = chainRule(dentist, order, row);
		expect(factors.map((f) => [f.variable, f.given, d3(f.probability)])).toEqual([
			['Cavity', [], '0.2'],
			['Catch', ['Cavity'], '0.9'],
			['Toothache', ['Cavity', 'Catch'], '0.6']
		]);
		expect(product).toBeCloseTo(0.108, 12);
		const short = chainRule(dentist, order, row, [[], ['Cavity'], ['Cavity']]);
		expect(short.factors[2].given).toEqual(['Cavity']);
		expect(short.product).toBeCloseTo(0.108, 12);
	});

	it('drops Catch from P(Toothache | Catch, Cavity): 7 numbers become 1 + 2 + 2 = 5', () => {
		const f = factorize(dentist, ['Cavity', 'Catch', 'Toothache']);
		expect(f.map((x) => [x.variable, x.parents, x.count, x.fullCount])).toEqual([
			['Cavity', [], 1, 1],
			['Catch', ['Cavity'], 2, 2],
			['Toothache', ['Cavity'], 2, 4]
		]);
		expect(f.reduce((s, x) => s + x.count, 0)).toBe(5);
		expect(f.reduce((s, x) => s + x.fullCount, 0)).toBe(7);
		expect(independentOfRest(dentist, 'Toothache', ['Cavity'], ['Catch'])).toBe(true);
		expect(independentOfRest(dentist, 'Toothache', [], ['Catch'])).toBe(false);
		expect(independentOfRest(dentist, 'Nope', [], ['Catch'])).toBe(false);
	});

	it('independent variables need Σ (dᵢ − 1) numbers', () => {
		const f = factorize(weather, ['Toothache', 'Weather']);
		expect(f.map((x) => [x.parents, x.count])).toEqual([
			[[], 1],
			[[], 3]
		]);
		const c = factorize(ct, ['Cavity', 'Toothache']);
		expect(c[1].parents).toEqual(['Cavity']);
		expect(c.reduce((s, x) => s + x.count, 0)).toBe(3);
	});
});
