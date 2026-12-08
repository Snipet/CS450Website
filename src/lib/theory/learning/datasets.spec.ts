import { describe, expect, it } from 'vitest';
import {
	GENERATED_CLASSES,
	generateClasses,
	generateCurve,
	threeClusters,
	trueClass,
	trueCurve,
	trueSide
} from './datasets';
import { classCounts } from './points';

describe('generateClasses', () => {
	it('is reproducible and labeled by the true boundary without noise', () => {
		const a = generateClasses({ n: 50, shape: 'wave', noise: 0, seed: 4 });
		expect(a).toEqual(generateClasses({ n: 50, shape: 'wave', noise: 0, seed: 4 }));
		expect(a.points).toHaveLength(50);
		expect(a.classes).toEqual([...GENERATED_CLASSES]);
		for (const p of a.points) {
			expect(p.x).toBeGreaterThanOrEqual(0);
			expect(p.x).toBeLessThanOrEqual(1);
			expect(p.label).toBe(trueClass('wave', p.x, p.y));
		}
	});
	it('flips about the given share of labels', () => {
		const data = generateClasses({ n: 1000, shape: 'line', noise: 0.2, seed: 1 });
		const flipped = data.points.filter((p) => p.label !== trueClass('line', p.x, p.y)).length;
		expect(flipped).toBeGreaterThan(150);
		expect(flipped).toBeLessThan(250);
	});
	it('caps n and noise', () => {
		expect(generateClasses({ n: 5000, shape: 'circle', noise: 0, seed: 1 }).points).toHaveLength(
			1000
		);
		expect(generateClasses({ n: -3, shape: 'circle', noise: 0, seed: 1 }).points).toHaveLength(0);
	});
	it('knows each true side', () => {
		expect(trueSide('circle', 0.5, 0.5)).toBe(true);
		expect(trueSide('circle', 0, 0)).toBe(false);
		expect(trueSide('line', 0, 1)).toBe(true);
		expect(trueSide('wave', 0.25, 0.7)).toBe(false);
	});
});

describe('threeClusters', () => {
	it('has 90 clustered points plus outliers in three classes', () => {
		const d = threeClusters(1);
		expect(d.points).toHaveLength(102);
		expect(d.classes).toEqual(['red', 'green', 'blue']);
		expect(classCounts(d).reduce((a, c) => a + c, 0)).toBe(102);
		expect(threeClusters(1)).toEqual(d);
		expect(threeClusters(1, 0).points).toHaveLength(90);
	});
});

describe('generateCurve', () => {
	it('samples sin(2πx) with Gaussian noise', () => {
		const c = generateCurve({ n: 20, noise: 0, seed: 2 });
		expect(c.xs).toHaveLength(20);
		c.xs.forEach((x, i) => expect(c.ys[i]).toBeCloseTo(trueCurve(x), 2));
		expect(generateCurve({ n: 20, noise: 0.3, seed: 2 })).toEqual(
			generateCurve({ n: 20, noise: 0.3, seed: 2 })
		);
	});
});
