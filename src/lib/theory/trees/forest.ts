/**
 * Random forests (Ensemble Methods, slides 39–44): each tree is induced from
 * its own random vector, a bootstrap sample of the training records (bagging,
 * `bootstrap` in scikit-learn) and a random subset of m features considered at
 * each split (Forest-RI); each tree is grown to full size without pruning;
 * the forest predicts by majority vote of the trees (slide 41). With m = d
 * (every feature) the forest is bagging with decision trees, a special case
 * (slide 39). Slide 15's other randomization, choosing one of the top k
 * splits at each node, is the `topK` option.
 *
 * Also: out-of-bag error (slide 43), feature importance averaged over the
 * trees (slide 44), error against the number of trees and against m, vote
 * grids for decision regions, and generated data sets.
 *
 * Defaults where the slides are silent:
 * - Subset sizes are whole numbers: ⌊√d⌋ (scikit-learn's int(sqrt(d))) and
 *   ⌊log₂ d + 1⌋, at least 1 and at most d.
 * - Each tree draws from its own seeded stream (seed and tree number), its
 *   bootstrap sample first, so tree t is the same in a forest of any size
 *   and for any m.
 * - Vote ties go to the class listed first (as majority ties in a tree).
 * - Trees are grown with ID3 and entropy by default (the Decision Trees
 *   deck's algorithm); a node whose drawn features all have gain 0 is a leaf.
 */
import type { Diagnostic } from '../diagnostics';
import { majority, majorityTied, makeDataset } from './dataset';
import type { ImpurityMeasure } from './impurity';
import { type LearnResult, type TreeAlgorithm, learnTree } from './learn';
import { seededRandom } from './random';
import { type BoundaryRule, type Bounds, RULE_BOUNDS, ruleClass } from './regions';
import { classify, featureImportance } from './tree';
import type { Attribute, Dataset, DecisionTree, Example, Value } from './types';

export type SubsetRule = 'sqrt' | 'log2' | 'all';
export const SUBSET_RULES: readonly SubsetRule[] = ['sqrt', 'log2', 'all'];

/** The largest forest. */
export const MAX_FOREST_TREES = 200;

/**
 * The size of the random feature subset for d features (slides 41–42):
 * 'sqrt' ⌊√d⌋ (scikit-learn's default for classification), 'log2'
 * ⌊log₂ d + 1⌋ ("commonly used"), 'all' d (bagged trees).
 */
export function subsetSize(d: number, rule: SubsetRule): number {
	if (d < 1) return 0;
	switch (rule) {
		case 'sqrt':
			return Math.max(1, Math.floor(Math.sqrt(d)));
		case 'log2':
			return Math.min(d, Math.max(1, Math.floor(Math.log2(d) + 1 + 1e-9)));
		case 'all':
			return d;
	}
}

export interface ForestOptions {
	/** Number of trees (n_estimators, slide 42); 1 … MAX_FOREST_TREES. */
	trees: number;
	/** Features drawn at each split; null (or ≥ d) considers every feature. */
	m?: number | null;
	/** Choose uniformly among the k best splits at each node (slide 15). */
	topK?: number | null;
	/** Each tree learns from a bootstrap sample (default true); false: all records. */
	bootstrap?: boolean;
	seed?: number;
	algorithm?: TreeAlgorithm;
	measure?: ImpurityMeasure;
	/** Skip the threshold tables of numeric attributes in the step traces (faster). */
	lean?: boolean;
}

export interface ForestTree {
	/** 0-based tree number. */
	index: number;
	/** Training records drawn, in draw order (each record once without bootstrap). */
	draws: number[];
	/** Times each training record was drawn. */
	times: number[];
	/** Records not drawn (out of bag), in data order. */
	outOfBag: number[];
	/** The learned tree with its step trace. */
	result: LearnResult;
}

export interface Forest {
	trees: ForestTree[];
	/** Features considered at each split (d when all). */
	m: number;
	/** Number of features. */
	d: number;
	bootstrap: boolean;
	topK: number | null;
	measure: ImpurityMeasure;
	diagnostics: Diagnostic[];
}

/** The seed of tree t's random stream. */
export function treeSeed(seed: number, t: number): number {
	let h = (Math.trunc(seed) ^ 0x9e3779b9) >>> 0;
	h = Math.imul(h ^ (t + 1), 0x85ebca6b) >>> 0;
	h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
	return (h ^ (h >>> 16)) >>> 0;
}

/** The settings a forest is grown with, defaults filled in. */
export interface ForestSettings {
	trees: number;
	m: number;
	d: number;
	bootstrap: boolean;
	topK: number | null;
	measure: ImpurityMeasure;
}

