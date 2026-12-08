import { describe, expect, it } from 'vitest';
import {
	completeDbscanState,
	defaultDbscanState,
	isEps,
	isSavedDbscanState,
	isValidDbscanText
} from './state';

describe('DBSCAN URL state', () => {
	it('defaults to slide 46', () => {
		const d = defaultDbscanState();
		expect(d).toMatchObject({ eps: 1, minPts: 4, metric: 'euclidean', step: 0, point: null });
		expect(isSavedDbscanState(d)).toBe(true);
	});
	it('accepts preset links and overrides', () => {
		expect(completeDbscanState({ preset: 'moons' })).toMatchObject({ eps: 0.22, minPts: 4 });
		expect(completeDbscanState({ preset: 'moons', eps: 0.3, point: 4 })).toMatchObject({
			eps: 0.3,
			point: 4
		});
		expect(completeDbscanState({ points: '1 1' }).points).toBe('1 1');
	});
	it('rejects garbage', () => {
		for (const bad of [
			null,
			'v1',
			{ preset: 'no' },
			{ points: 'centroid: 1 1\n1 1' },
			{ eps: 0 },
			{ eps: -1 },
			{ eps: Infinity },
			{ minPts: 0 },
			{ minPts: 51 },
			{ metric: 'x' },
			{ point: 400 }
		])
			expect(isSavedDbscanState(bad)).toBe(false);
		expect(isEps(0.5)).toBe(true);
		expect(isValidDbscanText('A: 1 1')).toBe(true);
	});
});
