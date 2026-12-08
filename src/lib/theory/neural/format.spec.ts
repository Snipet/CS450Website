import { describe, expect, it } from 'vitest';
import {
	factor,
	formatFixed,
	formatNumber,
	formatScientific,
	formatSign,
	formatSlide,
	formatVector,
	superscript
} from './format';

describe('number formats', () => {
	it('trims decimals and uses a true minus sign', () => {
		expect(formatNumber(2.2)).toBe('2.2');
		expect(formatNumber(1.1664)).toBe('1.166');
		expect(formatNumber(-0.884)).toBe('−0.884');
		expect(formatNumber(4)).toBe('4');
		expect(formatNumber(-0.0001)).toBe('0');
		expect(formatNumber(Infinity)).toBe('∞');
		expect(formatNumber(-Infinity)).toBe('−∞');
		expect(formatNumber(NaN)).toBe('–');
		expect(formatNumber(1.23456, 2)).toBe('1.23');
		expect(formatNumber(1e22)).toBe('1.00e+22');
	});

	it('prints like slide 9', () => {
		expect(formatSlide(1)).toBe('1.0');
		expect(formatSlide(0)).toBe('0.0');
		expect(formatSlide(-1.5)).toBe('−1.5');
		expect(formatSlide(-2)).toBe('−2.0');
		expect(formatSlide(1.166, 2)).toBe('1.17');
		expect(formatSlide(2.2000000001, 2)).toBe('2.2');
		expect(formatFixed(0.90025)).toBe('0.90');
		expect(formatFixed(0.167982)).toBe('0.17');
		expect(formatFixed(-0.001)).toBe('0.00');
		expect(formatFixed(0.7645, 4)).toBe('0.7645');
		expect(`${formatSlide(0.17)}×${factor(formatSlide(-5.2))}`).toBe('0.17×(−5.2)');
		expect(factor('3.7')).toBe('3.7');
	});

	it('prints signs, vectors, and tiny numbers', () => {
		expect(formatSign(1)).toBe('+1');
		expect(formatSign(-1)).toBe('−1');
		expect(formatVector([1, -0.5])).toBe('(1, −0.5)');
		expect(formatScientific(9.5367431640625e-7)).toBe('9.54 × 10⁻⁷');
		expect(formatScientific(0.25)).toBe('0.25');
		expect(formatScientific(0)).toBe('0');
		expect(formatScientific(-2e9)).toBe('−2.00 × 10⁹');
		expect(superscript(-12)).toBe('⁻¹²');
	});
});
