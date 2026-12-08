import { describe, expect, it } from 'vitest';
import {
	formatChance,
	formatMoney,
	formatNumber,
	formatSigned,
	formatTolerance,
	formatValue
} from './format';

describe('number formats', () => {
	it('writes values to three decimals with a minus sign', () => {
		expect(formatValue(-0.04)).toBe('−0.040');
		expect(formatValue(0.917808)).toBe('0.918');
		expect(formatValue(-0.0001)).toBe('0.000');
		expect(formatValue(-Infinity)).toBe('−∞');
		expect(formatValue(Infinity)).toBe('+∞');
		expect(formatValue(NaN)).toBe('—');
		expect(formatValue(1, 1)).toBe('1.0');
	});

	it('drops trailing zeros', () => {
		expect(formatNumber(0.8)).toBe('0.8');
		expect(formatNumber(-0.04)).toBe('−0.04');
		expect(formatNumber(10)).toBe('10');
		expect(formatNumber(1 / 3, 3)).toBe('0.333');
		expect(formatNumber(-Infinity)).toBe('−∞');
		expect(formatNumber(Infinity)).toBe('∞');
		expect(formatSigned(1)).toBe('+1');
		expect(formatSigned(-1)).toBe('−1');
		expect(formatSigned(0)).toBe('0');
	});

	it('writes money as the slides do', () => {
		expect(formatMoney(61100)).toBe('$61,100');
		expect(formatMoney(4162.5)).toBe('$4,162.50');
		expect(formatMoney(3746.25)).toBe('$3,746.25');
		expect(formatMoney(0)).toBe('$0');
		expect(formatMoney(-5)).toBe('−$5');
	});

	it('writes simple chances as fractions', () => {
		expect([0.9, 0.75, 0.5, 0.1].map(formatChance)).toEqual(['9/10', '3/4', '1/2', '1/10']);
		expect(formatChance(0.37)).toBe('0.37');
		expect(formatChance(1)).toBe('1');
		expect(formatChance(0)).toBe('0');
	});

	it('writes tolerances as powers of ten', () => {
		expect(formatTolerance(1e-9)).toBe('10⁻⁹');
		expect(formatTolerance(1e-10)).toBe('10⁻¹⁰');
		expect(formatTolerance(0.01)).toBe('0.01');
	});
});
