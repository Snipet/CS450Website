import { describe, expect, it } from 'vitest';
import { formatFixed, formatNumber, formatPercent, formatSigned, inFormula } from './format';

describe('formats', () => {
	it('write numbers as the slides do', () => {
		expect(formatNumber(2.025)).toBe('2.025');
		expect(formatNumber(-0.04)).toBe('−0.04');
		expect(formatNumber(-0.00001)).toBe('0');
		expect(formatNumber(Infinity)).toBe('∞');
		expect(formatNumber(-Infinity)).toBe('−∞');
		expect(formatFixed(-0.0355)).toBe('−0.04');
		expect(formatFixed(-0.001)).toBe('0.00');
		expect(formatSigned(1)).toBe('+1');
		expect(formatPercent(0.93333)).toBe('93.3%');
		expect(inFormula(-0.004)).toBe('(−0.004)');
		expect(inFormula(4.5)).toBe('4.5');
	});
});
