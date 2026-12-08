import { describe, expect, it } from 'vitest';
import {
	MAX_FOREST_TREES,
	disagreement,
	forestError,
	forestOf,
	forestSettings,
	growForestTree,
	forestGrid,
	forestImportance,
	forestVote,
	growForest,
	noisyFeatureDataset,
	outOfBagError,
	redundantDataset,
	subsetCurve,
	subsetSize,
	tally,
	treeGrid,
	treeImportance,
	treePredictions,
	treeSeed,
	treesCurve,
	voteGrid
} from './forest';
import { learnTree } from './learn';
import { MAMMAL_DATA, TENNIS_DATA, TENNIS_TREE } from './lecture-data';
import { RULE_BOUNDS } from './regions';
import { parseDataset } from './text';
import { formatTreeText, parseTreeText } from './tree-text';

const tennis = parseDataset(TENNIS_DATA).data!;
const mammals = parseDataset(MAMMAL_DATA).data!;

describe('feature subsets (Ensemble Methods, slides 41–42)', () => {
	it('⌊√d⌋ and ⌊log₂ d + 1⌋', () => {
		const sizes = [1, 4, 8, 9, 16, 64, 100].map((d) => [
			subsetSize(d, 'sqrt'),
			subsetSize(d, 'log2'),
			subsetSize(d, 'all')
		]);
		expect(sizes).toEqual([
			[1, 1, 1],
			[2, 3, 4],
			[2, 4, 8],
			[3, 4, 9],
			[4, 5, 16],
			[8, 7, 64],
			[10, 7, 100]
		]);
		expect(subsetSize(0, 'sqrt')).toBe(0);
	});
});

describe('growing a forest', () => {
	it('every feature and no bootstrap gives the ID3 tree of slide 48 every time', () => {
		const forest = growForest(tennis, { trees: 3, m: null, bootstrap: false, seed: 1 });
		const expected = formatTreeText(
			parseTreeText(TENNIS_TREE, tennis.attributes).tree!,
			tennis.attributes
		);
		for (const t of forest.trees) {
			expect(formatTreeText(t.result.tree, tennis.attributes)).toBe(expected);
			expect(t.outOfBag).toEqual([]);
		}
		expect(forest.m).toBe(4);
	});

	it('is seeded; tree t does not depend on the forest size or on m’s sample', () => {
		const a = growForest(tennis, { trees: 5, m: 2, seed: 3 });
		const b = growForest(tennis, { trees: 2, m: 2, seed: 3 });
		const c = growForest(tennis, { trees: 2, m: 1, seed: 3 });
		expect(b.trees.map((t) => t.draws)).toEqual(a.trees.slice(0, 2).map((t) => t.draws));
		expect(c.trees.map((t) => t.draws)).toEqual(b.trees.map((t) => t.draws));
		expect(formatTreeText(b.trees[1].result.tree)).toBe(formatTreeText(a.trees[1].result.tree));
		expect(a.trees[0].result.steps[0].considered).toHaveLength(2);
		expect(a.trees[0].times.reduce((s, x) => s + x, 0)).toBe(14);
		expect(a.trees[0].outOfBag).toEqual(
			a.trees[0].times.map((x, i) => (x === 0 ? i : -1)).filter((i) => i >= 0)
		);
		expect(treeSeed(3, 0)).not.toBe(treeSeed(3, 1));
		expect(growForest(tennis, { trees: 1000, seed: 1, lean: true }).trees).toHaveLength(
			MAX_FOREST_TREES
		);
	});

	it('about 36.8% of the records are out of bag (slide 43)', () => {
		const data = redundantDataset({ n: 300, seed: 1, copies: 2, flip: 0.2 });
		const forest = growForest(data, { trees: 20, m: 2, seed: 1, lean: true });
		const share =
			forest.trees.reduce((s, t) => s + t.outOfBag.length, 0) / (20 * data.training.length);
		expect(share).toBeCloseTo(0.368, 1);
	});

	it('top-k randomization (slide 15) is an option', () => {
		const forest = growForest(tennis, { trees: 6, topK: 2, bootstrap: false, seed: 2 });
		expect(forest.topK).toBe(2);
		expect(new Set(forest.trees.map((t) => t.result.tree.nodes[0].attribute)).size).toBe(2);
	});
});