/** The options with defaults filled in and clamped. */
export function forestSettings(
	data: Pick<Dataset, 'attributes'>,
	options: ForestOptions
): ForestSettings {
	const d = data.attributes.length;
	return {
		trees: Math.max(1, Math.min(MAX_FOREST_TREES, Math.floor(options.trees))),
		m:
			options.m === null || options.m === undefined
				? d
				: Math.max(1, Math.min(d, Math.floor(options.m))),
		d,
		bootstrap: options.bootstrap ?? true,
		topK: options.topK && options.topK > 1 ? Math.floor(options.topK) : null,
		measure: options.measure ?? 'entropy'
	};
}

/**
 * Tree number t (0-based) of the forest: its bootstrap sample, then the tree
 * grown on it with a random feature subset at each split. Independent of
 * the other trees, so a forest can be grown a few trees at a time.
 */
export function growForestTree(data: Dataset, options: ForestOptions, t: number): ForestTree {
	const s = forestSettings(data, options);
	const n = data.training.length;
	const random = seededRandom(treeSeed(options.seed ?? 1, t));
	const draws = s.bootstrap
		? Array.from({ length: n }, () => Math.min(n - 1, Math.floor(random() * n)))
		: data.training.map((_, i) => i);
	const times = data.training.map(() => 0);
	for (const r of draws) times[r]++;
	const result = learnTree(data, {
		algorithm: options.algorithm ?? 'id3',
		measure: s.measure,
		rows: draws,
		featureSubset: s.m < s.d ? s.m : undefined,
		topK: s.topK ?? undefined,
		random,
		lean: options.lean
	});
	return {
		index: t,
		draws,
		times,
		outOfBag: times.map((c, i) => (c === 0 ? i : -1)).filter((i) => i >= 0),
		result
	};
}

/** A forest from trees grown with `growForestTree` (in tree order). */
export function forestOf(
	data: Pick<Dataset, 'attributes'>,
	options: ForestOptions,
	trees: ForestTree[]
): Forest {
	const s = forestSettings(data, options);
	const diagnostics: Diagnostic[] = [];
	const capped = trees.find((t) => t.result.diagnostics.length);
	if (capped)
		diagnostics.push(
			...capped.result.diagnostics.map((x) => ({
				...x,
				message: `Tree ${capped.index + 1}: ${x.message}`
			}))
		);
	return {
		trees,
		m: s.m,
		d: s.d,
		bootstrap: s.bootstrap,
		topK: s.topK,
		measure: s.measure,
		diagnostics
	};
}

/** Grows the forest: one bootstrap sample and one tree per tree number. */
export function growForest(data: Dataset, options: ForestOptions): Forest {
	const count = forestSettings(data, options).trees;
	return forestOf(
		data,
		options,
		Array.from({ length: count }, (_, t) => growForestTree(data, options, t))
	);
}

const lookupOf = (attributes: readonly Attribute[]) =>
	new Map(attributes.map((a, j) => [a.name, j] as [string, number]));

export interface ForestVote {
	/** Each counted tree's prediction (null: the tree gives no class). */
	predictions: (string | null)[];
	/** Votes per class, in class order. */
	votes: number[];
	/** The majority class (ties to the class listed first); null with no votes. */
	label: string | null;
	tied: boolean;
}

/** Tallies predictions into votes per class and the majority. */
export function tally(
	classes: readonly string[],
	predictions: readonly (string | null)[]
): ForestVote {
	const votes = classes.map(() => 0);
	for (const p of predictions) {
		const k = p === null ? -1 : classes.indexOf(p);
		if (k >= 0) votes[k]++;
	}
	return {
		predictions: [...predictions],
		votes,
		label: majority(classes, votes),
		tied: majorityTied(votes)
	};
}

/**
 * The forest's vote on a record (slide 41: "majority vote from all
 * individually trained trees"); `trees` picks which trees vote (default all).
 */
export function forestVote(
	forest: Forest,
	data: Pick<Dataset, 'attributes' | 'classes'>,
	example: Pick<Example, 'values'>,
	trees: readonly number[] = forest.trees.map((t) => t.index)
): ForestVote {
	const lookup = lookupOf(data.attributes);
	return tally(
		data.classes,
		trees.map((t) => classify(forest.trees[t].result.tree, data.attributes, example, lookup).label)
	);
}

