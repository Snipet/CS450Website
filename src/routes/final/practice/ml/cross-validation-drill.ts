/**
 * k-fold cross-validation practice (Decision Trees, slides 90–92; Machine
 * Learning, slide 24): n training examples, numbered 1 to n, cut into k folds.
 * The answers are
 *
 * 1. the examples held out in round i (round r holds out fold r, slide 91)
 *    and how many examples that round's model trains on (the other k − 1
 *    folds);
 * 2. how many models the cross-validation trains (one per round), and how
 *    many a grid search trains when it scores every combination of candidate
 *    max_depth and min_samples_leaf values (or every max_depth value) with
 *    this cross-validation (slide 92);
 * 3. what is averaged ("Average the k scores": the scores on the held-out
 *    folds) and the cross-validation score from a table of each round's
 *    accuracy on its training folds and on its held-out fold;
 * 4. which set (training, validation, test) each of four steps uses
 *    (Machine Learning slides 10, 24; Decision Trees slides 61, 72, 83–86,
 *    90, 92).
 *
 * Computed with the learning engine (`foldRanges`, `combinations`,
 * `averageScore`, `splitThreeWays`). Conventions (stated on the page):
 * - the examples are cut into folds in the listed order, without shuffling;
 *   when k does not divide n, the first n mod k folds get one example more
 *   (the engine's rule; the slides only use k = 5 with equal folds);
 * - the grid-search count is the models trained while scoring the
 *   combinations, not a final model trained afterwards;
 * - the round scores are given with two decimals; the cross-validation score
 *   counts within 0.005.
 */
import type { Citation } from '$lib/lectures';
import {
	averageScore,
	combinations,
	foldRanges,
	seededRandom,
	shuffled,
	splitThreeWays,
	type FoldRange,
	type GridAxis
} from '$lib/theory/learning';
import type { LinkStates } from '$lib/tools/links';
import {
	fieldsLine,
	gradeChoice,
	gradeFields,
	gradeNumber,
	line,
	numberLine,
	type FeedbackLine,
	type FieldsGrade,
	type NumberGrade,
	type PartStatus
} from './answers';

/** The cross-validation score within this count. */
export const SCORE_TOLERANCE = 0.005;

export type DataSet = 'training' | 'validation' | 'test';
export const DATA_SETS: readonly DataSet[] = ['training', 'validation', 'test'];
export const DATA_SET_NAMES: Record<DataSet, string> = {
	training: 'Training set',
	validation: 'Validation set',
	test: 'Test set'
};

export type Averaged = 'held-out' | 'training' | 'all' | 'test';
/** What the cross-validation score averages: the choices, the right one first. */
export const AVERAGED_CHOICES: readonly { value: Averaged; label: string }[] = [
	{ value: 'held-out', label: 'The k accuracies on the held-out folds' },
	{ value: 'training', label: 'The k accuracies on the training folds' },
	{ value: 'all', label: 'All 2k accuracies in the table' },
	{ value: 'test', label: 'The accuracies of the k models on the test set' }
];

export interface SetStep {
	id: string;
	text: string;
	set: DataSet;
	cite: Citation;
}

