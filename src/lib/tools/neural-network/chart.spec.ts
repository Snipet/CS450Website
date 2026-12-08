import { describe, expect, it } from 'vitest';
import { bars, functionPath, linearScale, nearestIndex, niceTicks, polyline } from './chart';

describe('chart geometry', () => {
	it('picks round ticks', () => {
		expect(niceTicks(0, 1, 4)).toEqual([0, 0.25, 0.5, 0.75, 1]);
		expect(niceTicks(-1, 2, 4)).toEqual([-1, 0, 1, 2]);
		expect(niceTicks(0, 0.7, 4)).toEqual([0, 0.2, 0.4, 0.6, 0.8]);
		expect(niceTicks(0, 2000, 4)).toEqual([0, 500, 1000, 1500, 2000]);
		expect(niceTicks(3, 3)).toEqual([2, 2.5, 3, 3.5, 4]);
		expect(niceTicks(NaN, 1)).toEqual([0]);
		expect(niceTicks(5, 1, 2)).toEqual([0, 2, 4, 6]);
	});

	it('maps domains onto ranges', () => {
		const s = linearScale(-6, 6, 0, 120);
		expect(s(0)).toBe(60);
		expect(s(6)).toBe(120);
		expect(linearScale(1, 1, 0, 10)(1)).toBe(0);
	});

	it('draws polylines with breaks', () => {
		expect(
			polyline([
				[0, 0],
				[1, 1],
				[NaN, NaN],
				[2, 2]
			])
		).toBe('M0 0L1 1M2 2');
		expect(polyline([])).toBe('');
	});

	it('samples a function and breaks at a jump', () => {
		const id = (v: number) => v;
		const sgnPath = functionPath((x) => (x > 0 ? 1 : -1), -1, 1, id, id, {
			samples: 2,
			jumps: [0]
		});
		expect(sgnPath).toBe('M-1 -1L0 -1M0 1L1 1');
		const clamped = functionPath((x) => 10 * x, 0, 1, id, id, { samples: 1, yMax: 5 });
		expect(clamped).toBe('M0 0L1 5');
	});

	it('lays out bars around zero', () => {
		const sy = linearScale(-1, 2, 90, 0); // 30 px per unit
		const b = bars([2, -1], sy, 10, 40, 0.5);
		expect(b[0]).toEqual({ x: 20, y: 0, width: 20, height: 60, labelY: -6 });
		expect(b[1]).toMatchObject({ x: 60, y: 60, height: 30, labelY: 104 });
	});

	it('finds the nearest sample', () => {
		expect(nearestIndex(2.6, 0, 1, 5)).toBe(3);
		expect(nearestIndex(-3, 0, 1, 5)).toBe(0);
		expect(nearestIndex(99, 0, 1, 5)).toBe(4);
		expect(nearestIndex(1, 0, 1, 0)).toBe(0);
	});
});
