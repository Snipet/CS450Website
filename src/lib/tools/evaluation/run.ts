/**
 * The evaluation tool's computations: the data pool, the two models whose
 * hyperparameters are chosen (a decision tree with max_depth and
 * min_samples_leaf, or k-NN with k), the experimentation cycle, k-fold
 * cross-validation, grid search, and the confusion matrix of test records.
 */
import {
	SEISMIC,
	SLIDE_92,
	bestCell,
	combinations,
	crossValidate,
	generateClasses,
	kFolds,
	knnPredictor,
	learnNumericTree,
	makePointSet,
	predictNumericTree,
	splitThreeWays,
	summarizeMatrix,
	tallySteps,
	type BoundaryShape,
	type CrossValidation,
	type GridCell,
	type MatrixSummary,
	type PointSet,
	type RecordSet,
	type ThreeWaySplit
} from '$lib/theory/learning';

export type DataSource = BoundaryShape | 'seismic';
export const DATA_SOURCES: readonly DataSource[] = ['wave', 'circle', 'line', 'seismic'];

export type ModelKind = 'tree' | 'knn';
export const MODEL_KINDS: readonly ModelKind[] = ['tree', 'knn'];

export interface ModelParams {
	/** Tree: max_depth. */
	depth: number;
	/** Tree: min_samples_leaf. */
	leaf: number;
	/** k-NN: k. */
	neighbors: number;
}

/** The examples the tool splits: generated points (n, label noise, seed) or the slide 6 data. */
export function dataPool(source: DataSource, n: number, noise: number, seed: number): PointSet {
	if (source === 'seismic') return SEISMIC;
	return generateClasses({ n, shape: source, noise, seed });
}

/** The points at the given indices, as a point set with the pool's classes. */
export function subset(pool: PointSet, indices: readonly number[]): PointSet {
	return makePointSet(
		indices.map((i) => pool.points[i]),
		pool.classes
	);
}

/** A trained model's predictor. */
export function train(
	model: ModelKind,
	params: ModelParams,
	set: PointSet
): (x: number, y: number) => string | null {
	if (model === 'knn') return knnPredictor(set, params.neighbors);
	const tree = learnNumericTree(set.points, set.classes, {
		maxDepth: params.depth,
		minSamplesLeaf: params.leaf
	});
	return (x, y) => predictNumericTree(tree, x, y);
}

/** Number right on a set. */
export function score(
	predict: (x: number, y: number) => string | null,
	set: PointSet
): { correct: number; total: number; accuracy: number } {
	let correct = 0;
	for (const p of set.points) if (predict(p.x, p.y) === p.label) correct++;
	const total = set.points.length;
	return { correct, total, accuracy: total ? correct / total : 0 };
}

/** The hyperparameter the cycle and the one-row grid vary: max_depth or k. */
export const hyperName = (model: ModelKind): string => (model === 'tree' ? 'max_depth' : 'k');

/** A hyperparameter's name in the inline markup (rich-text.ts): an identifier as code, k as it is. */
export const hyperMark = (name: string): string => (name === 'k' ? name : `\`${name}\``);

const withValue = (model: ModelKind, params: ModelParams, v: number): ModelParams =>
	model === 'tree' ? { ...params, depth: v } : { ...params, neighbors: v };

export interface Candidate {
	value: number;
	trainAccuracy: number;
	validation: { correct: number; total: number; accuracy: number };
}

export interface CycleRun {
	split: ThreeWaySplit;
	sets: { train: PointSet; validation: PointSet; test: PointSet };
	candidates: Candidate[];
	/** Index of the best validation accuracy (the first on ties). */
	best: number;
	test: { correct: number; total: number; accuracy: number };
}

/**
 * The experimentation cycle (Machine Learning, slide 24): learn parameters on
 * the training set for each candidate hyperparameter, keep the one with the
 * best validation accuracy, then evaluate it once on the test set.
 */
export function runCycle(
	pool: PointSet,
	percent: { train: number; validation: number; test: number },
	seed: number,
	model: ModelKind,
	params: ModelParams,
	values: readonly number[]
): CycleRun {
	const split = splitThreeWays(pool.points.length, percent, { seed });
	const sets = {
		train: subset(pool, split.train),
		validation: subset(pool, split.validation),
		test: subset(pool, split.test)
	};
	const candidates = values.map((value) => {
		const predict = train(model, withValue(model, params, value), sets.train);
		return {
			value,
			trainAccuracy: score(predict, sets.train).accuracy,
			validation: score(predict, sets.validation)
		};
	});
	const best = bestCell(
		candidates.map((c) => ({ values: [c.value], score: c.validation.accuracy }))
	);
	const chosen = candidates[best];
	const test = chosen
		? score(train(model, withValue(model, params, chosen.value), sets.train), sets.test)
		: { correct: 0, total: 0, accuracy: 0 };
	return { split, sets, candidates, best, test };
}

