/**
 * The overfitting tool's computations: training, validation, and test sets
 * drawn from one distribution; a model family fitted at every complexity
 * level (tree depth, k of k-NN, polynomial degree); the model at one level;
 * and the bias-variance comparison of a straight line and 1-NN before and
 * after more data is added (Decision Trees, slides 66–73).
 */
import {
	clampK,
	generateClasses,
	generateCurve,
	knnPredictor,
	knnSweep,
	learnNumericTree,
	leastSquaresLine,
	makePointSet,
	numericTreeSize,
	polynomialSweep,
	predictNumericTree,
	regionChange,
	regionGrid,
	sgn,
	treeSweep,
	fitPolynomial,
	errorRate,
	type BoundaryShape,
	type Bounds,
	type ComplexitySweep,
	type CurveData,
	type LinearModel,
	type ModelFamily,
	type PointSet,
	type PolynomialFit,
	type RegionGrid
} from '$lib/theory/learning';

export interface ComplexitySettings {
	family: ModelFamily;
	shape: BoundaryShape;
	nTrain: number;
	/** Size of the validation set and of the test set. */
	nHeld: number;
	/** Label flips (classification) or the standard deviation of ε (regression). */
	noise: number;
	seed: number;
}

/** Seeds of the three samples: the same distribution, different points. */
export const sampleSeeds = (seed: number) => ({
	train: seed,
	validation: seed + 1000,
	test: seed + 2000
});

export interface ClassSamples {
	kind: 'classes';
	train: PointSet;
	validation: PointSet;
	test: PointSet;
}

export interface CurveSamples {
	kind: 'curve';
	train: CurveData;
	validation: CurveData;
	test: CurveData;
}

export function samples(s: ComplexitySettings): ClassSamples | CurveSamples {
	const seeds = sampleSeeds(s.seed);
	if (s.family === 'polynomial') {
		const make = (n: number, seed: number) => generateCurve({ n, noise: s.noise, seed });
		return {
			kind: 'curve',
			train: make(s.nTrain, seeds.train),
			validation: make(s.nHeld, seeds.validation),
			test: make(s.nHeld, seeds.test)
		};
	}
	const make = (n: number, seed: number) =>
		generateClasses({ n, shape: s.shape, noise: s.noise, seed });
	return {
		kind: 'classes',
		train: make(s.nTrain, seeds.train),
		validation: make(s.nHeld, seeds.validation),
		test: make(s.nHeld, seeds.test)
	};
}

export const TREE_DEPTHS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15];
export const KNN_KS = [151, 101, 75, 51, 35, 25, 15, 11, 7, 5, 3, 1];
export const DEGREES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12];

/** Complexity levels of a family, simplest first. */
export function levelsFor(family: ModelFamily, nTrain: number): number[] {
	if (family === 'tree') return TREE_DEPTHS;
	if (family === 'knn') return KNN_KS.filter((k) => k <= nTrain);
	return DEGREES.filter((d) => d <= nTrain - 1);
}

export function sweep(s: ComplexitySettings, data: ClassSamples | CurveSamples): ComplexitySweep {
	const levels = levelsFor(s.family, s.nTrain);
	if (data.kind === 'curve') return polynomialSweep(data.train, data.validation, data.test, levels);
	if (s.family === 'knn') return knnSweep(data.train, data.validation, data.test, levels);
	return treeSweep(data.train, data.validation, data.test, levels);
}

export type LevelModel =
	| { kind: 'classes'; predict: (x: number, y: number) => string | null; size: number }
	| { kind: 'curve'; fit: PolynomialFit };

/** The model of one level, trained on the training set. */
export function modelAt(
	family: ModelFamily,
	value: number,
	data: ClassSamples | CurveSamples
): LevelModel {
	if (data.kind === 'curve')
		return { kind: 'curve', fit: fitPolynomial(data.train.xs, data.train.ys, value) };
	if (family === 'knn') {
		const k = clampK(value, data.train.points.length);
		return { kind: 'classes', predict: knnPredictor(data.train, k), size: k };
	}
	const tree = learnNumericTree(data.train.points, data.train.classes, {
		maxDepth: value,
		minSamplesLeaf: 1
	});
	return {
		kind: 'classes',
		predict: (x, y) => predictNumericTree(tree, x, y),
		size: numericTreeSize(tree).nodes
	};
}

