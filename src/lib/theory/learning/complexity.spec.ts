import { describe, expect, it } from 'vitest';
import { bestLevel, knnSweep, polynomialSweep, regionChange, treeSweep } from './complexity';
import { generateClasses, generateCurve } from './datasets';

const opts = { shape: 'wave' as const, noise: 0.15 };
const train = generateClasses({ n: 150, seed: 1, ...opts });
const validation = generateClasses({ n: 150, seed: 2, ...opts });
const test = generateClasses({ n: 150, seed: 3, ...opts });

describe('treeSweep', () => {
	const s = treeSweep(train, validation, test, [0, 1, 2, 3, 4, 6, 8, 12]);
	it('lowers the training error as the tree gets deeper, down to 0', () => {
		const tr = s.levels.map((l) => l.trainError);
		for (let i = 1; i < tr.length; i++) expect(tr[i]).toBeLessThanOrEqual(tr[i - 1] + 1e-12);
		expect(tr[tr.length - 1]).toBe(0);
		expect(s.levels.map((l) => l.size)[0]).toBe(1);
	});
	it('has a validation error above the training error once the tree fits the noise', () => {
		const deep = s.levels[s.levels.length - 1];
		expect(deep.validationError).toBeGreaterThan(deep.trainError);
		expect(s.levels[s.best].validationError).toBeLessThan(s.levels[0].validationError);
	});
});

describe('knnSweep', () => {
	it('gives 1-NN no training errors', () => {
		const s = knnSweep(train, validation, test, [51, 15, 5, 1]);
		expect(s.levels.map((l) => l.value)).toEqual([51, 15, 5, 1]);
		expect(s.levels[3].trainError).toBe(0);
		expect(s.levels[3].validationError).toBeGreaterThan(0);
	});
});

describe('polynomialSweep', () => {
	it('lowers the training MSE as the degree grows', () => {
		const tr = generateCurve({ n: 15, noise: 0.3, seed: 1 });
		const va = generateCurve({ n: 50, noise: 0.3, seed: 2 });
		const te = generateCurve({ n: 50, noise: 0.3, seed: 3 });
		const s = polynomialSweep(tr, va, te, [0, 1, 3, 5, 9, 12]);
		const mse = s.levels.map((l) => l.trainError);
		for (let i = 1; i < mse.length; i++) expect(mse[i]).toBeLessThanOrEqual(mse[i - 1] + 1e-9);
		const best = s.levels[s.best];
		expect(best.value).toBeGreaterThanOrEqual(3);
		expect(best.value).toBeLessThan(12);
		expect(s.levels[5].validationError).toBeGreaterThan(best.validationError);
	});
});

describe('bestLevel', () => {
	it('takes the simplest level on ties', () => {
		const level = (v: number, e: number) => ({
			value: v,
			trainError: 0,
			validationError: e,
			testError: 0,
			size: v
		});
		expect(bestLevel([level(1, 0.3), level(2, 0.2), level(3, 0.2)])).toBe(1);
	});
});

describe('regionChange', () => {
	it('is the share of cells that differ', () => {
		const bounds = { x0: 0, x1: 1, y0: 0, y1: 1 };
		const a = { cols: 2, rows: 2, bounds, cells: Int8Array.from([0, 0, 1, 1]) };
		const b = { cols: 2, rows: 2, bounds, cells: Int8Array.from([0, 1, 1, -1]) };
		expect(regionChange(a, b)).toBe(0.5);
		expect(regionChange(a, { ...a, cells: new Int8Array(0) })).toBe(0);
	});
});
