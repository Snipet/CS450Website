/**
 * Reduced-error pruning (Decision Trees, slide 85): "Starting at the leaves,
 * each node is replaced with its most popular class. If the accuracy is not
 * affected, then the change is kept. Evaluate accuracy on a validation set."
 *
 * Defaults where the slide is silent:
 * - Internal nodes are visited in postorder (children before their parent,
 *   left to right), so every node is visited after the nodes below it.
 * - A node's most popular class is the majority class of the training
 *   examples that reach it (ties: the class listed first); a node no
 *   training example reaches takes its parent's.
 * - "Not affected" means the number of validation examples classified
 *   correctly does not go down: a change that keeps or raises it is kept.
 */
import type { Diagnostic } from '../diagnostics';
import { type TreeSpec, annotateTree, buildTree, isLeaf, matches, treeSpec } from './tree';
import type { Attribute, Dataset, DecisionTree, Example } from './types';

export interface PruneStep {
	/** The internal node considered (an id of the original tree). */
	node: number;
	/** Its most popular class (the leaf it would become). */
	label: string | null;
	/** Validation examples classified correctly before and after the change. */
	before: number;
	after: number;
	/** Whether the change is kept (the node is pruned). */
	kept: boolean;
	/** Original node ids replaced by leaves after this step. */
	pruned: number[];
}

export interface PruneResult {
	/** The original tree annotated with the training examples. */
	original: DecisionTree;
	/** The pruned tree (renumbered). */
	tree: DecisionTree;
	steps: PruneStep[];
	/** Validation examples with a known class. */
	total: number;
	/** Correct validation predictions of the original tree. */
	initial: number;
	diagnostics: Diagnostic[];
}

/** Postorder ids of the internal nodes (children first, left to right). */
export function postorderInternal(tree: DecisionTree): number[] {
	const out: number[] = [];
	const visit = (id: number) => {
		const n = tree.nodes[id];
		for (const c of n.children) visit(c);
		if (!isLeaf(n)) out.push(id);
	};
	visit(0);
	return out;
}

/** Each node's most popular class, falling back to the nearest ancestor's. */
function popularLabels(tree: DecisionTree): (string | null)[] {
	const labels: (string | null)[] = [];
	for (const n of tree.nodes) {
		const own = n.counts && n.counts.some((c) => c > 0) ? n.label : null;
		labels.push(own ?? (n.parent !== null ? labels[n.parent] : n.label));
	}
	return labels;
}

/** Prediction with the subtrees below `cut` nodes replaced by their label. */
function predictCut(
	tree: DecisionTree,
	lookup: Map<string, number>,
	example: Example,
	cut: ReadonlySet<number>,
	labels: readonly (string | null)[]
): string | null {
	let node = tree.nodes[0];
	while (!isLeaf(node) && !cut.has(node.id)) {
		const j = node.attribute === null ? undefined : lookup.get(node.attribute);
		if (j === undefined) return labels[node.id];
		const value = example.values[j];
		const next = node.children.find((c) => matches(tree.nodes[c].condition!, value));
		if (next === undefined) return labels[node.id];
		node = tree.nodes[next];
	}
	return cut.has(node.id) ? labels[node.id] : node.label;
}

function correct(
	tree: DecisionTree,
	lookup: Map<string, number>,
	examples: readonly Example[],
	cut: ReadonlySet<number>,
	labels: readonly (string | null)[]
): number {
	return examples.filter((e) => predictCut(tree, lookup, e, cut, labels) === e.label).length;
}

/**
 * The tree with the subtrees at `pruned` (node ids) replaced by leaves with
 * each node's label (its most popular class when the tree is annotated).
 */
export function pruneNodes(tree: DecisionTree, pruned: Iterable<number>): DecisionTree {
	const cut = new Set(pruned);
	const labels = popularLabels(tree);
	const copy = (id: number): TreeSpec => {
		const n = tree.nodes[id];
		if (cut.has(id) || isLeaf(n)) {
			const spec: TreeSpec = { label: cut.has(id) ? labels[id] : n.label };
			if (n.counts) spec.counts = [...n.counts];
			if (n.rows) spec.rows = [...n.rows];
			return spec;
		}
		const spec = treeSpec(tree, id);
		spec.branches = n.children.map((c) => ({ condition: tree.nodes[c].condition!, node: copy(c) }));
		return spec;
	};
	return buildTree(copy(0), tree.classes);
}

/** Reduced-error pruning of `tree` on the validation examples, with its steps. */
export function reducedErrorPrune(
	tree: DecisionTree,
	data: Pick<Dataset, 'attributes' | 'classes' | 'training'>,
	validation: readonly Example[],
	training: readonly Example[] = data.training
): PruneResult {
	const diagnostics: Diagnostic[] = [];
	const original = annotateTree(tree, data, training);
	const labels = popularLabels(original);
	const lookup = new Map(data.attributes.map((a: Attribute, j) => [a.name, j]));
	const known = validation.filter((e) => e.label !== null);
	if (!known.length)
		diagnostics.push({
			severity: 'warning',
			message:
				'There are no validation examples with a class: nothing can be measured, so nothing is pruned.'
		});
	const cut = new Set<number>();
	const initial = correct(original, lookup, known, cut, labels);
	let current = initial;
	const steps: PruneStep[] = [];
	if (known.length)
		for (const id of postorderInternal(original)) {
			const trial = new Set(cut);
			trial.add(id);
			const after = correct(original, lookup, known, trial, labels);
			const before = current;
			const kept = after >= before;
			if (kept) {
				cut.add(id);
				current = after;
			}
			steps.push({ node: id, label: labels[id], before, after, kept, pruned: [...cut] });
		}
	return {
		original,
		tree: pruneNodes(original, cut),
		steps,
		total: known.length,
		initial,
		diagnostics
	};
}

/** Node ids inside the pruned subtrees (below a pruned node), for drawing. */
export function removedBelow(tree: DecisionTree, pruned: Iterable<number>): Set<number> {
	const cut = new Set(pruned);
	const removed = new Set<number>();
	for (const n of tree.nodes) {
		if (n.parent !== null && (cut.has(n.parent) || removed.has(n.parent))) removed.add(n.id);
	}
	return removed;
}
