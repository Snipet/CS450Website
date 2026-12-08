/**
 * Growing a decision tree top-down, greedily (Decision Trees, slides 15–20,
 * 44–48, 81), with a step trace: one step per node, in the order the
 * recursion visits them (preorder), so step i decides node i.
 *
 * ID3 (slide 44), `algorithm: 'id3'` (the default):
 *   ID3(examples, attributes):
 *   – all examples in one class: return a leaf with that class
 *   – no attributes left: return a leaf with the majority class
 *   – otherwise choose the attribute with the highest information gain
 *   – if even the best gain is 0, return a leaf with the majority class
 *   – one branch for each value of that attribute seen in the examples
 *     (values with no examples get no branch)
 *   – recurse on each branch, with that attribute removed
 *
 * Hunt's algorithm (slides 16, 19, 20), `algorithm: 'hunt'`: the same
 * recursion, but a multiway split makes a branch for every value of the
 * attribute; an empty branch becomes a leaf with the majority class of its
 * parent's records; and splitting goes on while some test separates the
 * records ("keep splitting until we can't split anymore"), even with gain 0.
 * Records with identical attribute values but different classes give a
 * leaf with their majority class (slide 19).
 *
 * Both: categorical attributes split multiway (or into two groups with
 * `nominal: 'binary'`) and are used at most once on a path when split
 * multiway; numeric attributes split at a threshold A ≤ v / A > v and may be
 * split again further down (as C4.5 and CART do, slide 45, 60).
 *
 * Defaults where the slides are silent (docs/ARCHITECTURE.md §3):
 * - Ties between attributes go to the attribute listed first (`data.order`),
 *   the rule slide 45 suggests; majority-class ties to the class listed first.
 * - Branches are in the order of the attribute's values (as declared, else by
 *   first appearance in the data); a threshold's ≤ branch comes first.
 * - Pre-pruning (slides 81–82): `maxDepth` (the root has depth 0; a node at
 *   that depth becomes a leaf), `minSplit` (a node with fewer examples is a
 *   leaf), `minLeaf` (every branch needs that many examples), `minGain` (a
 *   split needs at least that gain, measured at the node).
 * - A random feature subset (Ensemble Methods, slide 41): at each node,
 *   `featureSubset` attributes are drawn at random from those not yet used;
 *   when none of them can split the examples, more are drawn until one can.
 *   `topK` picks one of the k best splits at random (Ensemble Methods,
 *   slide 15); with ID3, only among the splits with a gain above 0 (a split
 *   that gains nothing would end the branch as a leaf).
 */
import type { Diagnostic } from '../diagnostics';
import { classCounts, majority } from './dataset';
import { impurity } from './impurity';
import { sampleWithoutReplacement } from './random';
import {
	type Candidate,
	type Criterion,
	type NominalSplit,
	SCORE_EPS,
	type Split,
	type SplitOptions,
	type ThresholdMode,
	bestCandidate,
	evaluateSplits,
	score
} from './split';
import type { ImpurityMeasure } from './impurity';
import type { Condition, Dataset, DecisionTree, Example, TreeNode } from './types';

export type TreeAlgorithm = 'id3' | 'hunt';

/** Why a node became a leaf. */
export type LeafReason =
	| 'pure'
	| 'empty'
	| 'no-attributes'
	| 'identical'
	| 'zero-gain'
	| 'max-depth'
	| 'min-split'
	| 'min-gain'
	| 'min-leaf'
	| 'max-nodes'
	| 'chosen';

/** The default cap on the number of nodes. */
export const MAX_TREE_NODES = 2000;

/** What a hand-picked split sees at a node. */
export interface ChoiceContext {
	node: number;
	depth: number;
	/** Conditions from the root to this node. */
	path: { attribute: string; condition: Condition }[];
	candidates: readonly Candidate[];
	/** Index of the best candidate, or null. */
	best: number | null;
}

export interface LearnOptions {
	algorithm?: TreeAlgorithm;
	measure?: ImpurityMeasure;
	criterion?: Criterion;
	nominal?: NominalSplit;
	thresholds?: ThresholdMode;
	maxDepth?: number;
	minSplit?: number;
	minLeaf?: number;
	minGain?: number;
	/** Training rows to learn from (indices into `examples`; may repeat). Default: all. */
	rows?: readonly number[];
	/** One weight per entry of `rows` (default 1). */
	weights?: readonly number[];
	/** Candidate attributes in tie order (default `data.order`). */
	attributes?: readonly number[];
	/** Number of attributes drawn at random at each node (random forests). */
	featureSubset?: number;
	/** Choose uniformly among the k best splits. */
	topK?: number;
	/** Random numbers in [0, 1) for `featureSubset` and `topK` (default Math.random). */
	random?: () => number;
	/**
	 * Picks the split at a node by hand: a split from the candidates (its
	 * `best`, a `positions` or `groupings` entry), 'leaf', or null for the
	 * algorithm's own choice.
	 */
	choose?: (context: ChoiceContext) => Split | 'leaf' | null;
	/** Nodes at most (default MAX_TREE_NODES); further nodes become leaves. */
	maxNodes?: number;
	/** The examples rows index (default `data.training`). */
	examples?: readonly Example[];
	/**
	 * Numeric attributes: keep only the best threshold of each attribute in
	 * the step trace (no `positions` or `sorted` table). The tree is the
	 * same; for forests and views that only draw the tree.
	 */
	lean?: boolean;
}

