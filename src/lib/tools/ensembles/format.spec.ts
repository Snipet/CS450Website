import { describe, expect, it } from 'vitest';
import { labelText, listText, num, pct, sub } from './format';

describe('number formatting', () => {
	it('writes α, ε, and weights as the slides do, without rounding small values to 0', () => {
		expect(num(1.7380493)).toBe('1.738');
		expect(num(2.7784140308)).toBe('2.7784');
		expect(num(0.030000000000000006)).toBe('0.03');
		expect(num(0.0038461538)).toBe('0.00385');
		expect(num(0.000264084)).toBe('0.000264');
		expect(num(0.00088)).toBe('0.00088');
		expect(num(-3.0791)).toBe('−3.0791');
		expect(num(Infinity)).toBe('∞');
		expect(num(-Infinity)).toBe('−∞');
		expect(num(NaN)).toBe('–');
		expect(num(0)).toBe('0');
		expect(num(1.234e-7)).toBe('1.23e−7');
		expect(num(0.3108974, 3)).toBe('0.311');
	});

	it('percentages, labels, subscripts, lists', () => {
		expect(pct(0.7)).toBe('70%');
		expect(pct(0.0604449, 2)).toBe('6.04%');
		expect(pct(Infinity)).toBe('–');
		expect(labelText(-1)).toBe('-1');
		expect(labelText(1)).toBe('1');
		expect(sub(10)).toBe('₁₀');
		expect(listText(['a'])).toBe('a');
		expect(listText(['a', 'b'])).toBe('a and b');
		expect(listText(['a', 'b', 'c'])).toBe('a, b, and c');
	});
});