describe('using the forest: majority vote and out-of-bag error', () => {
	const forest = growForest(mammals, { trees: 9, m: 2, seed: 4 });

	it('votes per class; ties go to the class listed first', () => {
		const vote = forestVote(forest, mammals, mammals.test[0]);
		expect(vote.predictions).toHaveLength(9);
		expect(vote.votes.reduce((s, v) => s + v, 0)).toBe(9);
		expect(tally(['Yes', 'No'], ['No', 'Yes', null])).toMatchObject({
			votes: [1, 1],
			label: 'Yes',
			tied: true
		});
		expect(forestVote(forest, mammals, mammals.test[0], [0]).predictions).toHaveLength(1);
	});

	it('out-of-bag rows use only the trees that left the record out', () => {
		const oob = outOfBagError(forest, mammals);
		for (const row of oob.rows) {
			for (const t of row.trees) expect(forest.trees[t].times[row.example]).toBe(0);
			expect(row.votes.reduce((s, v) => s + v, 0)).toBe(row.trees.length);
		}
		expect(oob.counted).toBe(oob.rows.filter((r) => r.trees.length > 0).length);
		expect(oob.error).toBe(oob.wrong / oob.counted);
		expect(outOfBagError(forest, mammals, 0).error).toBeNull();
	});

	it('test error, and error against the number of trees', () => {
		const test = forestError(forest, mammals, mammals.test);
		expect(test.total).toBe(10);
		const curve = treesCurve(forest, mammals);
		expect(curve).toHaveLength(9);
		expect(curve[8].test).toBe(test.rate);
		expect(curve[8].oob).toBe(outOfBagError(forest, mammals).error);
		const one = treePredictions(forest, mammals, mammals.test)[0];
		const single = one.filter((p, i) => p !== mammals.test[i].label).length / 10;
		expect(curve[0].test).toBe(single);
	});

	it('error against m uses the same samples', () => {
		const data = redundantDataset({ n: 60, seed: 2, copies: 2, flip: 0.2 });
		const curve = subsetCurve(data, { trees: 5, seed: 1 }, [1, 6]);
		expect(curve.map((p) => p.m)).toEqual([1, 6]);
		for (const p of curve) {
			expect(p.test).toBeGreaterThanOrEqual(0);
			expect(p.oob).not.toBeNull();
		}
	});
});

describe('feature importance (slide 44)', () => {
	it('averages each tree’s importance; scores sum to 1', () => {
		const forest = growForest(tennis, { trees: 10, m: 2, seed: 1 });
		const scores = forestImportance(forest, tennis);
		expect(scores.map((s) => s.attribute)).toEqual(['Outlook', 'Temperature', 'Humidity', 'Wind']);
		expect(scores.reduce((s, x) => s + x.score, 0)).toBeCloseTo(1, 12);
		const single = treeImportance(learnTree(tennis).tree, tennis, 'entropy');
		expect(single.find((s) => s.attribute === 'Temperature')!.score).toBe(0);
		expect(single.reduce((s, x) => s + x.score, 0)).toBeCloseTo(1, 12);
		const stumps = growForest(tennis, { trees: 2, bootstrap: false, seed: 1 });
		stumps.trees.forEach((t) => (t.result.tree.nodes = [t.result.tree.nodes[0]]));
		stumps.trees.forEach(
			(t) => (t.result.tree.nodes[0] = { ...t.result.tree.nodes[0], children: [] })
		);
		expect(forestImportance(stumps, tennis).every((s) => s.score === 0)).toBe(true);
	});
});

