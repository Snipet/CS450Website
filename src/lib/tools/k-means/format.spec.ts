import { describe, expect, it } from 'vitest';
import {
	chartDigits,
	coord,
	coordDigits,
	fixed,
	listText,
	num,
	plural,
	shortList,
	totalDigits
} from './format';

describe('format', () => {
	it('num and fixed use a Unicode minus and grouping', () => {
		expect(num(-0.08)).toBe('−0.08');
		expect(num(16535)).toBe('16,535');
		expect(num(0.5882, 2)).toBe('0.59');
		expect(num(-0.0001)).toBe('0');
		expect(num(Infinity)).toBe('∞');
		expect(num(-Infinity)).toBe('−∞');
		expect(num(NaN)).toBe('–');
		expect(fixed(0.15, 3)).toBe('0.150');
		expect(fixed(-0.0001, 2)).toBe('0.00');
		expect(fixed(-1.5, 1)).toBe('−1.5');
		expect(fixed(Infinity)).toBe('∞');
	});
	it('coordinates and digits', () => {
		expect(coord([-0.08, 2.747])).toBe('(−0.08, 2.747)');
		expect(coord([62, 84944.4], 0)).toBe('(62, 84944)');
		expect([
			coordDigits(4),
			coordDigits(26),
			coordDigits(5000),
			coordDigits(200000),
			coordDigits(0)
		]).toEqual([3, 2, 1, 0, 3]);
		expect([totalDigits(36.5), totalDigits(16535)]).toEqual([2, 0]);
		expect([chartDigits(5), chartDigits(50), chartDigits(5000)]).toEqual([2, 1, 0]);
	});
	it('lists and plurals', () => {
		expect(listText([])).toBe('');
		expect(listText(['a'])).toBe('a');
		expect(listText(['a', 'b', 'c'])).toBe('a, b and c');
		expect(shortList(['a', 'b', 'c'], 2)).toBe('a, b and 1 more');
		expect(shortList(['a', 'b'], 2)).toBe('a and b');
		expect(plural(1, 'point')).toBe('1 point');
		expect(plural(1500, 'point')).toBe('1,500 points');
	});
});
