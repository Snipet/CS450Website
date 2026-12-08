/**
 * Decision trees: building them from nested specs, applying them to a record
 * (slides 8–13), their rules (slide 59), size, error rates (slides 62–64,
 * 75–78), and the training examples that reach each node.
 *
 * Node types (slide 14): the root has no incoming edge; an internal node has
 * one incoming edge and two or more outgoing edges; a leaf (terminal node)
 * has one incoming edge, no outgoing edges, and a class label. A tree that
 * is a single leaf has a root that is also a leaf.
 *
 * Applying a tree (slides 8–13, 45): start at the root, follow the branch
 * whose condition the record's value satisfies, and return the class of the
 * leaf reached. When no branch matches (a value the tree never saw), return
 * the majority class at that node (slide 45), or no class when the node's
 * training examples are not known.
 */
import { classCounts, majority, numberText, valueText } from './dataset';
import { type ImpurityMeasure, impurity } from './impurity';
import type {
	Attribute,
	Condition,
	Dataset,
	DecisionTree,
	Example,
	TreeNode,
	Value
} from './types';

/** A tree as nested nodes (what `buildTree` takes and `treeSpec` returns). */
export interface TreeSpec {
	/** Attribute tested at an internal node. */
	attribute?: string | null;
	/** A leaf's class, or the majority class at an internal node. */
	label?: string | null;
	branches?: { condition: Condition; node: TreeSpec }[];
	counts?: number[];
	rows?: number[];
}

/** Numbers the nodes of a nested tree in preorder. */
export function buildTree(spec: TreeSpec, classes: readonly string[]): DecisionTree {
	const nodes: TreeNode[] = [];
	const stack: {
		spec: TreeSpec;
		parent: number | null;
		condition: Condition | null;
		depth: number;
	}[] = [{ spec, parent: null, condition: null, depth: 0 }];
	while (stack.length) {
		const item = stack.pop()!;
		const id = nodes.length;
		const branches = item.spec.branches ?? [];
		const node: TreeNode = {
			id,
			parent: item.parent,
			depth: item.depth,
			condition: item.condition,
			attribute: branches.length ? (item.spec.attribute ?? null) : null,
			children: [],
			label: item.spec.label ?? null
		};
		if (item.spec.counts) node.counts = [...item.spec.counts];
		if (item.spec.rows) node.rows = [...item.spec.rows];
		nodes.push(node);
		if (item.parent !== null) nodes[item.parent].children.push(id);
		for (let b = branches.length - 1; b >= 0; b--) {
			stack.push({
				spec: branches[b].node,
				parent: id,
				condition: branches[b].condition,
				depth: item.depth + 1
			});
		}
	}
	return { nodes, classes: [...classes] };
}

/** The subtree at `id` as a nested spec. */
export function treeSpec(tree: DecisionTree, id = 0): TreeSpec {
	const n = tree.nodes[id];
	const spec: TreeSpec = { label: n.label };
	if (n.counts) spec.counts = [...n.counts];
	if (n.rows) spec.rows = [...n.rows];
	if (n.children.length) {
		spec.attribute = n.attribute;
		spec.branches = n.children.map((c) => ({
			condition: tree.nodes[c].condition!,
			node: treeSpec(tree, c)
		}));
	}
	return spec;
}

export const isLeaf = (node: TreeNode): boolean => node.children.length === 0;

/** "Root", "Internal", or "Leaf" (slide 14). */
export function nodeType(node: TreeNode): 'root' | 'internal' | 'leaf' {
	if (node.parent === null) return 'root';
	return isLeaf(node) ? 'leaf' : 'internal';
}

export interface TreeFacts {
	nodes: number;
	/** Nodes with children (the root included when it has children). */
	internal: number;
	leaves: number;
	/** Edges on the longest root-to-leaf path. */
	depth: number;
	/** Distinct attributes tested. */
	attributes: string[];
}

export function treeFacts(tree: DecisionTree): TreeFacts {
	const attributes: string[] = [];
	let leaves = 0;
	let depth = 0;
	for (const n of tree.nodes) {
		if (isLeaf(n)) {
			leaves++;
			depth = Math.max(depth, n.depth);
		} else if (n.attribute !== null && !attributes.includes(n.attribute))
			attributes.push(n.attribute);
	}
	return {
		nodes: tree.nodes.length,
		internal: tree.nodes.length - leaves,
		leaves,
		depth,
		attributes
	};
}

const OP_TEXT = { '<': '<', '<=': '<=', '>': '>', '>=': '>=' } as const;

/**
 * A condition as written on an edge: the value ("Sunny"), a group
 * ("Single, Divorced"), or a comparison with the attribute's unit ("<= 97.5K",
 * slides 24 and 41 write <= and >).
 */
export function conditionText(condition: Condition, attribute?: Attribute): string {
	if (condition.op === 'in') return condition.values.join(', ');
	return `${OP_TEXT[condition.op]} ${numberText(condition.value)}${attribute?.unit ?? ''}`;
}