export interface BuildStep {
	/** The node decided at this step (equals the step index). */
	node: number;
	kind: 'split' | 'leaf';
	/** Why the node is a leaf (null for splits). */
	reason: LeafReason | null;
	depth: number;
	/** Row entries at the node: indices into the examples (may repeat). */
	rows: number[];
	counts: number[];
	impurity: number;
	/** Attributes not yet used on the path to this node. */
	available: number[];
	/** Attributes evaluated (the random subset, or all available). */
	considered: number[];
	/** One candidate per considered attribute (empty when the node stopped before evaluating). */
	candidates: Candidate[];
	/** Index of the best candidate by the criterion, or null. */
	best: number | null;
	/** Candidates tied with the best. */
	ties: number[];
	/** The split made (null for leaves). */
	split: Split | null;
	/** Whether the split (or leaf) was picked by hand. */
	manual: boolean;
}

export interface LearnResult {
	tree: DecisionTree;
	steps: BuildStep[];
	diagnostics: Diagnostic[];
	/** The options used, with defaults filled in. */
	settings: Required<
		Pick<
			LearnOptions,
			| 'algorithm'
			| 'measure'
			| 'criterion'
			| 'nominal'
			| 'thresholds'
			| 'maxDepth'
			| 'minSplit'
			| 'minLeaf'
			| 'minGain'
			| 'maxNodes'
		>
	>;
}

interface Item {
	entries: number[];
	parent: number | null;
	condition: Condition | null;
	depth: number;
	used: Set<number>;
	parentLabel: string | null;
	path: { attribute: string; condition: Condition }[];
}

