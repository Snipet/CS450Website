/**
 * The computations of the Curves and Compare views as sliced jobs (see
 * jobs.ts): forests on generated data, error against the number of trees and
 * against m, decision-region grids, and the spread of the regions over
 * several training sets.
 */
import {
	type Dataset,
	type ForestOptions,
	type ForestTree,
	type SubsetCurvePoint,
	type TreesCurvePoint,
	type VoteGrid,
	RULE_BOUNDS,
	disagreement,
	errorRate,
	forestError,
	forestGrid,
	forestOf,
	growForestTree,
	learnTree,
	noisyFeatureDataset,
	outOfBagError,
	subsetSize,
	treeGrid,
	treesCurve
} from '$lib/theory/trees';
import type { CompareSettings, CurveSettings } from './state';

/** Trees per forest in the error-against-m curve (each m grows a forest). */
export const SUBSET_CURVE_TREES = 40;

export interface CurvesResult {
	data: Dataset;
	d: number;
	/** m of the forest of the trees curve: ⌊√d⌋. */
	m: number;
	trees: TreesCurvePoint[];
	subset: SubsetCurvePoint[];
	/** Test error of one unpruned tree on all the training data. */
	single: number;
	/** Trees grown in all (the trees curve's first trees are reused for m = ⌊√d⌋). */
	grown: number;
}

/** Error against the number of trees (m = ⌊√d⌋) and against m = 1 … d. */
export function* curvesJob(s: CurveSettings): Generator<number, CurvesResult> {
	const data = noisyFeatureDataset({
		rule: s.source,
		n: s.n,
		seed: s.seed,
		extra: s.extra,
		noise: s.noise
	});
	const d = data.attributes.length;
	const m = subsetSize(d, 'sqrt');
	const single = errorRate(learnTree(data, { lean: true }).tree, data.attributes, data.test).rate;
	const perM = Math.min(s.trees, SUBSET_CURVE_TREES);
	const total = s.trees + d * perM;
	let done = 0;
	const base: ForestOptions = { trees: s.trees, m, seed: s.seed, lean: true };
	const grown: ForestTree[] = [];
	let count = 0;
	for (let t = 0; t < s.trees; t++) {
		grown.push(growForestTree(data, base, t));
		count++;
		yield ++done / total;
	}
	const trees = treesCurve(forestOf(data, base, grown), data);
	const subset: SubsetCurvePoint[] = [];
	for (let k = 1; k <= d; k++) {
		const options: ForestOptions = { trees: perM, m: k, seed: s.seed, lean: true };
		const list: ForestTree[] = [];
		for (let t = 0; t < perM; t++) {
			const reuse = k === m && t < grown.length;
			list.push(reuse ? grown[t] : growForestTree(data, options, t));
			if (!reuse) count++;
			yield ++done / total;
		}
		const forest = forestOf(data, options, list);
		subset.push({
			m: k,
			test: forestError(forest, data, data.test).rate,
			oob: outOfBagError(forest, data).error
		});
	}
	return { data, d, m, trees, subset, single, grown: count };
}

/** Grid cells per side of the large region plots and of the small multiples. */
export const GRID = 40;
export const SMALL_GRID = 24;
/** Training sets of the variance comparison. */
export const SAMPLES = 4;

export interface CompareResult {
	data: Dataset;
	tree: VoteGrid;
	forest: VoteGrid;
	treeError: number;
	forestError: number;
	/** Regions learned from SAMPLES training sets (seeds seed, seed + 1, …). */
	samples: { tree: VoteGrid; forest: VoteGrid; data: Dataset }[];
	/** Share of cells where the SAMPLES regions do not all agree. */
	treeSpread: number;
	forestSpread: number;
}

/** One tree against a forest on 2-D points, and over several training sets. */
export function* compareJob(s: CompareSettings): Generator<number, CompareResult> {
	const draw = (seed: number) =>
		noisyFeatureDataset({ rule: s.source, n: s.n, seed, extra: 0, noise: s.noise });
	const options = (seed: number): ForestOptions => ({ trees: s.trees, m: s.m, seed, lean: true });
	const total = (1 + SAMPLES) * (s.trees + 1);
	let done = 0;
	const fit = function* (data: Dataset, seed: number, cells: number) {
		const single = learnTree(data, { lean: true }).tree;
		yield ++done / total;
		const list: ForestTree[] = [];
		for (let t = 0; t < s.trees; t++) {
			list.push(growForestTree(data, options(seed), t));
			yield ++done / total;
		}
		const forest = forestOf(data, options(seed), list);
		return {
			single,
			forest,
			tree: treeGrid(single, data, RULE_BOUNDS, cells),
			grid: forestGrid(forest, data, RULE_BOUNDS, cells)
		};
	};
	const data = draw(s.seed);
	const main = yield* fit(data, s.seed, GRID);
	const samples: CompareResult['samples'] = [];
	for (let k = 0; k < SAMPLES; k++) {
		const seed = s.seed + 1000 * (k + 1);
		const sample = draw(seed);
		const r = yield* fit(sample, seed, SMALL_GRID);
		samples.push({ tree: r.tree, forest: r.grid, data: sample });
	}
	return {
		data,
		tree: main.tree,
		forest: main.grid,
		treeError: errorRate(main.single, data.attributes, data.test).rate,
		forestError: forestError(main.forest, data, data.test).rate ?? 0,
		samples,
		treeSpread: disagreement(samples.map((x) => x.tree)),
		forestSpread: disagreement(samples.map((x) => x.forest))
	};
}