const TRUE_WORDS = ['yes', 't', 'true'];
const FALSE_WORDS = ['no', 'f', 'false'];

/** true for Yes / T / true, false for No / F / false (any case), else null. */
export function truthOf(text: string): boolean | null {
	const w = text.toLowerCase();
	return TRUE_WORDS.includes(w) ? true : FALSE_WORDS.includes(w) ? false : null;
}

/**
 * Whether two categorical values are the same: equal text, or the same truth
 * value written two ways (a tree drawn with No/Yes branches on T/F data, as
 * the restaurant example of Machine Learning slides 14–15 is).
 */
export function sameValue(a: string, b: string): boolean {
	if (a === b) return true;
	const t = truthOf(a);
	return t !== null && t === truthOf(b);
}

/** Whether a value satisfies a condition (a null value satisfies none). */
export function matches(condition: Condition, value: Value): boolean {
	if (value === null) return false;
	if (condition.op === 'in') {
		const text = String(value);
		return condition.values.some((v) => sameValue(v, text));
	}
	if (typeof value !== 'number') return false;
	switch (condition.op) {
		case '<':
			return value < condition.value;
		case '<=':
			return value <= condition.value;
		case '>':
			return value > condition.value;
		case '>=':
			return value >= condition.value;
	}
}

function attributeLookup(attributes: readonly Attribute[]): Map<string, number> {
	return new Map(attributes.map((a, j) => [a.name, j]));
}

export type ClassifyStop = 'leaf' | 'no-branch' | 'unknown-attribute';

export interface Classification {
	/** The predicted class, or null when the tree gives none. */
	label: string | null;
	/** Node ids from the root to where it stopped. */
	path: number[];
	/** 'leaf': reached a leaf; 'no-branch': the value matches no branch (majority at the node, slide 45). */
	stop: ClassifyStop;
}

/** Applies the tree to an example (slides 8–13). */
export function classify(
	tree: DecisionTree,
	attributes: readonly Attribute[],
	example: Pick<Example, 'values'>,
	lookup: Map<string, number> = attributeLookup(attributes)
): Classification {
	const path = [0];
	let node = tree.nodes[0];
	while (!isLeaf(node)) {
		const j = node.attribute === null ? undefined : lookup.get(node.attribute);
		if (j === undefined) return { label: node.label, path, stop: 'unknown-attribute' };
		const value = example.values[j];
		const next = node.children.find((c) => matches(tree.nodes[c].condition!, value));
		if (next === undefined) return { label: node.label, path, stop: 'no-branch' };
		node = tree.nodes[next];
		path.push(next);
	}
	return { label: node.label, path, stop: 'leaf' };
}

/** The predicted class of an example. */
export function predict(
	tree: DecisionTree,
	attributes: readonly Attribute[],
	example: Pick<Example, 'values'>
): string | null {
	return classify(tree, attributes, example).label;
}

/**
 * The tree with every node's `counts`, `rows` and (internal nodes) majority
 * `label` from the examples that reach it. An example whose value matches no
 * branch stays at that node. Leaf labels are kept; a leaf without one gets
 * the majority class.
 */
export function annotateTree(
	tree: DecisionTree,
	data: Pick<Dataset, 'attributes' | 'classes'>,
	examples: readonly Example[]
): DecisionTree {
	const lookup = attributeLookup(data.attributes);
	const rows: number[][] = tree.nodes.map(() => []);
	examples.forEach((e, i) => {
		for (const id of classify(tree, data.attributes, e, lookup).path) rows[id].push(i);
	});
	const nodes = tree.nodes.map((n) => {
		const reach = rows[n.id].map((i) => examples[i]);
		const counts = classCounts(data.classes, reach);
		const label = isLeaf(n)
			? (n.label ?? majority(data.classes, counts))
			: majority(data.classes, counts);
		return { ...n, children: [...n.children], counts, rows: rows[n.id], label };
	});
	return { nodes, classes: [...data.classes] };
}

export interface ErrorCount {
	/** Examples with a known class. */
	total: number;
	/** Examples whose predicted class differs from their class. */
	wrong: Example[];
	/** wrong / total (0 when total is 0). */
	rate: number;
}

/**
 * Error rate (1/n) Σ I(y_i ≠ ŷ_i) over the examples with a known class
 * (slide 62). An example the tree gives no class counts as an error.
 */
export function errorRate(
	tree: DecisionTree,
	attributes: readonly Attribute[],
	examples: readonly Example[]
): ErrorCount {
	const lookup = attributeLookup(attributes);
	const known = examples.filter((e) => e.label !== null);
	const wrong = known.filter((e) => classify(tree, attributes, e, lookup).label !== e.label);
	return { total: known.length, wrong, rate: known.length ? wrong.length / known.length : 0 };
}

/**
 * Confusion matrix (slide 63): `matrix[a][p]` counts the examples of actual
 * class `classes[a]` predicted as `classes[p]`; `unclassified` counts those
 * the tree gives no class (or a class not in `classes`).
 */
