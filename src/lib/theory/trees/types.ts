/**
 * Data sets and decision trees (Decision Trees deck). A data set is a table
 * of examples: one value per attribute plus a class label. A tree tests one
 * attribute at each internal node and gives a class at each leaf.
 */

/**
 * How an attribute is split: categorical attributes by value (one branch per
 * value, or two groups of values), numeric attributes at a threshold
 * (A ≤ v or A > v, slide 24).
 */
export type AttributeKind = 'categorical' | 'numeric';

export interface Attribute {
	/** Column header, e.g. "Home Owner". */
	name: string;
	kind: AttributeKind;
	/** Categorical: the values in order (as declared, else by first appearance). */
	values: string[];
	/** Numeric: a unit written after the numbers ("K" for 125K); '' for none. */
	unit: string;
}

/** A cell: a categorical value, a number, or null for "?" (unknown). */
export type Value = string | number | null;

export interface Example {
	/** Row name: the id column (Tid, Name), else the row number. */
	id: string;
	/** One value per attribute, in attribute order. */
	values: Value[];
	/** The class, or null when unknown ("?", a record to classify). */
	label: string | null;
	/** 1-based line of the row in the data text, when parsed. */
	line?: number;
}

export interface Dataset {
	attributes: Attribute[];
	/** Name of the class column, e.g. "Play?". */
	className: string;
	/** Class values in order: ties go to the first (§ defaults). */
	classes: string[];
	/** Name of the id column, or null (rows are numbered). */
	idName: string | null;
	/** Attribute indices in the order used for gain tables and ties. */
	order: number[];
	training: Example[];
	validation: Example[];
	test: Example[];
}

/** The condition on a tree edge. */
export type Condition =
	{ op: 'in'; values: string[] } | { op: '<' | '<=' | '>' | '>='; value: number };

export type ComparisonOp = '<' | '<=' | '>' | '>=';

export interface TreeNode {
	/** Index in `DecisionTree.nodes`; the root is 0. */
	id: number;
	parent: number | null;
	depth: number;
	/** Condition on the edge from the parent (null at the root). */
	condition: Condition | null;
	/** Attribute tested at an internal node (by name); null at a leaf. */
	attribute: string | null;
	/** Child ids, left to right (branch order). */
	children: number[];
	/**
	 * A leaf's class; at an internal node, the majority class of the training
	 * examples that reach it (used when no branch matches, slide 45), or null
	 * when not known.
	 */
	label: string | null;
	/**
	 * Class counts (in `classes` order) of the training examples that reach
	 * the node, when known (learned trees; trees annotated with a data set).
	 */
	counts?: number[];
	/** Indices into the training rows that reach the node, when known. */
	rows?: number[];
}

export interface DecisionTree {
	/** Nodes in preorder (root first, each subtree left to right). */
	nodes: TreeNode[];
	/** Class values, for `counts`. */
	classes: string[];
}
