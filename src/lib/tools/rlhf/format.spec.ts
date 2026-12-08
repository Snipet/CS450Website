import { describe, expect, it } from 'vitest';
import { formatNumber, formatSigned, inFormula } from './format';

describe('formats', () => {
	it('write numbers with a minus sign and signs where asked', () => {
		expect(formatNumber(-0.625)).toBe('−0.625');
		expect(formatNumber(-0.00001)).toBe('0');
		expect(formatNumber(Infinity)).toBe('∞');
		expect(formatNumber(-Infinity)).toBe('−∞');
		expect(formatSigned(0.375)).toBe('+0.375');
		expect(formatSigned(0)).toBe('0');
		expect(formatSigned(0.00001)).toBe('0');
		expect(inFormula(-3)).toBe('(−3)');
		expect(inFormula(3)).toBe('3');
	});
});
