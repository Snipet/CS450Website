/**
 * Model complexity against error (Decision Trees, slides 66–73): one model
 * family fitted on a training set at a range of complexities, with its error
 * on the training set and on held-out validation and test sets.
 *
 * - Trees: complexity = max_depth (more levels, more nodes; slide 73 plots
 *   error against the number of nodes).
 * - k-NN: complexity grows as k shrinks (1-NN fits every training point).
 * - Polynomials (regression): complexity = degree; errors are MSE (slide 65).
 *
 * The validation set picks the complexity: the level with the lowest
 * validation error; ties go to the simpler model (Occam's Razor, slide 88).
 */
import { errorRate } from './evaluation';
import { clampK, predictRanked, rankAll, type RegionGrid } from './knn';
import { learnNumericTree, numericTreeSize, predictNumericTree } from './numeric-tree';
import type { PointSet } from './points';
import { evalPolynomial, fitPolynomial, meanSquaredError } from './polynomial';
import type { CurveData } from './datasets';

export type ModelFamily = 'tree' | 'knn' | 'polynomial';
export const MODEL_FAMILIES: readonly ModelFamily[] = ['tree', 'knn', 'polynomial'];

export interface ComplexityLevel {
	/** The hyperparameter: max_depth, k, or degree. */
	value: number;
	trainError: number;
	validationError: number;
	testError: number;
	/** Tree nodes, k, or number of coefficients. */
	size: number;
}

export interface ComplexitySweep {
	family: ModelFamily;
	/** Simplest first. */
	levels: ComplexityLevel[];
	/** The level with the lowest validation error (the simplest on ties). */
	best: number;
}

/** Index of the lowest validation error; the first (simplest) on ties. */
export function bestLevel(levels: readonly ComplexityLevel[]): number {
	let best = 0;
	levels.forEach((l, i) => {
		if (l.validationError < levels[best].validationError - 1e-12) best = i;
	});
	return best;
}

const labels = (s: PointSet) => s.points.map((p) => p.label);

/** Trees of max_depth 0, 1, 2, … (min_samples_leaf 1). */
export function treeSweep(
	train: PointSet,
	validation: PointSet,
	test: PointSet,
	depths: readonly number[]
): ComplexitySweep {
	const levels = depths.map((d) => {
		const tree = learnNumericTree(train.points, train.classes, { maxDepth: d, minSamplesLeaf: 1 });
		const err = (s: PointSet) =>
			errorRate(
				labels(s),
				s.points.map((p) => predictNumericTree(tree, p.x, p.y))
			);
		return {
			value: d,
			trainError: err(train),
			validationError: err(validation),
			testError: err(test),
			size: numericTreeSize(tree).nodes
		};
	});
	return { family: 'tree', levels, best: bestLevel(levels) };
}

/**
 * k-NN for each k in `ks` (give them from large to small, simplest first).
 * A training point counts as its own nearest neighbor, so 1-NN has training
 * error 0 unless two points share a location with different labels.
 */
export function knnSweep(
	train: PointSet,
	validation: PointSet,
	test: PointSet,
	ks: readonly number[]
): ComplexitySweep {
	const rankTrain = rankAll(train.points, train.points);
	const rankVal = rankAll(train.points, validation.points);
	const rankTest = rankAll(train.points, test.points);
	const levels = ks.map((k) => {
		const kk = clampK(k, train.points.length);
		const err = (s: PointSet, ranks: Int32Array[]) =>
			errorRate(labels(s), predictRanked(train.points, train.classes, ranks, kk));
		return {
			value: kk,
			trainError: err(train, rankTrain),
			validationError: err(validation, rankVal),
			testError: err(test, rankTest),
			size: kk
		};
	});
	return { family: 'knn', levels, best: bestLevel(levels) };
}

/** Polynomials of each degree; errors are mean squared errors. */
export function polynomialSweep(
	train: CurveData,
	validation: CurveData,
	test: CurveData,
	degrees: readonly number[]
): ComplexitySweep {
	const levels = degrees.map((d) => {
		const fit = fitPolynomial(train.xs, train.ys, d);
		const mse = (s: CurveData) =>
			meanSquaredError(
				s.ys,
				s.xs.map((x) => evalPolynomial(fit, x))
			);
		return {
			value: fit.degree,
			trainError: mse(train),
			validationError: mse(validation),
			testError: mse(test),
			size: fit.degree + 1
		};
	});
	return { family: 'polynomial', levels, best: bestLevel(levels) };
}

/**
 * The share of grid cells whose predicted class differs between two region
 * grids of the same size: how much a model changed when it was retrained
 * (variance, Decision Trees slides 68 and 71).
 */
export function regionChange(a: RegionGrid, b: RegionGrid): number {
	const n = Math.min(a.cells.length, b.cells.length);
	if (!n) return 0;
	let changed = 0;
	for (let i = 0; i < n; i++) if (a.cells[i] !== b.cells[i]) changed++;
	return changed / n;
}
