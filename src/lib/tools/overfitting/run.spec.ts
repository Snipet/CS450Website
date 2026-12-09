import { describe, expect, it } from 'vitest';
import {
	DEGREES,
	KNN_KS,
	TREE_DEPTHS,
	changeMask,
	errorName,
	levelMark,
	levelName,
	levelsFor,
	modelAt,
	regimeAt,
	runBiasVariance,
	sampleSeeds,
	samples,
	sweep
} from './run';

const tree = {
	family: 'tree' as const,
	shape: 'circle' as const,
	nTrain: 120,
	nHeld: 150,
	noise: 0.1,
	seed: 1
};

describe('samples', () => {
	it('draws three sets from one distribution with different seeds', () => {
		const s = samples(tree);
		expect(s.kind).toBe('classes');
		if (s.kind !== 'classes') return;
		expect(s.train.points).toHaveLength(120);
		expect(s.validation.points).toHaveLength(150);
		expect(s.test.points).toHaveLength(150);
		expect(s.validation.points).not.toEqual(s.test.points);
		expect(sampleSeeds(4)).toEqual({ train: 4, validation: 1004, test: 2004 });
	});
	it('draws curves for polynomials', () => {
		const s = samples({ ...tree, family: 'polynomial', nTrain: 15 });
		expect(s.kind).toBe('curve');
		if (s.kind === 'curve') expect(s.train.xs).toHaveLength(15);
	});
});

describe('levels and sweeps', () => {
	it('lists levels simplest first and within the training size', () => {
		expect(levelsFor('tree', 10)).toBe(TREE_DEPTHS);
		expect(levelsFor('knn', 60)).toEqual(KNN_KS.filter((k) => k <= 60));
		expect(levelsFor('polynomial', 8)).toEqual(DEGREES.filter((d) => d <= 7));
	});
	it('sweeps each family', () => {
		const t = sweep(tree, samples(tree));
		expect(t.family).toBe('tree');
		expect(t.levels[t.levels.length - 1].trainError).toBe(0);
		const k = { ...tree, family: 'knn' as const };
		const ks = sweep(k, samples(k));
		expect(ks.levels[ks.levels.length - 1]).toMatchObject({ value: 1, trainError: 0 });
		const p = { ...tree, family: 'polynomial' as const, nTrain: 15, noise: 0.3 };
		const ps = sweep(p, samples(p));
		expect(ps.family).toBe('polynomial');
		expect(ps.levels[0].value).toBe(0);
	});
	it('marks underfitting and overfitting around the chosen level', () => {
		const t = sweep(tree, samples(tree));
		expect(regimeAt(t, t.best)).toBe('chosen');
		if (t.best > 0) expect(regimeAt(t, 0)).toBe('underfitting');
		expect(regimeAt(t, t.levels.length - 1)).toBe(
			t.best === t.levels.length - 1 ? 'chosen' : 'overfitting'
		);
	});
	it('names levels and errors', () => {
		expect(levelName('tree')).toBe('max_depth');
		expect(levelName('knn')).toBe('k');
		expect(levelName('polynomial')).toBe('degree');
		expect(levelMark('tree')).toBe('`max_depth`');
		expect(levelMark('knn')).toBe('k');
		expect(levelMark('polynomial')).toBe('degree');
		expect(errorName('polynomial')).toBe('MSE');
		expect(errorName('tree')).toBe('error rate');
	});
});

describe('modelAt', () => {
	it('builds the model of one level', () => {
		const data = samples(tree);
		const m = modelAt('tree', 0, data);
		expect(m.kind).toBe('classes');
		if (m.kind === 'classes') expect(m.size).toBe(1);
		const k = modelAt('knn', 500, data);
		if (k.kind === 'classes') expect(k.size).toBe(120);
		const p = samples({ ...tree, family: 'polynomial', nTrain: 15 });
		const fit = modelAt('polynomial', 3, p);
		if (fit.kind === 'curve') expect(fit.fit.degree).toBe(3);
	});
});

describe('runBiasVariance', () => {
	const run = runBiasVariance({ shape: 'wave', n: 20, added: 30, noise: 0.05, seed: 3 }, 30, 30);
	it('keeps the first points and adds more', () => {
		expect(run.before.points).toHaveLength(20);
		expect(run.after.points).toHaveLength(50);
		expect(run.after.points.slice(0, 20)).toEqual(run.before.points);
	});
	it('gives 1-NN no training errors and the line some', () => {
		expect(run.first.nnErrors).toBe(0);
		expect(run.second.nnErrors).toBe(0);
		expect(run.first.lineErrors).toBeGreaterThan(0);
	});
	it('changes the curvy boundary more than the line', () => {
		expect(run.nnChange).toBeGreaterThan(run.lineChange);
	});
	it('masks changed cells', () => {
		const m = changeMask(run.first.nnGrid, run.second.nnGrid);
		const marked = Array.from(m.cells).filter((c) => c === 0).length;
		expect(marked / m.cells.length).toBeCloseTo(run.nnChange, 12);
	});
});