/** Each tree's prediction for each example: `[tree][example]`. */
export function treePredictions(
	forest: Forest,
	data: Pick<Dataset, 'attributes'>,
	examples: readonly Example[]
): (string | null)[][] {
	const lookup = lookupOf(data.attributes);
	return forest.trees.map((t) =>
		examples.map((e) => classify(t.result.tree, data.attributes, e, lookup).label)
	);
}

export interface OutOfBagRow {
	/** Index of the training record. */
	example: number;
	/** Trees (0-based) whose sample left the record out. */
	trees: number[];
	votes: number[];
	/** The out-of-bag prediction: majority of those trees, or null when none. */
	label: string | null;
	tied: boolean;
	/** Whether the prediction is the record's class (null: no prediction or no class). */
	correct: boolean | null;
}

export interface OutOfBagResult {
	rows: OutOfBagRow[];
	/** Records with an out-of-bag prediction and a class. */
	counted: number;
	wrong: number;
	/** wrong / counted, or null when no record was out of bag. */
	error: number | null;
}

/**
 * Out-of-bag error (slide 43): each training record is predicted using only
 * the trees that never saw it; `upTo` counts the first trees only.
 */
export function outOfBagError(
	forest: Forest,
	data: Dataset,
	upTo = forest.trees.length,
	predictions: (string | null)[][] = treePredictions(forest, data, data.training)
): OutOfBagResult {
	const used = forest.trees.slice(0, upTo);
	const rows: OutOfBagRow[] = data.training.map((e, i) => {
		const trees = used.filter((t) => t.times[i] === 0).map((t) => t.index);
		const v = tally(
			data.classes,
			trees.map((t) => predictions[t][i])
		);
		const label = trees.length ? v.label : null;
		return {
			example: i,
			trees,
			votes: v.votes,
			label,
			tied: trees.length > 0 && v.tied,
			correct: label === null || e.label === null ? null : label === e.label
		};
	});
	const counted = rows.filter((r) => r.correct !== null).length;
	const wrong = rows.filter((r) => r.correct === false).length;
	return { rows, counted, wrong, error: counted ? wrong / counted : null };
}

/** Error rate of the forest's majority vote on examples with a class (first `upTo` trees). */
export function forestError(
	forest: Forest,
	data: Dataset,
	examples: readonly Example[],
	upTo = forest.trees.length,
	predictions: (string | null)[][] = treePredictions(forest, data, examples)
): { total: number; wrong: number; rate: number | null } {
	let total = 0;
	let wrong = 0;
	examples.forEach((e, i) => {
		if (e.label === null) return;
		total++;
		const v = tally(
			data.classes,
			predictions.slice(0, upTo).map((p) => p[i])
		);
		if (v.label !== e.label) wrong++;
	});
	return { total, wrong, rate: total ? wrong / total : null };
}

export interface TreesCurvePoint {
	/** Number of trees (the first t of the forest). */
	trees: number;
	/** Test error of the vote of the first t trees (null without test records). */
	test: number | null;
	/** Out-of-bag error of the first t trees (null when no record is out of bag). */
	oob: number | null;
}

/** Error against the number of trees: the vote of the first t trees, t = 1 … T. */
export function treesCurve(forest: Forest, data: Dataset): TreesCurvePoint[] {
	const k = data.classes.length;
	const testPred = treePredictions(forest, data, data.test);
	const trainPred = treePredictions(forest, data, data.training);
	const testVotes = data.test.map(() => new Array<number>(k).fill(0));
	const oobVotes = data.training.map(() => new Array<number>(k).fill(0));
	const out: TreesCurvePoint[] = [];
	forest.trees.forEach((tree, t) => {
		data.test.forEach((_, i) => {
			const c = testPred[t][i] === null ? -1 : data.classes.indexOf(testPred[t][i]!);
			if (c >= 0) testVotes[i][c]++;
		});
		data.training.forEach((_, i) => {
			if (tree.times[i] > 0) return;
			const c = trainPred[t][i] === null ? -1 : data.classes.indexOf(trainPred[t][i]!);
			if (c >= 0) oobVotes[i][c]++;
		});
		out.push({
			trees: t + 1,
			test: errorOfVotes(data.classes, data.test, testVotes),
			oob: errorOfVotes(data.classes, data.training, oobVotes)
		});
	});
	return out;
}

function errorOfVotes(
	classes: readonly string[],
	examples: readonly Example[],
	votes: readonly number[][]
): number | null {
	let total = 0;
	let wrong = 0;
	examples.forEach((e, i) => {
		if (e.label === null || votes[i].every((v) => v === 0)) return;
		total++;
		if (majority(classes, votes[i]) !== e.label) wrong++;
	});
	return total ? wrong / total : null;
}