/** Steps of an experiment and the set each one uses. */
export const SET_STEPS: readonly SetStep[] = [
	{
		id: 'parameters',
		text: 'Learn the parameters of the classifier (for example, the weights of a linear classifier).',
		set: 'training',
		cite: { deck: 'ml-intro', slide: 24 }
	},
	{
		id: 'estimate',
		text: 'Estimate the parameters of the prediction function f from the labeled examples {(x₁, y₁), …, (x_{N}, y_{N})}.',
		set: 'training',
		cite: { deck: 'ml-intro', slide: 10 }
	},
	{
		id: 'induce',
		text: 'Build the model: the learning algorithm induces a decision tree from records whose class is known.',
		set: 'training',
		cite: { deck: 'decision-trees', slide: 61 }
	},
	{
		id: 'grow',
		text: 'Grow a decision tree to its maximum size before post-pruning it.',
		set: 'training',
		cite: { deck: 'decision-trees', slide: 83 }
	},
	{
		id: 'tune-k',
		text: 'Tune a hyperparameter: choose k for the k-nearest neighbor classifier.',
		set: 'validation',
		cite: { deck: 'ml-intro', slide: 24 }
	},
	{
		id: 'max-depth',
		text: 'Pick the `max_depth` of a decision tree from a list of candidate values.',
		set: 'validation',
		cite: { deck: 'decision-trees', slide: 90 }
	},
	{
		id: 'reduced-error',
		text: 'Reduced error pruning: check whether replacing a node with its most popular class affects the accuracy, to decide whether to keep the change.',
		set: 'validation',
		cite: { deck: 'decision-trees', slide: 85 }
	},
	{
		id: 'cost-complexity',
		text: 'Cost complexity pruning: compare the performance of different pruned subtrees to choose α.',
		set: 'validation',
		cite: { deck: 'decision-trees', slide: 86 }
	},
	{
		id: 'evaluate',
		text: 'Evaluate the performance of the final model.',
		set: 'test',
		cite: { deck: 'ml-intro', slide: 24 }
	},
	{
		id: 'once',
		text: 'Look at the score of the combination a grid search kept, once, at the very end.',
		set: 'test',
		cite: { deck: 'decision-trees', slide: 92 }
	},
	{
		id: 'generalization',
		text: 'Measure the generalization error (testing error) of the chosen model.',
		set: 'test',
		cite: { deck: 'decision-trees', slide: 72 }
	}
];

export interface GridQuestion {
	/** The hyperparameters and their candidate values. */
	axes: GridAxis[];
	/** Number of combinations tried. */
	combinations: number;
	/** combinations × k. */
	models: number;
}

export interface CvDrill {
	seed: number;
	/** Training examples, numbered 1 to n. */
	n: number;
	k: number;
	/** Whether k divides n. */
	even: boolean;
	/** The examples of each fold. */
	ranges: FoldRange[];
	/** The round asked about (1-based); it holds out fold `round`. */
	round: number;
	/** Examples the round's model trains on (the other k − 1 folds). */
	trainCount: number;
	/** Models the cross-validation trains: one per round. */
	models: number;
	grid: GridQuestion;
	/** Accuracy of each round's model on its training folds and on its held-out fold. */
	trainScores: number[];
	heldOutScores: number[];
	/** Average of the held-out accuracies (slide 91). */
	cvScore: number;
	/** Average of the training-fold accuracies (not the cross-validation score). */
	trainAverage: number;
	/** The four steps asked about, in the order shown. */
	steps: SetStep[];
}