/** Learns a tree from the training examples, with its step trace. */
export function learnTree(data: Dataset, options: LearnOptions = {}): LearnResult {
	const algorithm = options.algorithm ?? 'id3';
	const settings: LearnResult['settings'] = {
		algorithm,
		measure: options.measure ?? 'entropy',
		criterion: options.criterion ?? 'gain',
		nominal: options.nominal ?? 'multiway',
		thresholds: options.thresholds ?? 'all',
		maxDepth: options.maxDepth ?? Infinity,
		minSplit: Math.max(2, options.minSplit ?? 2),
		minLeaf: Math.max(1, options.minLeaf ?? 1),
		minGain: Math.max(0, options.minGain ?? 0),
		maxNodes: Math.max(1, options.maxNodes ?? MAX_TREE_NODES)
	};
	const examples = options.examples ?? data.training;
	const random = options.random ?? Math.random;
	const splitOptions: SplitOptions = {
		measure: settings.measure,
		criterion: settings.criterion,
		nominal: settings.nominal,
		thresholds: settings.thresholds,
		emptyBranches: algorithm === 'hunt',
		minLeaf: settings.minLeaf,
		lean: options.lean ?? false
	};
	const allRows = options.rows ? [...options.rows] : examples.map((_, i) => i);
	const allWeights = options.weights;
	const attributes = options.attributes ? [...options.attributes] : [...data.order];
	const diagnostics: Diagnostic[] = [];

	const nodes: TreeNode[] = [];
	const steps: BuildStep[] = [];
	const stack: Item[] = [
		{
			entries: allRows.map((_, i) => i),
			parent: null,
			condition: null,
			depth: 0,
			used: new Set(),
			parentLabel: null,
			path: []
		}
	];
	let capped = false;

	while (stack.length) {
		const item = stack.pop()!;
		const id = nodes.length;
		const rows = item.entries.map((i) => allRows[i]);
		const weights = allWeights ? item.entries.map((i) => allWeights[i]) : undefined;
		const counts = classCounts(
			data.classes,
			rows.map((r) => examples[r]),
			weights
		);
		const nodeLabel = majority(data.classes, counts);
		const node: TreeNode = {
			id,
			parent: item.parent,
			depth: item.depth,
			condition: item.condition,
			attribute: null,
			children: [],
			label: rows.length ? nodeLabel : item.parentLabel,
			counts,
			rows
		};
		nodes.push(node);
		if (item.parent !== null) nodes[item.parent].children.push(id);
		const available = attributes.filter((a) => !item.used.has(a));
		const step: BuildStep = {
			node: id,
			kind: 'leaf',
			reason: null,
			depth: item.depth,
			rows,
			counts,
			impurity: impurity(settings.measure, counts),
			available,
			considered: [],
			candidates: [],
			best: null,
			ties: [],
			split: null,
			manual: false
		};
		steps.push(step);
		const leaf = (reason: LeafReason) => {
			step.kind = 'leaf';
			step.reason = reason;
		};

		if (rows.length === 0) {
			leaf('empty');
			continue;
		}
		if (counts.filter((c) => c > 0).length <= 1) {
			leaf('pure');
			continue;
		}
		if (item.depth >= settings.maxDepth) {
			leaf('max-depth');
			continue;
		}
		if (rows.length < settings.minSplit) {
			leaf('min-split');
			continue;
		}
		if (available.length === 0) {
			leaf('no-attributes');
			continue;
		}

		// Evaluate the attributes (all of them, or a random subset).
		let considered = available;
		let candidates: Candidate[];
		if (options.featureSubset && options.featureSubset < available.length) {
			const order = sampleWithoutReplacement(available, available.length, random);
			const m = Math.max(1, Math.floor(options.featureSubset));
			considered = order.slice(0, m);
			candidates = evaluateSplits(data, rows, considered, splitOptions, weights, examples);
			let next = m;
			while (!candidates.some((c) => c.best) && next < order.length) {
				considered = [...considered, order[next]];
				candidates.push(
					...evaluateSplits(data, rows, [order[next]], splitOptions, weights, examples)
				);
				next++;
			}
		} else {
			candidates = evaluateSplits(data, rows, considered, splitOptions, weights, examples);
		}
		step.considered = considered;
		step.candidates = candidates;
		const { best, ties } = bestCandidate(candidates, settings.criterion);
		step.best = best;
		step.ties = ties;

		let chosen: Split;
		const picked = options.choose?.({
			node: id,
			depth: item.depth,
			path: item.path,
			candidates,
			best
		});
		if (picked === 'leaf') {
			step.manual = true;
			leaf('chosen');
			continue;
		}
		if (picked) {
			step.manual = true;
			chosen = picked;
		} else {
			if (candidates.every((c) => !c.best && c.reason === 'one-value')) {
				leaf('identical');
				continue;
			}
			if (best === null) {
				leaf('min-leaf');
				continue;
			}
			chosen = candidates[best].best!;
			if (options.topK && options.topK > 1) {
				// ID3 stops at gain 0, so with a positive best gain only splits that gain are ranked.
				const gains = (s: Split) => algorithm !== 'id3' || s.gain > SCORE_EPS;
				const ranked = candidates
					.filter((c) => c.best && (chosen.gain <= SCORE_EPS || gains(c.best)))
					.map((c) => c.best!)
					.sort((a, b) => score(b, settings.criterion) - score(a, settings.criterion));
				const k = Math.min(Math.floor(options.topK), ranked.length);
				chosen = ranked[Math.min(k - 1, Math.floor(random() * k))];
			}
			if (algorithm === 'id3' && chosen.gain <= SCORE_EPS) {
				leaf('zero-gain');
				continue;
			}
			if (settings.minGain > 0 && chosen.gain < settings.minGain - SCORE_EPS) {
				leaf('min-gain');
				continue;
			}
		}
		const parts = chosen.parts;
		if (nodes.length + stack.length + parts.length > settings.maxNodes) {
			if (!capped) {
				diagnostics.push({
					severity: 'warning',
					message: `The tree reached ${settings.maxNodes.toLocaleString('en-US')} nodes; the remaining nodes are leaves.`
				});
				capped = true;
			}
			leaf('max-nodes');
			continue;
		}

		step.kind = 'split';
		step.split = chosen;
		const attr = data.attributes[chosen.attribute];
		node.attribute = attr.name;
		const used = new Set(item.used);
		if (chosen.kind === 'value') used.add(chosen.attribute);
		const childItems: Item[] = parts.map((p) => {
			const entries = p.entries.map((k) => item.entries[k]);
			return {
				entries,
				parent: id,
				condition: p.condition,
				depth: item.depth + 1,
				used,
				parentLabel: nodeLabel,
				path: [...item.path, { attribute: attr.name, condition: p.condition }]
			};
		});
		for (let k = childItems.length - 1; k >= 0; k--) stack.push(childItems[k]);
	}

	return { tree: { nodes, classes: [...data.classes] }, steps, diagnostics, settings };
}

/** The sentence-ready name of a leaf reason. */
export const LEAF_REASON_TEXT: Record<LeafReason, string> = {
	pure: 'all examples in one class',
	empty: 'no examples (empty branch)',
	'no-attributes': 'no attributes left',
	identical: 'identical attribute values',
	'zero-gain': 'best gain is 0',
	'max-depth': 'depth limit',
	'min-split': 'too few examples to split',
	'min-gain': 'gain below the minimum',
	'min-leaf': 'every split leaves a branch too small',
	'max-nodes': 'node limit',
	chosen: 'made a leaf by hand'
};

/**
 * The nodes shown after step `step`: `decided` nodes (0…step) and `pending`
 * nodes (children of decided splits not decided yet, drawn as "?").
 */
export function nodesAtStep(
	result: LearnResult,
	step: number
): { decided: number[]; pending: number[] } {
	const last = Math.min(step, result.steps.length - 1);
	const decided: number[] = [];
	const pending: number[] = [];
	for (const n of result.tree.nodes) {
		if (n.id <= last) decided.push(n.id);
		else if (n.parent !== null && n.parent <= last) pending.push(n.id);
	}
	return { decided, pending };
}
