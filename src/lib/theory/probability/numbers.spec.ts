import { describe, expect, it } from 'vitest';
import {
	approxEqual,
	formatCount,
	formatDecimals,
	formatFraction,
	formatLog,
	formatSignificant,
	fraction,
	fractionTimes,
	fractionValue,
	gcd,
	lcm,
	oneMinus,
	parseNumber,
	parseProbability
} from './numbers';

describe('approxEqual', () => {
	it('ignores floating-point noise only', () => {
		expect(approxEqual(0.8 + 0.05, 0.85)).toBe(true);
		expect(approxEqual(0.4 * 6 - 0.6 * 4, 0)).toBe(true);
		expect(approxEqual(0.85, 0.86)).toBe(false);
		expect(approxEqual(NaN, NaN)).toBe(false);
		expect(approxEqual(Infinity, Infinity)).toBe(true);
	});
});

describe('fractions', () => {
	it('reduces and combines', () => {
		expect(gcd(12n, 18n)).toBe(6n);
		expect(lcm(4n, 6n)).toBe(12n);
		expect(lcm(0n, 6n)).toBe(0n);
		expect(fraction(5n, 365n)).toEqual({ num: 1n, den: 73n });
		expect(fraction(3n, -6n)).toEqual({ num: -1n, den: 2n });
		expect(fractionTimes(fraction(1n, 73n), fraction(9n, 10n))).toEqual({ num: 9n, den: 730n });
		expect(oneMinus(fraction(1n, 73n))).toEqual({ num: 72n, den: 73n });
		expect(fractionValue(fraction(1n, 9n))).toBeCloseTo(0.1111111, 6);
		expect(formatFraction(fraction(2n, 6n))).toBe('1/3');
		expect(formatFraction(fraction(4n, 2n))).toBe('2');
		expect(() => fraction(1n, 0n)).toThrow();
	});
});

describe('parseNumber and parseProbability', () => {
	it('reads decimals, leading-dot decimals, fractions and percentages exactly', () => {
		expect(parseProbability('0.8')).toMatchObject({ value: 0.8, exact: { num: 4n, den: 5n } });
		expect(parseProbability('.001').value).toBe(0.001);
		expect(parseProbability(' 5/365 ')).toMatchObject({ exact: { num: 1n, den: 73n } });
		expect(parseProbability('35/36').value).toBeCloseTo(35 / 36, 12);
		expect(parseProbability('9.6%')).toMatchObject({
			value: 0.096,
			exact: { num: 12n, den: 125n }
		});
		expect(parseProbability('1').value).toBe(1);
		expect(parseProbability('0').value).toBe(0);
		expect(parseProbability('0.5/2').value).toBe(0.25);
	});

	it('reports bad input as diagnostics with spans', () => {
		for (const bad of ['', 'abc', '-0.1', '1e-3', '1/', '0..5', '2/0']) {
			const r = parseProbability(bad);
			expect(r.value).toBeNull();
			expect(r.diagnostics[0].severity).toBe('error');
		}
		const r = parseProbability('  1.5', { offset: 10 });
		expect(r.value).toBeNull();
		expect(r.diagnostics.at(-1)!.message).toMatch(/at most 1/);
		expect(r.diagnostics.at(-1)!.span).toEqual({ start: 12, end: 15, source: null });
		expect(parseProbability('1234567890123').diagnostics[0].message).toMatch(/digits/);
		expect(parseNumber('3/2').value).toBe(1.5);
	});
});

describe('formatting', () => {
	it('three decimals as in the Probability Review deck', () => {
		expect(formatDecimals(0.05 / 0.85)).toBe('0.059');
		expect(formatDecimals(0.1 / 0.15)).toBe('0.667');
		expect(formatDecimals(0.05 / 0.1)).toBe('0.5');
		expect(formatDecimals(0.8 / 0.9)).toBe('0.889');
		expect(formatDecimals(0.8 + 0.05)).toBe('0.85');
		expect(formatDecimals(1)).toBe('1');
		expect(formatDecimals(4.44e-16)).toBe('0');
		expect(formatDecimals(0.0002)).toBe('0.0002');
		expect(formatDecimals(0.00002)).toBe('2 × 10⁻⁵');
		expect(formatDecimals(0.00062811126)).toBe('0.000628');
		expect(formatDecimals(-0.25)).toBe('−0.25');
	});

	it('three significant digits as in the Bayesian Inference deck', () => {
		expect(formatSignificant(0.008 / (0.008 + 0.09504))).toBe('0.0776');
		expect(formatSignificant(0.9 * 0.014)).toBe('0.0126');
		expect(formatSignificant(0.1 * 0.986)).toBe('0.0986');
		expect(formatSignificant(1 / 9)).toBe('0.111');
		expect(formatSignificant(0.096 * 0.99)).toBe('0.095');
		expect(formatSignificant(0.008)).toBe('0.008');
		expect(formatSignificant(9.05791e-7)).toBe('9.06 × 10⁻⁷');
		expect(formatSignificant(0)).toBe('0');
		expect(formatSignificant(NaN)).toBe('—');
		expect(formatSignificant(-Infinity)).toBe('−∞');
		expect(formatSignificant(28.5429)).toBe('28.5');
		expect(formatSignificant(12500)).toBe('12500');
		expect(formatSignificant(1e22)).toBe('1 × 10²²');
		expect(formatSignificant(-2.5e15)).toBe('−2.5 × 10¹⁵');
	});

	it('counts and logs', () => {
		expect(formatCount(12500)).toBe('12,500');
		expect(formatCount(950.4)).toBe('950.4');
		expect(formatCount(80.0000000001)).toBe('80');
		expect(formatLog(Math.log(9.05791e-7))).toBe('−13.914');
		expect(formatLog(-Infinity)).toBe('−∞');
		expect(formatLog(0.5)).toBe('0.500');
	});
});