export function confusionMatrix(
	tree: DecisionTree,
	data: Pick<Dataset, 'attributes' | 'classes'>,
	examples: readonly Example[]
): { matrix: number[][]; unclassified: number } {
	const lookup = attributeLookup(data.attributes);
	const matrix = data.classes.map(() => data.classes.map(() => 0));
	let unclassified = 0;
	for (const e of examples) {
		if (e.label === null) continue;
		const a = data.classes.indexOf(e.label);
		const p = data.classes.indexOf(classify(tree, data.attributes, e, lookup).label ?? '');
		if (a < 0) continue;
		if (p < 0) unclassified++;
		else matrix[a][p]++;
	}
	return { matrix, unclassified };
}

export interface RuleCondition {
	attribute: string;
	condition: Condition;
}

export interface Rule {
	/** The leaf the rule ends at. */
	leaf: number;
	conditions: RuleCondition[];
	label: string | null;
}

/** One rule per root-to-leaf path, leaves left to right (slide 59). */
export function treeRules(tree: DecisionTree): Rule[] {
	const rules: Rule[] = [];
	for (const n of tree.nodes) {
		if (!isLeaf(n)) continue;
		const conditions: RuleCondition[] = [];
		let at = n;
		while (at.parent !== null) {
			const parent = tree.nodes[at.parent];
			conditions.unshift({ attribute: parent.attribute ?? '?', condition: at.condition! });
			at = parent;
		}
		rules.push({ leaf: n.id, conditions, label: n.label });
	}
	return rules;
}

/** The truth value a value of a two-valued yes/no attribute stands for, or null. */
function booleanValue(attribute: Attribute | undefined, value: string): boolean | null {
	if (!attribute || attribute.kind !== 'categorical' || attribute.values.length !== 2) return null;
	const truths = attribute.values.map(truthOf);
	if (!truths.includes(true) || !truths.includes(false)) return null;
	return truthOf(value);
}

/** "Outlook = Sunny", "Marital Status in {Single, Divorced}", "Annual Income <= 97.5K", "Not Gives Birth". */
export function ruleConditionText(c: RuleCondition, attribute?: Attribute): string {
	const cond = c.condition;
	if (cond.op !== 'in') return `${c.attribute} ${conditionText(cond, attribute)}`;
	if (cond.values.length === 1) {
		const truth = booleanValue(attribute, cond.values[0]);
		if (truth !== null) return truth ? c.attribute : `Not ${c.attribute}`;
		return `${c.attribute} = ${cond.values[0]}`;
	}
	return `${c.attribute} in {${cond.values.join(', ')}}`;
}

/**
 * A rule as slide 59 writes it: "If 4 legged And Gives Birth Then Yes".
 * Yes/no attributes are written by name ("Not Gives Birth"); others as
 * "Outlook = Sunny". A rule of a single-leaf tree is "Then No".
 */
export function ruleText(rule: Rule, attributes: readonly Attribute[] = []): string {
	const byName = new Map(attributes.map((a) => [a.name, a]));
	const label = rule.label ?? '?';
	if (!rule.conditions.length) return `Then ${label}`;
	const parts = rule.conditions.map((c) => ruleConditionText(c, byName.get(c.attribute)));
	return `If ${parts.join(' And ')} Then ${label}`;
}

/** The value an example has for an attribute, as written. */
export function exampleValueText(
	attributes: readonly Attribute[],
	example: Pick<Example, 'values'>,
	name: string
): string {
	const j = attributes.findIndex((a) => a.name === name);
	return j < 0 ? '?' : valueText(attributes[j], example.values[j]);
}

/**
 * Impurity-based feature importance (Ensemble Methods, slide 44, for one
 * tree): Σ over the nodes testing an attribute of (N_t/N)·(I(t) − Σ_c
 * (N_c/N_t) I(c)), normalized to sum to 1. Needs `counts` on the nodes.
 */
export function featureImportance(
	tree: DecisionTree,
	measure: ImpurityMeasure
): Map<string, number> {
	const total = (n: TreeNode) => (n.counts ?? []).reduce((s, c) => s + c, 0);
	const rootN = total(tree.nodes[0]);
	const scores = new Map<string, number>();
	if (rootN <= 0) return scores;
	for (const n of tree.nodes) {
		if (isLeaf(n) || n.attribute === null || !n.counts) continue;
		const nt = total(n);
		if (nt <= 0) continue;
		let children = 0;
		for (const c of n.children) {
			const child = tree.nodes[c];
			children += (total(child) / nt) * impurity(measure, child.counts ?? []);
		}
		const decrease = (nt / rootN) * (impurity(measure, n.counts) - children);
		scores.set(n.attribute, (scores.get(n.attribute) ?? 0) + Math.max(0, decrease));
	}
	const sum = [...scores.values()].reduce((s, x) => s + x, 0);
	if (sum > 0) for (const [k, v] of scores) scores.set(k, v / sum);
	return scores;
}