/**
 * The holdout choice for several split seeds: which hyperparameter wins and
 * its validation accuracy (slide 90: the score depends on which examples
 * were held out).
 */
export function holdoutBySeed(
	pool: PointSet,
	percent: { train: number; validation: number; test: number },
	seeds: readonly number[],
	model: ModelKind,
	params: ModelParams,
	values: readonly number[]
): { seed: number; value: number; accuracy: number }[] {
	return seeds.map((seed) => {
		const r = runCycle(pool, percent, seed, model, params, values);
		const c = r.candidates[r.best];
		return { seed, value: c?.value ?? 0, accuracy: c?.validation.accuracy ?? 0 };
	});
}

/** The training set and test set for cross-validation and grid search: training + validation shares, and the test share. */
export function trainTestSplit(
	pool: PointSet,
	percent: { train: number; validation: number; test: number },
	seed: number
): { train: PointSet; test: PointSet } {
	const split = splitThreeWays(pool.points.length, percent, { seed });
	return {
		train: subset(pool, [...split.train, ...split.validation]),
		test: subset(pool, split.test)
	};
}

/** k-fold cross-validation of one model on a training set (slide 91). */
export function runCv(
	set: PointSet,
	k: number,
	shuffle: boolean,
	seed: number,
	model: ModelKind,
	params: ModelParams
): CrossValidation {
	const folds = kFolds(set.points.length, k, { shuffle, seed });
	return crossValidate(folds, (trainIdx, testIdx) => {
		const predict = train(model, params, subset(set, trainIdx));
		const s = score(predict, subset(set, testIdx));
		return { correct: s.correct, total: s.total };
	});
}

export interface GridRun {
	/** Axis names and values: rows first, then columns (one axis for k-NN). */
	axes: { name: string; values: number[] }[];
	/** Every combination in the order tried, with its score. */
	cells: GridCell[];
	best: number;
	/** The best combination retrained on the whole training set and scored once on the test set; null for the slide's numbers. */
	test: { correct: number; total: number; accuracy: number } | null;
}

/** Grid search with k-fold CV accuracy (Decision Trees, slide 92). */
export function runGrid(
	sets: { train: PointSet; test: PointSet },
	k: number,
	shuffle: boolean,
	seed: number,
	model: ModelKind,
	params: ModelParams,
	candidates: { depths: readonly number[]; leaves: readonly number[]; ks: readonly number[] }
): GridRun {
	const axes =
		model === 'tree'
			? [
					{ name: 'max_depth', values: [...candidates.depths] },
					{ name: 'min_samples_leaf', values: [...candidates.leaves] }
				]
			: [{ name: 'k', values: [...candidates.ks] }];
	const paramsOf = (values: number[]): ModelParams =>
		model === 'tree'
			? { ...params, depth: values[0], leaf: values[1] }
			: { ...params, neighbors: values[0] };
	const cells = combinations(axes).map((values) => ({
		values,
		score: runCv(sets.train, k, shuffle, seed, model, paramsOf(values)).meanAccuracy
	}));
	const best = bestCell(cells);
	const test = cells.length
		? score(train(model, paramsOf(cells[best].values), sets.train), sets.test)
		: null;
	return { axes, cells, best, test };
}

/** The slide 92 grid (example numbers) as a grid run. */
export function slideGrid(): GridRun {
	const axes = [
		{ name: SLIDE_92.rows.name, values: [...SLIDE_92.rows.values] },
		{ name: SLIDE_92.columns.name, values: [...SLIDE_92.columns.values] }
	];
	const cells = combinations(axes).map((values) => ({
		values,
		score:
			SLIDE_92.scores[SLIDE_92.rows.values.indexOf(values[0] as 2)][
				SLIDE_92.columns.values.indexOf(values[1] as 1)
			]
	}));
	return { axes, cells, best: bestCell(cells), test: null };
}

export interface MatrixRun {
	classes: string[];
	/** Matrix after each record (index i: records 0 … i tallied). */
	steps: number[][][];
	matrix: number[][];
	summary: MatrixSummary;
}

/** The confusion matrix of test records, tallied one record at a time. */
export function runMatrix(data: RecordSet): MatrixRun {
	const actual = data.records.map((r) => r.actual);
	const predicted = data.records.map((r) => r.predicted);
	const steps = tallySteps(actual, predicted, data.classes);
	const matrix = steps[steps.length - 1] ?? data.classes.map(() => data.classes.map(() => 0));
	return { classes: data.classes, steps, matrix, summary: summarizeMatrix(matrix) };
}

/** The matrix shown at step s: s = 0 is all zeros, s = i the first i records. */
export function matrixAt(run: MatrixRun, s: number): number[][] {
	if (s <= 0) return run.classes.map(() => run.classes.map(() => 0));
	return run.steps[Math.min(s, run.steps.length) - 1];
}