type Random = () => number;
const pick = <T>(rand: Random, list: readonly T[]): T => list[Math.floor(rand() * list.length)];
const between = (rand: Random, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

const FOLD_COUNTS = [3, 4, 5, 5, 5, 6, 8, 10, 10];
/** Training-set sizes of the problems where k divides n. */
const EVEN_SIZES = [20, 24, 30, 36, 40, 48, 50, 60, 72, 80, 90, 96, 100, 120, 150, 160, 200];
/** The smallest fold. */
const MIN_FOLD = 4;
const DEPTHS = [1, 2, 3, 4, 6, 8, 10, 12];
const LEAVES = [1, 2, 5, 10, 20];

/** `count` values of `pool`, ascending. */
function some(rand: Random, pool: readonly number[], count: number): number[] {
	return shuffled(pool, rand)
		.slice(0, count)
		.sort((a, b) => a - b);
}

function sizes(rand: Random): { n: number; k: number } {
	const k = pick(rand, FOLD_COUNTS);
	if (rand() < 0.7) {
		const fits = EVEN_SIZES.filter((n) => n % k === 0 && n / k >= MIN_FOLD);
		return { n: pick(rand, fits), k };
	}
	for (;;) {
		const n = between(rand, Math.max(20, k * MIN_FOLD), 103);
		if (n % k !== 0) return { n, k };
	}
}

/**
 * The hyperparameters of slide 92: max_depth × min_samples_leaf, or max_depth
 * alone. (k-NN's k is left out: it would read like the k of k-fold.)
 */
function gridQuestion(rand: Random, k: number): GridQuestion {
	const both = rand() < 0.7;
	const axes: GridAxis[] = [
		{ name: 'max_depth', values: some(rand, DEPTHS, between(rand, both ? 2 : 3, both ? 4 : 6)) }
	];
	if (both)
		axes.push({ name: 'min_samples_leaf', values: some(rand, LEAVES, between(rand, 2, 4)) });
	const count = combinations(axes).length;
	return { axes, combinations: count, models: count * k };
}

/** Four steps: one per set and one more, in random order. */
function stepsFor(rand: Random): SetStep[] {
	const chosen = DATA_SETS.map((set) =>
		pick(
			rand,
			SET_STEPS.filter((s) => s.set === set)
		)
	);
	chosen.push(
		pick(
			rand,
			SET_STEPS.filter((s) => !chosen.includes(s))
		)
	);
	return shuffled(chosen, rand);
}

/** A drill for `seed`: the same seed always gives the same problem. */
export function cvDrill(seed: number): CvDrill {
	const rand = seededRandom(seed * 104729 + 23);
	const { n, k } = sizes(rand);
	const ranges = foldRanges(n, k);
	const round = between(rand, 2, k);
	// Scores in hundredths: held out 0.70–0.95, training 0.03–0.15 higher (at most 1).
	const held = ranges.map(() => between(rand, 70, 95));
	const train = held.map((h) => Math.min(100, h + between(rand, 3, 15)));
	const heldOutScores = held.map((h) => h / 100);
	const trainScores = train.map((t) => t / 100);
	return {
		seed,
		n,
		k,
		even: n % k === 0,
		ranges,
		round,
		trainCount: n - ranges[round - 1].size,
		models: k,
		grid: gridQuestion(rand, k),
		trainScores,
		heldOutScores,
		cvScore: averageScore(heldOutScores),
		trainAverage: averageScore(trainScores),
		steps: stepsFor(rand)
	};
}

/** Largest number of examples the evaluation tool generates, and the smallest. */
const TOOL_MAX_N = 400;
const TOOL_MIN_N = 20;
/** Training percentages tried for the link, so the tool's training set has n examples. */
const LINK_SHARES = [80, 75, 70, 85, 90, 60, 50];

/**
 * The evaluation tool's cross-validation tab on n training examples in k
 * folds, cut in order: the tool generates N examples and keeps a share for
 * training (its validation share is 0), so N and the share are chosen to
 * leave exactly n. Falls back to k folds on the tool's default data.
 */
export function cvLinkState(drill: Pick<CvDrill, 'n' | 'k'>): LinkStates['evaluation'] {
	for (const share of LINK_SHARES) {
		for (let total = Math.max(TOOL_MIN_N, drill.n + 1); total <= TOOL_MAX_N; total++) {
			const percent = { train: share, validation: 0, test: 100 - share };
			const kept = splitThreeWays(total, percent, { shuffle: false }).train.length;
			if (kept > drill.n) break;
			if (kept === drill.n)
				return {
					tab: 'cv',
					folds: drill.k,
					n: total,
					split: [share, 0, 100 - share],
					shuffle: false
				};
		}
	}
	return { tab: 'cv', folds: drill.k, shuffle: false };
}

// ---------------------------------------------------------------------------
// Worked answers
// ---------------------------------------------------------------------------

/** "25–36", or "7" for one example. */
export const rangeText = (r: Pick<FoldRange, 'first' | 'last'>) =>
	r.first === r.last ? String(r.first) : `${r.first}–${r.last}`;

/** The examples of every fold but `round`, as ranges: "1–24 and 37–60". */
export function trainingRanges(drill: Pick<CvDrill, 'ranges'>, round: number): string {
	const parts: { first: number; last: number }[] = [];
	drill.ranges.forEach((r, j) => {
		if (j === round - 1) return;
		const prev = parts.at(-1);
		if (prev && prev.last + 1 === r.first) prev.last = r.last;
		else parts.push({ first: r.first, last: r.last });
	});
	return parts.map(rangeText).join(' and ');
}

/** Two decimals, as the table shows the scores. */
export const scoreText = (v: number) => v.toFixed(2);

/** A cross-validation score with up to four decimals ("0.854", "0.8567"). */
export const meanText = (v: number) => String(Math.round(v * 10_000) / 10_000);

/** "(0.84 + 0.86 + 0.8 + …) / 5 = 4.27 / 5 = 0.854". */
export function averageWork(scores: readonly number[]): string {
	const sum = Math.round(scores.reduce((a, s) => a + s * 100, 0)) / 100;
	const mean = averageScore(scores);
	const exact = Math.abs(Math.round(mean * 10_000) / 10_000 - mean) < 1e-12;
	return `(${scores.map(scoreText).join(' + ')}) / ${scores.length} = ${sum.toFixed(2)} / ${scores.length} ${exact ? '=' : '≈'} ${meanText(mean)}`;
}

/**
 * "3 values of `max_depth` × 3 values of `min_samples_leaf` = 9 combinations";
 * with one hyperparameter, "4 values of `k`". The names are in the review
 * markup (rich-text.ts), so their underscores show as typed.
 */
export function combinationsWork(grid: Pick<GridQuestion, 'axes' | 'combinations'>): string {
	const factors = grid.axes.map(
		(a) => `${a.values.length} value${a.values.length === 1 ? '' : 's'} of \`${a.name}\``
	);
	if (factors.length === 1) return factors[0];
	return `${factors.join(' × ')} = ${grid.combinations} combination${grid.combinations === 1 ? '' : 's'}`;
}

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------

export interface CvAnswer {
	/** The first and last example held out in the round. */
	first: string;
	last: string;
	trainCount: string;
	models: string;
	gridModels: string;
	averaged: Averaged | null;
	cvScore: string;
	/** The set chosen for each step (null: not answered). */
	sets: readonly (DataSet | null)[];
}

export function blankCvAnswer(drill: Pick<CvDrill, 'steps'>): CvAnswer {
	return {
		first: '',
		last: '',
		trainCount: '',
		models: '',
		gridModels: '',
		averaged: null,
		cvScore: '',
		sets: drill.steps.map(() => null)
	};
}

/** Choices per step: 'blank' when none is made, else 'right' only when all are right. */
export interface SetsGrade {
	status: PartStatus;
	/** Steps answered wrong, and steps left blank among answered ones. */
	wrong: number[];
}

export interface CvGrade {
	heldOut: FieldsGrade;
	trainCount: NumberGrade;
	models: NumberGrade;
	gridModels: NumberGrade;
	averaged: PartStatus;
	cvScore: NumberGrade;
	sets: SetsGrade;
}

export function gradeSets(
	given: readonly (DataSet | null)[],
	steps: readonly SetStep[]
): SetsGrade {
	const grades = steps.map((s, i) => gradeChoice(given[i] ?? null, s.set));
	if (grades.every((g) => g === 'blank')) return { status: 'blank', wrong: [] };
	const wrong = grades.flatMap((g, i) => (g === 'right' ? [] : [i]));
	return { status: wrong.length ? 'wrong' : 'right', wrong };
}

export function gradeCv(drill: CvDrill, answer: CvAnswer): CvGrade {
	const held = drill.ranges[drill.round - 1];
	return {
		heldOut: gradeFields([answer.first, answer.last], [held.first, held.last], 0),
		trainCount: gradeNumber(answer.trainCount, drill.trainCount, 0),
		models: gradeNumber(answer.models, drill.models, 0),
		gridModels: gradeNumber(answer.gridModels, drill.grid.models, 0),
		averaged: gradeChoice(answer.averaged, 'held-out'),
		cvScore: gradeNumber(answer.cvScore, drill.cvScore, SCORE_TOLERANCE),
		sets: gradeSets(answer.sets, drill.steps)
	};
}

/** One feedback line per part, without giving the answers away. */
export function cvFeedback(drill: CvDrill, grade: CvGrade): FeedbackLine[] {
	const sets: FeedbackLine =
		grade.sets.status === 'wrong'
			? {
					status: 'wrong',
					text: `Data sets: ${grade.sets.wrong.length} of ${drill.steps.length} steps wrong.`
				}
			: line('Data sets', grade.sets.status);
	return [
		fieldsLine(`Examples held out in round ${drill.round}`, grade.heldOut, 2),
		numberLine(`Training examples in round ${drill.round}`, grade.trainCount),
		numberLine('Models trained by the cross-validation', grade.models),
		numberLine('Models trained by the grid search', grade.gridModels),
		line('What is averaged', grade.averaged),
		numberLine('Cross-validation score', grade.cvScore),
		sets
	];
}