export interface SubsetCurvePoint {
	/** Features considered at each split. */
	m: number;
	/** Test error of the forest (null without test records). */
	test: number | null;
	/** Out-of-bag error. */
	oob: number | null;
}

/** Error of forests with m = each of `ms` features per split (same seed, same samples). */
export function subsetCurve(
	data: Dataset,
	options: ForestOptions,
	ms: readonly number[]
): SubsetCurvePoint[] {
	return ms.map((m) => {
		const forest = growForest(data, { ...options, m, lean: true });
		return {
			m,
			test: forestError(forest, data, data.test).rate,
			oob: outOfBagError(forest, data).error
		};
	});
}

/**
 * Feature importance of the forest (slide 44, feature_importances_): each
 * tree's impurity-based importance, averaged over the trees that split at
 * least once, normalized to sum to 1. One entry per attribute, in data order.
 */
export function forestImportance(
	forest: Forest,
	data: Pick<Dataset, 'attributes'>
): { attribute: string; score: number }[] {
	const sums = new Map<string, number>();
	let trees = 0;
	for (const t of forest.trees) {
		const scores = featureImportance(t.result.tree, forest.measure);
		if (!scores.size) continue;
		trees++;
		for (const [k, v] of scores) sums.set(k, (sums.get(k) ?? 0) + v);
	}
	const total = [...sums.values()].reduce((s, v) => s + v, 0);
	return data.attributes.map((a) => ({
		attribute: a.name,
		score: trees && total > 0 ? (sums.get(a.name) ?? 0) / total : 0
	}));
}

/** Importance of one tree, one entry per attribute (0 for attributes it does not test). */
export function treeImportance(
	tree: DecisionTree,
	data: Pick<Dataset, 'attributes'>,
	measure: ImpurityMeasure
): { attribute: string; score: number }[] {
	const scores = featureImportance(tree, measure);
	return data.attributes.map((a) => ({ attribute: a.name, score: scores.get(a.name) ?? 0 }));
}

export interface VoteGrid {
	cols: number;
	rows: number;
	bounds: Bounds;
	/** Winning class per cell, row by row from the top (largest y) down. */
	labels: (string | null)[];
	/** Fraction of the votes the winner got, per cell. */
	shares: number[];
}

/** Values for a point (x, y) on the first two attributes; other attributes unknown. */
function pointValues(d: number, x: number, y: number): Value[] {
	const values: Value[] = new Array(d).fill(null);
	values[0] = x;
	values[1] = y;
	return values;
}

/**
 * Classifies the centre of every cell of a cols × rows grid over `bounds`
 * on the first two (numeric) attributes. `classify` returns votes per class.
 */
export function voteGrid(
	classes: readonly string[],
	classify: (values: Value[]) => number[],
	d: number,
	bounds: Bounds,
	cols: number,
	rows: number
): VoteGrid {
	const labels: (string | null)[] = [];
	const shares: number[] = [];
	for (let r = 0; r < rows; r++) {
		const y = bounds.y1 - ((r + 0.5) / rows) * (bounds.y1 - bounds.y0);
		for (let c = 0; c < cols; c++) {
			const x = bounds.x0 + ((c + 0.5) / cols) * (bounds.x1 - bounds.x0);
			const votes = classify(pointValues(d, x, y));
			const total = votes.reduce((s, v) => s + v, 0);
			const label = majority(classes, votes);
			labels.push(label);
			shares.push(total > 0 && label !== null ? votes[classes.indexOf(label)] / total : 0);
		}
	}
	return { cols, rows, bounds, labels, shares };
}

/** The forest's vote grid on its first two attributes. */
export function forestGrid(
	forest: Forest,
	data: Pick<Dataset, 'attributes' | 'classes'>,
	bounds: Bounds,
	cols: number,
	rows = cols
): VoteGrid {
	const lookup = lookupOf(data.attributes);
	return voteGrid(
		data.classes,
		(values) =>
			tally(
				data.classes,
				forest.trees.map((t) => classify(t.result.tree, data.attributes, { values }, lookup).label)
			).votes,
		data.attributes.length,
		bounds,
		cols,
		rows
	);
}

/** A single tree's grid (each cell gets the tree's one vote). */
export function treeGrid(
	tree: DecisionTree,
	data: Pick<Dataset, 'attributes' | 'classes'>,
	bounds: Bounds,
	cols: number,
	rows = cols
): VoteGrid {
	const lookup = lookupOf(data.attributes);
	return voteGrid(
		data.classes,
		(values) =>
			tally(data.classes, [classify(tree, data.attributes, { values }, lookup).label]).votes,
		data.attributes.length,
		bounds,
		cols,
		rows
	);
}

