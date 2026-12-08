import { describe, expect, it } from 'vitest';
import { presetById } from './presets';
import { STEPS, analyze, derivation, negate, symbols } from './view';

const wedding = presetById('wedding')!.value;
const screening = presetById('screening')!.value;

describe('symbols and negation', () => {
	it('writes P(h | e) with the scenario’s names', () => {
		expect(negate('rain')).toBe('¬rain');
		expect(negate('Cavity = true')).toBe('¬(Cavity = true)');
		const s = symbols({ h: 'cancer', e: 'positive' });
		expect([s.posterior, s.likelihood, s.falseAlarm, s.notPrior]).toEqual([
			'P(cancer | positive)',
			'P(positive | cancer)',
			'P(positive | ¬cancer)',
			'P(¬cancer)'
		]);
	});
});

describe('analyze', () => {
	it('derives the slide 7 lines for the screening test', () => {
		const a = analyze(screening);
		expect(a.lines).toHaveLength(STEPS);
		expect(a.lines.map((l) => [l.num, l.den, l.value])).toEqual([
			['P(positive | cancer) P(cancer)', 'P(positive)', null],
			[
				'P(positive | cancer) P(cancer)',
				'P(positive | cancer) P(cancer) + P(positive | ¬cancer) P(¬cancer)',
				null
			],
			['0.8 × 0.01', '0.8 × 0.01 + 0.096 × 0.99', null],
			['0.008', '0.008 + 0.095', null],
			[null, null, '0.0776']
		]);
		expect(a.lines[0].lhs).toBe('P(cancer | positive)');
		expect(a.population).toBe(12_500);
		expect(a.automatic).toBe(true);
	});

	it('prints typed fractions as decimals in the numbers line', () => {
		const a = analyze(wedding);
		expect(a.lines[2].num).toBe('0.9 × 0.0137');
		expect(a.lines[3]).toMatchObject({ num: '0.0123', den: '0.0123 + 0.0986' });
		expect(a.population).toBe(730);
	});

	it('uses a typed population and falls back to a round one', () => {
		expect(analyze({ ...wedding, population: 3650 }).frequencies!.hAndE).toBeCloseTo(45, 9);
		const odd = analyze({
			...wedding,
			prior: '1/9973',
			likelihood: '1/9967',
			falseAlarm: '1/9949'
		});
		expect(odd.population).toBe(100_000);
		expect(odd.frequencies!.whole).toBe(false);
	});

	it('reports input problems per field and leaves numbers out', () => {
		const a = analyze({ ...wedding, prior: '1.5', falseAlarm: 'abc' });
		expect(a.result).toBeNull();
		expect(a.fieldDiagnostics.prior[0].message).toMatch(/at most 1/);
		expect(a.fieldDiagnostics.falseAlarm[0].message).toMatch(/not a probability/);
		expect(a.fieldDiagnostics.likelihood).toEqual([]);
		expect(a.lines[4].value).toBe('—');
		const zero = analyze({ ...wedding, prior: '1', likelihood: '0' });
		expect(zero.diagnostics[0].message).toBe(
			'P(predict) = 0: the evidence is impossible, so P(rain | predict) is not defined.'
		);
		expect(derivation(wedding, symbols(wedding), null)[2].num).toBe('—');
	});
});