describe('decision regions and variance', () => {
	const data = noisyFeatureDataset({ rule: 'box', n: 80, seed: 1, extra: 0 });
	const forest = growForest(data, { trees: 5, m: 1, seed: 1, lean: true });

	it('vote grids classify cell centres, top row first', () => {
		const grid = forestGrid(forest, data, RULE_BOUNDS, 8);
		expect(grid.labels).toHaveLength(64);
		expect(grid.shares.every((s) => s >= 0.5 && s <= 1)).toBe(true);
		const tree = treeGrid(learnTree(data).tree, data, RULE_BOUNDS, 4, 2);
		expect(tree.labels).toHaveLength(8);
		expect(tree.shares.every((s) => s === 1)).toBe(true);
		const seen: number[][] = [];
		voteGrid(
			['a', 'b'],
			(v) => {
				seen.push(v as number[]);
				return [1, 0];
			},
			2,
			{ x0: 0, x1: 2, y0: 0, y1: 2 },
			2,
			2
		);
		expect(seen).toEqual([
			[0.5, 1.5],
			[1.5, 1.5],
			[0.5, 0.5],
			[1.5, 0.5]
		]);
	});

	it('disagreement is the share of cells where the grids differ', () => {
		const g = (labels: string[]) => ({
			cols: 2,
			rows: 1,
			bounds: RULE_BOUNDS,
			labels,
			shares: [1, 1]
		});
		expect(disagreement([g(['a', 'b']), g(['a', 'a'])])).toBe(0.5);
		expect(disagreement([g(['a', 'b'])])).toBe(0);
	});
});

describe('generated data', () => {
	it('redundant features: three factors, copies that disagree with chance flip', () => {
		const data = redundantDataset({ n: 200, seed: 1, copies: 3, flip: 0 });
		expect(data.attributes.map((a) => a.name)).toEqual([
			'A1',
			'A2',
			'A3',
			'B1',
			'B2',
			'B3',
			'C1',
			'C2',
			'C3'
		]);
		expect(data.training).toHaveLength(200);
		expect(data.test).toHaveLength(200);
		for (const e of data.training) {
			expect(new Set(e.values.slice(0, 3)).size).toBe(1);
			const yes = [0, 3, 6].filter((j) => e.values[j] === 'Yes').length;
			expect(e.label).toBe(yes >= 2 ? 'Yes' : 'No');
		}
		expect(redundantDataset({ n: 5, seed: 1, copies: 9, flip: 0.9 }).attributes).toHaveLength(15);
	});

	it('noise features next to X1 and X2', () => {
		const data = noisyFeatureDataset({ rule: 'linear', n: 50, seed: 2, extra: 2, noise: 0 });
		expect(data.attributes.map((a) => a.name)).toEqual(['X1', 'X2', 'N1', 'N2']);
		expect(data.classes).toEqual(['green', 'yellow']);
		const again = noisyFeatureDataset({ rule: 'linear', n: 50, seed: 2, extra: 2 });
		expect(again.training).toEqual(data.training);
	});
});

describe('growing a forest a tree at a time', () => {
	it('growForestTree and forestOf give the same forest as growForest', () => {
		const options = { trees: 4, m: 2, seed: 8 };
		const whole = growForest(tennis, options);
		const parts = forestOf(
			tennis,
			options,
			[0, 1, 2, 3].map((t) => growForestTree(tennis, options, t))
		);
		expect(parts.trees.map((t) => t.draws)).toEqual(whole.trees.map((t) => t.draws));
		expect(parts.m).toBe(2);
		expect(forestSettings(tennis, { trees: 0, m: 99, topK: 1 })).toEqual({
			trees: 1,
			m: 4,
			d: 4,
			bootstrap: true,
			topK: null,
			measure: 'entropy'
		});
		const capped = forestOf(tennis, options, [
			{
				...whole.trees[0],
				result: { ...whole.trees[0].result, diagnostics: [{ severity: 'warning', message: 'x' }] }
			}
		]);
		expect(capped.diagnostics[0].message).toBe('Tree 1: x');
	});
});
