/**
 * The examples of the Ensemble Methods deck as data: the 1-D data set of the
 * bagging and AdaBoost examples, their samples round by round, the boosting
 * draws of slide 27, and the textbook's Table 5.5 (slide 45).
 */

/** The data set of slides 19 and 32: 10 instances, predictor x, target y. */
export const ENSEMBLE_DATA = `# Bagging and AdaBoost example (Ensemble Methods, slides 19 and 32)
x: 0.1 0.2 0.3 0.4 0.5 0.6 0.7 0.8 0.9 1
y: 1 1 1 -1 -1 -1 -1 1 1 1`;

/** The ten bootstrap samples D₁ … D₁₀ of slide 22 (round 1 also slide 21), as x values, sorted. */
export const BAGGING_SAMPLES: readonly (readonly number[])[] = [
	[0.1, 0.2, 0.2, 0.3, 0.4, 0.4, 0.5, 0.6, 0.9, 0.9],
	[0.1, 0.2, 0.3, 0.4, 0.5, 0.8, 0.9, 1, 1, 1],
	[0.1, 0.2, 0.3, 0.4, 0.4, 0.5, 0.7, 0.7, 0.8, 0.9],
	[0.1, 0.1, 0.2, 0.4, 0.4, 0.5, 0.5, 0.7, 0.8, 0.9],
	[0.1, 0.1, 0.2, 0.5, 0.6, 0.6, 0.6, 1, 1, 1],
	[0.2, 0.4, 0.5, 0.6, 0.7, 0.7, 0.7, 0.8, 0.9, 1],
	[0.1, 0.4, 0.4, 0.6, 0.7, 0.8, 0.9, 0.9, 0.9, 1],
	[0.1, 0.2, 0.5, 0.5, 0.5, 0.7, 0.7, 0.8, 0.9, 1],
	[0.1, 0.3, 0.4, 0.4, 0.6, 0.7, 0.7, 0.8, 1, 1],
	[0.1, 0.1, 0.1, 0.1, 0.3, 0.3, 0.8, 0.8, 0.9, 0.9]
];

/**
 * The stumps as slide 22 prints them: [split point, y if x <= k, y if x > k].
 * Round 10 prints "If x > 0.05 then y = -1", a typo: its sample is all y = 1
 * and slide 23 votes 1 for every x in round 10.
 */
export const BAGGING_SLIDE_STUMPS: readonly (readonly [number, 1 | -1, 1 | -1])[] = [
	[0.35, 1, -1],
	[0.65, 1, 1],
	[0.35, 1, -1],
	[0.3, 1, -1],
	[0.35, 1, -1],
	[0.75, -1, 1],
	[0.75, -1, 1],
	[0.75, -1, 1],
	[0.75, -1, 1],
	[0.05, 1, -1]
];

/** The samples of AdaBoost rounds 1–3 (slide 33), as x values. */
export const ADABOOST_SAMPLES: readonly (readonly number[])[] = [
	[0.1, 0.4, 0.5, 0.6, 0.6, 0.7, 0.7, 0.7, 0.8, 1],
	[0.1, 0.1, 0.2, 0.2, 0.2, 0.2, 0.3, 0.3, 0.3, 0.3],
	[0.2, 0.2, 0.4, 0.4, 0.4, 0.4, 0.5, 0.6, 0.6, 0.7]
];

/**
 * The weights slide 33 prints after rounds 1 and 2 (x = 0.1 … 1). The exact
 * values are 0.3109 / 0.0096 and 0.0285 / 0.2280 / 0.00088: the slide rounds
 * 0.0096 to 0.01, and its 0.029 and 0.009 do not match the deck's own α₃.
 */
export const ADABOOST_SLIDE_WEIGHTS: readonly (readonly number[])[] = [
	[0.311, 0.311, 0.311, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01],
	[0.029, 0.029, 0.029, 0.228, 0.228, 0.228, 0.228, 0.009, 0.009, 0.009]
];

/** The α values of slide 37. */
export const ADABOOST_SLIDE_ALPHAS: readonly number[] = [1.738, 2.7784, 4.1195];

/**
 * Instance numbers drawn in three boosting rounds (slide 27), and the draws
 * the slide highlights: instance #4 is hard to classify, and instances #1
 * and #5 were not chosen in round 1.
 */
export const HARD_INSTANCE_DRAWS: readonly (readonly number[])[] = [
	[7, 3, 2, 8, 7, 9, 4, 10, 6, 3],
	[5, 4, 9, 4, 2, 5, 1, 7, 4, 2],
	[4, 4, 8, 10, 4, 5, 4, 6, 3, 4]
];

