/**
 * Training, validation, and test sets; k-fold cross-validation; grid search
 * (Machine Learning, slide 24; Decision Trees, slides 61, 85, 90–92).
 *
 * Choices (the slides are silent):
 * - Splits shuffle the examples with a seeded shuffle first (`shuffle: false`
 *   keeps the listed order), then cut them into consecutive parts.
 * - k folds of n examples: the first n mod k folds get one example more.
 * - A cross-validation score is the average of the k fold accuracies
 *   (slide 91: "Average the k scores").
 * - Grid search keeps the highest score; ties go to the combination tried
 *   first (the first hyperparameter varies slowest, values in the order given).
 */
import { range, seededRandom, shuffled } from './random';

export interface FoldOptions {
	/** Shuffle before cutting (default true). */
	shuffle?: boolean;
	seed?: number;
}

export interface Folds {
	k: number;
	/** Example indices of each fold. */
	folds: number[][];
	/** The fold of each example. */
	foldOf: number[];
}

export const MIN_FOLDS = 2;
export const MAX_FOLDS = 20;

/** The examples cut into k folds (k clamped to 2 … n). */
export function kFolds(n: number, k: number, options: FoldOptions = {}): Folds {
	const count = Math.max(0, Math.floor(n));
	const kk = Math.max(Math.min(MIN_FOLDS, count), Math.min(Math.floor(k), count));
	const order =
		options.shuffle === false
			? range(count)
			: shuffled(range(count), seededRandom(options.seed ?? 1));
	const folds: number[][] = [];
	const foldOf = new Array<number>(count).fill(0);
	const base = kk ? Math.floor(count / kk) : 0;
	const extra = kk ? count % kk : 0;
	let at = 0;
	for (let f = 0; f < kk; f++) {
		const size = base + (f < extra ? 1 : 0);
		const fold = order.slice(at, at + size);
		fold.forEach((i) => (foldOf[i] = f));
		folds.push(fold);
		at += size;
	}
	return { k: kk, folds, foldOf };
}

export interface FoldScore {
	correct: number;
	total: number;
}

export interface CrossValidationRound {
	/** 0-based round; round r holds out fold r. */
	round: number;
	heldOut: number[];
	train: number[];
	correct: number;
	total: number;
	/** correct / total on the held-out fold. */
	accuracy: number;
}

export interface CrossValidation {
	folds: Folds;
	rounds: CrossValidationRound[];
	/** Average of the fold accuracies. */
	meanAccuracy: number;
	meanError: number;
}

/**
 * k-fold cross-validation: each round trains on the other k − 1 folds and
 * scores on the held-out fold (`score(train, test)` returns the number right).
 */
export function crossValidate(
	folds: Folds,
	score: (train: number[], test: number[]) => FoldScore
): CrossValidation {
	const rounds = folds.folds.map((heldOut, round) => {
		const train = folds.folds.flatMap((f, j) => (j === round ? [] : f));
		const { correct, total } = score(train, heldOut);
		return { round, heldOut, train, correct, total, accuracy: total ? correct / total : 0 };
	});
	const meanAccuracy = rounds.length
		? rounds.reduce((a, r) => a + r.accuracy, 0) / rounds.length
		: 0;
	return { folds, rounds, meanAccuracy, meanError: rounds.length ? 1 - meanAccuracy : 0 };
}

/** The average of the k round scores (slide 91: "Average the k scores"); 0 for no scores. */
export function averageScore(scores: readonly number[]): number {
	return scores.length ? scores.reduce((a, s) => a + s, 0) / scores.length : 0;
}

export interface FoldRange {
	/** Number (1-based) of the fold's first and last example. */
	first: number;
	last: number;
	size: number;
}

/**
 * The examples of each fold when n examples, numbered 1 to n, are cut into
 * k folds in the listed order (`kFolds` without shuffling): fold j holds
 * examples first … last, and the first n mod k folds hold one more.
 */
export function foldRanges(n: number, k: number): FoldRange[] {
	return kFolds(n, k, { shuffle: false }).folds.map((f) => ({
		first: f[0] + 1,
		last: f[f.length - 1] + 1,
		size: f.length
	}));
}

export interface ThreeWaySplit {
	train: number[];
	validation: number[];
	test: number[];
}

/**
 * Training, validation, and test indices from percentages (they are scaled
 * to sum to 100; each nonzero share gets at least one example when n allows).
 */
export function splitThreeWays(
	n: number,
	percent: { train: number; validation: number; test: number },
	options: FoldOptions = {}
): ThreeWaySplit {
	const count = Math.max(0, Math.floor(n));
	const order =
		options.shuffle === false
			? range(count)
			: shuffled(range(count), seededRandom(options.seed ?? 1));
	const shares = [percent.train, percent.validation, percent.test].map((p) =>
		Number.isFinite(p) && p > 0 ? p : 0
	);
	const sum = shares.reduce((a, s) => a + s, 0) || 1;
	const sizes = shares.map((s) => Math.round((s / sum) * count));
	// Every nonzero share gets one example if possible; fix rounding on the training set.
	for (let i = 1; i < 3; i++) if (shares[i] > 0 && sizes[i] === 0 && count >= 3) sizes[i] = 1;
	sizes[0] = Math.max(0, count - sizes[1] - sizes[2]);
	if (sizes[0] + sizes[1] + sizes[2] > count) sizes[2] = Math.max(0, count - sizes[0] - sizes[1]);
	return {
		train: order.slice(0, sizes[0]),
		validation: order.slice(sizes[0], sizes[0] + sizes[1]),
		test: order.slice(sizes[0] + sizes[1], sizes[0] + sizes[1] + sizes[2])
	};
}

export interface GridAxis {
	name: string;
	values: number[];
}

export interface GridCell {
	/** One value per axis. */
	values: number[];
	score: number;
}

export interface GridSearch {
	axes: GridAxis[];
	/** Every combination, the first axis varying slowest. */
	cells: GridCell[];
	/** Index of the best cell (highest score; the first on ties). */
	best: number;
}

/** Every combination of the axes' values, the first axis varying slowest. */
export function combinations(axes: readonly GridAxis[]): number[][] {
	let out: number[][] = [[]];
	for (const axis of axes) out = out.flatMap((c) => axis.values.map((v) => [...c, v]));
	return axes.length ? out : [];
}

/** Scores every combination and keeps the best (slide 92). */
export function gridSearch(
	axes: readonly GridAxis[],
	score: (values: number[]) => number
): GridSearch {
	const cells = combinations(axes).map((values) => ({ values, score: score(values) }));
	let best = 0;
	cells.forEach((c, i) => {
		if (c.score > cells[best].score + 1e-12) best = i;
	});
	return { axes: axes.map((a) => ({ name: a.name, values: [...a.values] })), cells, best };
}

/** The best of already-scored cells (highest score; the first on ties). */
export function bestCell(cells: readonly GridCell[]): number {
	let best = 0;
	cells.forEach((c, i) => {
		if (c.score > cells[best].score + 1e-12) best = i;
	});
	return best;
}