/**
 * Fraction of the cells where classifiers trained on different samples do
 * not all predict the same class (0: identical regions). A measure of the
 * variance of the learner (slides 16, 24), not on the slides.
 */
export function disagreement(grids: readonly VoteGrid[]): number {
	if (grids.length < 2) return 0;
	const cells = grids[0].labels.length;
	let differ = 0;
	for (let i = 0; i < cells; i++) {
		const first = grids[0].labels[i];
		if (grids.some((g) => g.labels[i] !== first)) differ++;
	}
	return cells ? differ / cells : 0;
}

// ---------------------------------------------------------------------------
// Generated data sets
// ---------------------------------------------------------------------------

/** The largest generated training (and test) set. */
export const MAX_GENERATED = 400;

export interface RedundantOptions {
	/** Training records (the test set has as many). */
	n: number;
	seed: number;
	/** Features per hidden factor (1–5). */
	copies: number;
	/** Chance that a feature disagrees with its factor (0–0.45). */
	flip: number;
	/** Chance that a record's class is flipped (0–0.4). */
	noise?: number;
}

/**
 * Records with highly redundant features (slide 13: random forests work well
 * with them): three hidden yes/no factors A, B, C; the class is Yes when at
 * least two of them are Yes; each factor appears as `copies` features
 * (A1, A2, …) that each disagree with it with chance `flip`. Generated data,
 * not from the slides.
 */
export function redundantDataset(options: RedundantOptions): Dataset {
	const n = Math.max(1, Math.min(MAX_GENERATED, Math.floor(options.n)));
	const copies = Math.max(1, Math.min(5, Math.floor(options.copies)));
	const flip = Math.max(0, Math.min(0.45, options.flip));
	const noise = Math.max(0, Math.min(0.4, options.noise ?? 0));
	const random = seededRandom(options.seed);
	const factors = ['A', 'B', 'C'];
	const names = factors.flatMap((f) => Array.from({ length: copies }, (_, i) => `${f}${i + 1}`));
	const draw = (count: number, prefix: string) =>
		Array.from({ length: count }, (_, r) => {
			const hidden = factors.map(() => random() < 0.5);
			const values = hidden.flatMap((h) =>
				Array.from({ length: copies }, () => ((random() < flip ? !h : h) ? 'Yes' : 'No'))
			);
			let label = hidden.filter(Boolean).length >= 2;
			if (random() < noise) label = !label;
			return { id: `${prefix}${r + 1}`, values, label: label ? 'Yes' : 'No' };
		});
	return makeDataset({
		attributes: names.map((name) => ({
			name,
			kind: 'categorical' as const,
			values: ['Yes', 'No']
		})),
		className: 'Class',
		classes: ['Yes', 'No'],
		training: draw(n, 'r'),
		test: draw(n, 't')
	});
}

export interface NoisyFeatureOptions {
	rule: BoundaryRule;
	n: number;
	seed: number;
	/** Extra features of pure noise, N1, N2, … (0–6). */
	extra: number;
	/** Chance that a record's class is flipped (0–0.4). */
	noise?: number;
}

/**
 * Points from the true boundaries of Decision Trees slides 93 (straight) and
 * 94 (box), X1 and X2 in [−2, 2], plus `extra` features drawn uniformly from
 * [−2, 2] that carry no information. Generated data, not from the slides.
 */
export function noisyFeatureDataset(options: NoisyFeatureOptions): Dataset {
	const n = Math.max(1, Math.min(MAX_GENERATED, Math.floor(options.n)));
	const extra = Math.max(0, Math.min(6, Math.floor(options.extra)));
	const noise = Math.max(0, Math.min(0.4, options.noise ?? 0));
	const random = seededRandom(options.seed);
	const coord = () => Math.round((RULE_BOUNDS.x0 + random() * 4) * 100) / 100;
	const draw = (count: number, prefix: string) =>
		Array.from({ length: count }, (_, i) => {
			const x1 = coord();
			const x2 = coord();
			const rest = Array.from({ length: extra }, coord);
			let label: string = ruleClass(options.rule, x1, x2);
			if (random() < noise) label = label === 'green' ? 'yellow' : 'green';
			return { id: `${prefix}${i + 1}`, values: [x1, x2, ...rest], label };
		});
	return makeDataset({
		attributes: ['X1', 'X2', ...Array.from({ length: extra }, (_, i) => `N${i + 1}`)],
		className: 'Class',
		classes: ['green', 'yellow'],
		training: draw(n, 'p'),
		test: draw(n, 't')
	});
}
