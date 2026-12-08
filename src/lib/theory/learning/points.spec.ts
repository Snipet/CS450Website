import { describe, expect, it } from 'vitest';
import {
	classCounts,
	dataBounds,
	formatNumber,
	formatPercent,
	makePointSet,
	niceBounds,
	niceTicks,
	pointName
} from './points';

describe('makePointSet', () => {
	it('orders classes as given, then by first appearance', () => {
		const s = makePointSet(
			[
				{ x: 0, y: 0, label: 'b' },
				{ x: 1, y: 1, label: 'c' },
				{ x: 2, y: 2, label: 'b' }
			],
			['a']
		);
		expect(s.classes).toEqual(['a', 'b', 'c']);
		expect(classCounts(s)).toEqual([0, 2, 1]);
		expect(pointName(s, 1)).toBe('2');
	});
	it('uses point names', () => {
		const s = makePointSet([{ x: 0, y: 0, label: 'a', name: 'S1' }]);
		expect(pointName(s, 0)).toBe('S1');
	});
});

describe('dataBounds', () => {
	it('covers the points and extras', () => {
		expect(
			dataBounds(
				[
					{ x: 1, y: 5 },
					{ x: 3, y: 2 }
				],
				[{ x: 0, y: 0 }]
			)
		).toEqual({
			x0: 0,
			x1: 3,
			y0: 0,
			y1: 5
		});
	});
	it('widens a single location and handles none', () => {
		expect(dataBounds([{ x: 2, y: 2 }])).toEqual({ x0: 1.5, x1: 2.5, y0: 1.5, y1: 2.5 });
		expect(dataBounds([])).toEqual({ x0: 0, x1: 1, y0: 0, y1: 1 });
	});
});

describe('niceTicks and niceBounds', () => {
	it('uses steps of 1, 2, 2.5 or 5 times a power of ten', () => {
		expect(niceTicks(0, 1, 5)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
		expect(niceTicks(4.41, 7.1, 5)).toEqual([5, 6, 7]);
		expect(niceTicks(3, 3)).toEqual([3]);
		expect(niceTicks(Number.NaN, 1)).toEqual([]);
		expect(niceTicks(10, 0, 2)).toEqual([0, 5, 10]);
	});
	it('ends the frame on half tick steps around the padded data', () => {
		const n = niceBounds({ x0: 4.5, x1: 6.6, y0: 3.4, y1: 6.9 });
		expect(n.bounds).toEqual({ x0: 4.25, x1: 6.75, y0: 3, y1: 7.5 });
		expect(n.xTicks).toEqual([4.5, 5, 5.5, 6, 6.5]);
		for (const t of n.yTicks) {
			expect(t).toBeGreaterThanOrEqual(n.bounds.y0);
			expect(t).toBeLessThanOrEqual(n.bounds.y1);
		}
	});
});

describe('formatNumber and formatPercent', () => {
	it('drops trailing zeros and uses a minus sign', () => {
		expect(formatNumber(60.75)).toBe('60.75');
		expect(formatNumber(-96.8)).toBe('−96.8');
		expect(formatNumber(2.0)).toBe('2');
		expect(formatNumber(1 / 3, 3)).toBe('0.333');
		expect(formatNumber(-0.0001)).toBe('0');
		expect(formatNumber(Infinity)).toBe('∞');
		expect(formatNumber(-Infinity)).toBe('−∞');
		expect(formatNumber(Number.NaN)).toBe('—');
	});
	it('writes percentages with one decimal', () => {
		expect(formatPercent(3 / 64)).toBe('4.7%');
		expect(formatPercent(0.3)).toBe('30%');
		expect(formatPercent(Number.NaN)).toBe('—');
	});
});
