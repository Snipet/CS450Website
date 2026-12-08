/**
 * Evaluating a classifier on a test set (Decision Trees, slides 62–64).
 *
 * - Error rate = (1/n) Σ I(y_i ≠ ŷ_i), with I(y_i ≠ ŷ_i) = 1 if y_i ≠ ŷ_i
 *   and 0 otherwise (slide 62).
 * - Confusion matrix: counts of test records by actual class (rows) and
 *   predicted class (columns) (slide 63). For two classes the cells are
 *   f11, f10, f01, f00: f_{actual, predicted} with Class = 1 first.
 * - Accuracy = (f11 + f00) / (f11 + f10 + f01 + f00); error rate =
 *   (f10 + f01) / (f11 + f10 + f01 + f00) (slide 64). With more classes:
 *   accuracy = the diagonal over the total, error rate = the rest.
 *
 * The decks define accuracy and error rate (and MSE for regression); no other
 * rates.
 */

/** I(y ≠ ŷ): 1 for a wrong prediction, 0 for a right one. */
export const indicator = (actual: string, predicted: string | null): 0 | 1 =>
	actual === predicted ? 0 : 1;

/** (1/n) Σ I(y_i ≠ ŷ_i); 0 for no records. A null prediction (no class) counts as wrong. */
export function errorRate(
	actual: readonly string[],
	predicted: readonly (string | null)[]
): number {
	const n = Math.min(actual.length, predicted.length);
	if (!n) return 0;
	let wrong = 0;
	for (let i = 0; i < n; i++) wrong += indicator(actual[i], predicted[i]);
	return wrong / n;
}

/** 1 − error rate. */
export function accuracy(actual: readonly string[], predicted: readonly (string | null)[]): number {
	const n = Math.min(actual.length, predicted.length);
	return n ? 1 - errorRate(actual, predicted) : 0;
}

/**
 * The confusion matrix: matrix[a][p] counts records of actual class a
 * predicted as p, in `classes` order. Records whose classes are not listed
 * (or with no prediction) are left out.
 */
export function confusionMatrix(
	actual: readonly string[],
	predicted: readonly (string | null)[],
	classes: readonly string[]
): number[][] {
	const m = classes.map(() => classes.map(() => 0));
	const n = Math.min(actual.length, predicted.length);
	for (let i = 0; i < n; i++) {
		const a = classes.indexOf(actual[i]);
		const p = predicted[i] === null ? -1 : classes.indexOf(predicted[i]!);
		if (a >= 0 && p >= 0) m[a][p]++;
	}
	return m;
}

export interface MatrixSummary {
	total: number;
	/** Σ of the diagonal: number of correct predictions. */
	correct: number;
	wrong: number;
	accuracy: number;
	errorRate: number;
	/** Records per actual class (row sums) and per predicted class (column sums). */
	rowTotals: number[];
	columnTotals: number[];
}

/** Totals, accuracy, and error rate of a confusion matrix (0 when it is empty). */
export function summarizeMatrix(m: readonly (readonly number[])[]): MatrixSummary {
	let total = 0;
	let correct = 0;
	const rowTotals = m.map((row) => row.reduce((a, v) => a + v, 0));
	const columnTotals = m.map((_, j) => m.reduce((a, row) => a + (row[j] ?? 0), 0));
	m.forEach((row, i) => {
		total += rowTotals[i];
		correct += row[i] ?? 0;
	});
	const wrong = total - correct;
	return {
		total,
		correct,
		wrong,
		accuracy: total ? correct / total : 0,
		errorRate: total ? wrong / total : 0,
		rowTotals,
		columnTotals
	};
}

export interface BinaryCounts {
	f11: number;
	f10: number;
	f01: number;
	f00: number;
}

/** f11, f10, f01, f00 of a 2 × 2 matrix whose first class is Class = 1. */
export function binaryCounts(m: readonly (readonly number[])[]): BinaryCounts {
	return { f11: m[0]?.[0] ?? 0, f10: m[0]?.[1] ?? 0, f01: m[1]?.[0] ?? 0, f00: m[1]?.[1] ?? 0 };
}

/** The 2 × 2 matrix of f11, f10, f01, f00. */
export function matrixFromCounts(c: BinaryCounts): number[][] {
	return [
		[c.f11, c.f10],
		[c.f01, c.f00]
	];
}

/**
 * Tallying records one at a time: after step i (0-based), the matrix of the
 * first i + 1 records. Returns one matrix per record.
 */
export function tallySteps(
	actual: readonly string[],
	predicted: readonly (string | null)[],
	classes: readonly string[]
): number[][][] {
	const out: number[][][] = [];
	const m = classes.map(() => classes.map(() => 0));
	const n = Math.min(actual.length, predicted.length);
	for (let i = 0; i < n; i++) {
		const a = classes.indexOf(actual[i]);
		const p = predicted[i] === null ? -1 : classes.indexOf(predicted[i]!);
		if (a >= 0 && p >= 0) m[a][p]++;
		out.push(m.map((row) => row.slice()));
	}
	return out;
}