/** Name of the complexity hyperparameter. */
export function levelName(family: ModelFamily): string {
	return family === 'tree' ? 'max_depth' : family === 'knn' ? 'k' : 'degree';
}

/** The name in the inline markup (rich-text.ts): the identifier `max_depth` as code. */
export function levelMark(family: ModelFamily): string {
	return family === 'tree' ? '`max_depth`' : levelName(family);
}

/** The error measure: error rate for classifiers, MSE for regression (slide 65). */
export function errorName(family: ModelFamily): string {
	return family === 'polynomial' ? 'MSE' : 'error rate';
}

/** "Underfitting" left of the chosen level, "Overfitting" right of it (slide 67). */
export function regimeAt(
	sweepResult: ComplexitySweep,
	index: number
): 'underfitting' | 'chosen' | 'overfitting' {
	if (index < sweepResult.best) return 'underfitting';
	if (index > sweepResult.best) return 'overfitting';
	return 'chosen';
}

// ---------------------------------------------------------------------------
// Bias and variance (slides 68–71)
// ---------------------------------------------------------------------------

export interface BiasVarianceSettings {
	shape: BoundaryShape;
	/** Points of the first sample (slides 69–70). */
	n: number;
	/** Points added (slide 71). */
	added: number;
	noise: number;
	seed: number;
}

export const UNIT: Bounds = { x0: 0, x1: 1, y0: 0, y1: 1 };

export interface ModelSnapshot {
	line: LinearModel | null;
	lineErrors: number;
	lineGrid: RegionGrid;
	nnErrors: number;
	nnGrid: RegionGrid;
}

export interface BiasVarianceRun {
	/** The true boundary the points follow. */
	shape: BoundaryShape;
	before: PointSet;
	after: PointSet;
	first: ModelSnapshot;
	second: ModelSnapshot;
	/** Share of the unit square whose class changed when the models were retrained. */
	lineChange: number;
	nnChange: number;
}

function snapshot(set: PointSet, cols: number, rows: number): ModelSnapshot {
	const positive = set.classes[0];
	const negative = set.classes[1] ?? set.classes[0];
	const line = leastSquaresLine(set, positive);
	const linePredict = (x: number, y: number) =>
		line ? (sgn(line.w[0] * x + line.w[1] * y + line.b) === 1 ? positive : negative) : positive;
	const nnPredict = knnPredictor(set, 1);
	const labels = set.points.map((p) => p.label);
	return {
		line,
		lineErrors: Math.round(
			errorRate(
				labels,
				set.points.map((p) => linePredict(p.x, p.y))
			) * set.points.length
		),
		lineGrid: regionGrid(linePredict, set.classes, UNIT, cols, rows),
		nnErrors: Math.round(
			errorRate(
				labels,
				set.points.map((p) => nnPredict(p.x, p.y))
			) * set.points.length
		),
		nnGrid: regionGrid(nnPredict, set.classes, UNIT, cols, rows)
	};
}

/**
 * A straight line (least squares) and a curvy boundary (1-NN) fitted to a
 * sample, then refitted after more points from the same distribution are
 * added.
 */
export function runBiasVariance(s: BiasVarianceSettings, cols = 60, rows = 60): BiasVarianceRun {
	const before = generateClasses({ n: s.n, shape: s.shape, noise: s.noise, seed: s.seed });
	const extra = generateClasses({ n: s.added, shape: s.shape, noise: s.noise, seed: s.seed + 500 });
	const after = makePointSet([...before.points, ...extra.points], before.classes);
	const first = snapshot(before, cols, rows);
	const second = snapshot(after, cols, rows);
	return {
		shape: s.shape,
		before,
		after,
		first,
		second,
		lineChange: regionChange(first.lineGrid, second.lineGrid),
		nnChange: regionChange(first.nnGrid, second.nnGrid)
	};
}

/** Cells that differ between two grids: class 0 where changed, −1 elsewhere. */
export function changeMask(a: RegionGrid, b: RegionGrid): RegionGrid {
	const cells = new Int8Array(a.cells.length);
	for (let i = 0; i < cells.length; i++) cells[i] = a.cells[i] !== b.cells[i] ? 0 : -1;
	return { ...a, cells };
}
