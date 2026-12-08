/**
 * Decision trees on two numeric features, grown greedily with binary splits
 * x ≤ v (Decision Trees, slides 24, 39–41, 60): the model whose depth and leaf
 * size the cross-validation, grid search, and overfitting tools vary
 * (max_depth and min_samples_leaf, slides 82 and 92).
 *
 * Choices (the slides fix the idea, not these details):
 * - Impurity: Gini; a split must lower the weighted Gini (gain > 0).
 * - Candidate thresholds: midpoints between adjacent distinct values (slide 41).
 * - Ties between splits: feature x before y, then the smaller threshold.
 * - A node stops when it is pure, at max_depth, when no split leaves
 *   min_samples_leaf examples on both sides, or when no split has gain > 0.
 * - Leaf class: the majority; ties go to the first class in class order.
 */
import type { Bounds, LabeledPoint } from './points';

export interface NumericTreeOptions {
	/** Most levels below the root (0: a single leaf). Infinity for no limit. */
	maxDepth: number;
	/** Fewest training examples a leaf may hold (≥ 1). */
	minSamplesLeaf: number;
}

export interface NumericTreeNode {
	id: number;
	depth: number;
	/** Training examples per class at this node. */
	counts: number[];
	/** Majority class index. */
	label: number;
	/** 0: x, 1: y; null at a leaf. */
	feature: 0 | 1 | null;
	threshold: number | null;
	/** Child for feature ≤ threshold. */
	left: number | null;
	right: number | null;
}

export interface NumericTree {
	nodes: NumericTreeNode[];
	classes: string[];
}

/** Gini impurity 1 − Σ p_i² of class counts. */
export function gini(counts: readonly number[]): number {
	const n = counts.reduce((a, c) => a + c, 0);
	if (!n) return 0;
	return 1 - counts.reduce((a, c) => a + (c / n) ** 2, 0);
}

function majority(counts: readonly number[]): number {
	let best = 0;
	counts.forEach((c, i) => {
		if (c > counts[best]) best = i;
	});
	return best;
}

const coord = (p: LabeledPoint, f: 0 | 1) => (f === 0 ? p.x : p.y);

/** Grows a tree on the points (labels must be among `classes`; others are ignored). */
export function learnNumericTree(
	points: readonly LabeledPoint[],
	classes: readonly string[],
	options: NumericTreeOptions
): NumericTree {
	const maxDepth = Number.isNaN(options.maxDepth) ? 0 : Math.max(0, options.maxDepth);
	const minLeaf = Math.max(1, Math.floor(options.minSamplesLeaf || 1));
	const data = points.map((p) => ({ p, c: classes.indexOf(p.label) })).filter((d) => d.c >= 0);
	const nodes: NumericTreeNode[] = [];

	const grow = (items: { p: LabeledPoint; c: number }[], depth: number): number => {
		const counts = classes.map(() => 0);
		for (const it of items) counts[it.c]++;
		const id = nodes.length;
		const node: NumericTreeNode = {
			id,
			depth,
			counts,
			label: majority(counts),
			feature: null,
			threshold: null,
			left: null,
			right: null
		};
		nodes.push(node);
		const n = items.length;
		const pure = counts.filter((c) => c > 0).length <= 1;
		if (pure || depth >= maxDepth || n < 2 * minLeaf) return id;

		const parent = gini(counts);
		let best: { f: 0 | 1; v: number; impurity: number } | null = null;
		for (const f of [0, 1] as const) {
			const sorted = items.slice().sort((a, b) => coord(a.p, f) - coord(b.p, f));
			const left = classes.map(() => 0);
			const right = counts.slice();
			for (let i = 0; i < n - 1; i++) {
				left[sorted[i].c]++;
				right[sorted[i].c]--;
				const a = coord(sorted[i].p, f);
				const b = coord(sorted[i + 1].p, f);
				if (b - a <= 0) continue; // only between distinct values
				const nl = i + 1;
				const nr = n - nl;
				if (nl < minLeaf || nr < minLeaf) continue;
				const impurity = (nl / n) * gini(left) + (nr / n) * gini(right);
				if (!best || impurity < best.impurity - 1e-12) best = { f, v: (a + b) / 2, impurity };
			}
		}
		if (!best || parent - best.impurity <= 1e-12) return id;
		const { f, v } = best;
		node.feature = f;
		node.threshold = v;
		node.left = grow(
			items.filter((it) => coord(it.p, f) <= v),
			depth + 1
		);
		node.right = grow(
			items.filter((it) => coord(it.p, f) > v),
			depth + 1
		);
		return id;
	};

	grow(data, 0);
	return { nodes, classes: [...classes] };
}

/** The class a tree predicts for (x, y). */
export function predictNumericTree(tree: NumericTree, x: number, y: number): string {
	let n = tree.nodes[0];
	while (n.feature !== null) {
		const v = n.feature === 0 ? x : y;
		n = tree.nodes[v <= n.threshold! ? n.left! : n.right!];
	}
	return tree.classes[n.label];
}

/** Number of nodes, leaves, and the depth actually reached. */
export function numericTreeSize(tree: NumericTree): {
	nodes: number;
	leaves: number;
	depth: number;
} {
	let leaves = 0;
	let depth = 0;
	for (const n of tree.nodes) {
		if (n.feature === null) leaves++;
		depth = Math.max(depth, n.depth);
	}
	return { nodes: tree.nodes.length, leaves, depth };
}

/** The leaves' boxes inside `bounds` with their class index. */
export function numericTreeRegions(
	tree: NumericTree,
	bounds: Bounds
): (Bounds & { label: number; leaf: number })[] {
	const out: (Bounds & { label: number; leaf: number })[] = [];
	const visit = (id: number, box: Bounds) => {
		const n = tree.nodes[id];
		if (n.feature === null) {
			if (box.x1 > box.x0 && box.y1 > box.y0) out.push({ ...box, label: n.label, leaf: id });
			return;
		}
		const v = n.threshold!;
		if (n.feature === 0) {
			visit(n.left!, { ...box, x1: Math.min(box.x1, v) });
			visit(n.right!, { ...box, x0: Math.max(box.x0, v) });
		} else {
			visit(n.left!, { ...box, y1: Math.min(box.y1, v) });
			visit(n.right!, { ...box, y0: Math.max(box.y0, v) });
		}
	};
	visit(0, bounds);
	return out;
}