/** Positions (0-based) of the highlighted draws of slide 27, per round. */
export const HARD_INSTANCE_MARKS: readonly (readonly number[])[] = [
	[],
	[0, 1, 3, 5, 6, 8],
	[0, 1, 4, 6, 9]
];

/** A row of Table 5.5 (slide 45): accuracy (%) of a decision tree and three ensembles. */
export interface AccuracyRow {
	name: string;
	attributes: number;
	classes: number;
	records: number;
	tree: number;
	bagging: number;
	boosting: number;
	forest: number;
}

export type AccuracyMethod = 'tree' | 'bagging' | 'boosting' | 'forest';
export const ACCURACY_METHODS: readonly AccuracyMethod[] = [
	'tree',
	'bagging',
	'boosting',
	'forest'
];

/** Table 5.5 of the textbook, "Comparing the accuracy of a decision tree classifier against three ensemble methods" (slide 45). */
export const TABLE_5_5: readonly AccuracyRow[] = (
	[
		['Anneal', 39, 6, 898, 92.09, 94.43, 95.43, 95.43],
		['Australia', 15, 2, 690, 85.51, 87.1, 85.22, 85.8],
		['Auto', 26, 7, 205, 81.95, 85.37, 85.37, 84.39],
		['Breast', 11, 2, 699, 95.14, 96.42, 97.28, 96.14],
		['Cleve', 14, 2, 303, 76.24, 81.52, 82.18, 82.18],
		['Credit', 16, 2, 690, 85.8, 86.23, 86.09, 85.8],
		['Diabetes', 9, 2, 768, 72.4, 76.3, 73.18, 75.13],
		['German', 21, 2, 1000, 70.9, 73.4, 73.0, 74.5],
		['Glass', 10, 7, 214, 67.29, 76.17, 77.57, 78.04],
		['Heart', 14, 2, 270, 80.0, 81.48, 80.74, 83.33],
		['Hepatitis', 20, 2, 155, 81.94, 81.29, 83.87, 83.23],
		['Horse', 23, 2, 368, 85.33, 85.87, 81.25, 85.33],
		['Ionosphere', 35, 2, 351, 89.17, 92.02, 93.73, 93.45],
		['Iris', 5, 3, 150, 94.67, 94.67, 94.0, 93.33],
		['Labor', 17, 2, 57, 78.95, 84.21, 89.47, 84.21],
		['Led7', 8, 10, 3200, 73.34, 73.66, 73.34, 73.06],
		['Lymphography', 19, 4, 148, 77.03, 79.05, 85.14, 82.43],
		['Pima', 9, 2, 768, 74.35, 76.69, 73.44, 77.6],
		['Sonar', 61, 2, 208, 78.85, 78.85, 84.62, 85.58],
		['Tic-tac-toe', 10, 2, 958, 83.72, 93.84, 98.54, 95.82],
		['Vehicle', 19, 4, 846, 71.04, 74.11, 78.25, 74.94],
		['Waveform', 22, 3, 5000, 76.44, 83.3, 83.9, 84.04],
		['Wine', 14, 3, 178, 94.38, 96.07, 97.75, 97.75],
		['Zoo', 17, 7, 101, 93.07, 93.07, 95.05, 97.03]
	] as const
).map(([name, attributes, classes, records, tree, bagging, boosting, forest]) => ({
	name,
	attributes,
	classes,
	records,
	tree,
	bagging,
	boosting,
	forest
}));

/** How the methods of Table 5.5 compare (not on the slides; computed from the table). */
export interface AccuracySummary {
	/** Column means (%). */
	means: Record<AccuracyMethod, number>;
	/** Rows where the method has the highest accuracy (ties count for each). */
	best: Record<AccuracyMethod, number>;
	/** Rows where an ensemble is above / below the single tree. */
	above: Record<Exclude<AccuracyMethod, 'tree'>, number>;
	below: Record<Exclude<AccuracyMethod, 'tree'>, number>;
}

export function summarizeAccuracy(rows: readonly AccuracyRow[] = TABLE_5_5): AccuracySummary {
	const zero = () => ({ tree: 0, bagging: 0, boosting: 0, forest: 0 });
	const means = zero();
	const best = zero();
	const above = { bagging: 0, boosting: 0, forest: 0 };
	const below = { bagging: 0, boosting: 0, forest: 0 };
	for (const r of rows) {
		const top = Math.max(...ACCURACY_METHODS.map((m) => r[m]));
		for (const m of ACCURACY_METHODS) {
			means[m] += r[m] / rows.length;
			if (r[m] === top) best[m]++;
		}
		for (const m of ['bagging', 'boosting', 'forest'] as const) {
			if (r[m] > r.tree) above[m]++;
			if (r[m] < r.tree) below[m]++;
		}
	}
	return { means, best, above, below };
}
