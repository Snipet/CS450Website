/**
 * The Classify view: the record being classified (one value text per
 * attribute) and the walk from the root to a leaf, in the frames of
 * Decision Trees slides 8–13: start at the root; at each internal node read
 * the record's value, then follow the matching branch; reach the leaf.
 */
import {
	type Attribute,
	type Dataset,
	type DecisionTree,
	type Example,
	type Value,
	classify,
	isLeaf,
	valueText
} from '$lib/theory/trees';

/** A record's values as text, one per attribute ("80K", "Married", "?"). */
export function recordText(
	example: Pick<Example, 'values'>,
	attributes: readonly Attribute[]
): string[] {
	return attributes.map((a, j) => valueText(a, example.values[j] ?? null));
}

const NUMBER = /^\s*([+\-−]?(?:\d+(?:\.\d*)?|\.\d+))\s*([A-Za-z%]{0,3})\s*$/;

/** Values from text: numbers for numeric attributes (unit optional), null for "?" or unreadable. */
export function recordValues(record: readonly string[], attributes: readonly Attribute[]): Value[] {
	return attributes.map((a, j) => {
		const t = (record[j] ?? '').trim();
		if (!t || t === '?') return null;
		if (a.kind === 'numeric') {
			const m = NUMBER.exec(t);
			return m ? Number(m[1].replace('−', '-')) : null;
		}
		return t;
	});
}

/** The record to start with: the first test record, else the first validation or training example. */
export function defaultRecord(data: Dataset): string[] {
	const first = data.test[0] ?? data.validation[0] ?? data.training[0];
	return first ? recordText(first, data.attributes) : data.attributes.map(() => '?');
}

/** Whether a record fits the attributes (one readable value per attribute). */
export function fitsRecord(record: readonly string[], attributes: readonly Attribute[]): boolean {
	if (record.length !== attributes.length) return false;
	return attributes.every((a, j) => {
		const t = record[j];
		if (t === '?') return true;
		return a.kind === 'numeric' ? NUMBER.test(t) : a.values.includes(t);
	});
}

export type WalkKind = 'start' | 'read' | 'follow' | 'leaf' | 'no-branch' | 'unknown-attribute';

export interface WalkStep {
	kind: WalkKind;
	/** The node the step is at (for 'follow', the node reached). */
	node: number;
	/** 'read' and 'follow': the node whose attribute is tested. */
	from?: number;
	/** The attribute tested and the record's value, as written. */
	attribute?: string;
	value?: string;
}

/**
 * The walk as steps: start, then read and follow at each internal node on
 * the path, then the leaf (or where no branch matched). Slides 8–13 show
 * these six frames for Model #1 and the slide 8 record.
 */
export function walkSteps(
	tree: DecisionTree,
	attributes: readonly Attribute[],
	values: readonly Value[]
): WalkStep[] {
	const c = classify(tree, attributes, { values: [...values] });
	const steps: WalkStep[] = [{ kind: 'start', node: 0 }];
	const text = (name: string | null) => {
		const j = attributes.findIndex((a) => a.name === name);
		return j < 0 ? '?' : valueText(attributes[j], values[j] ?? null);
	};
	for (let i = 0; i < c.path.length; i++) {
		const id = c.path[i];
		const node = tree.nodes[id];
		if (isLeaf(node)) {
			steps.push({ kind: 'leaf', node: id });
			break;
		}
		const attribute = node.attribute ?? '?';
		if (c.stop === 'unknown-attribute' && i === c.path.length - 1) {
			steps.push({ kind: 'unknown-attribute', node: id, attribute });
			break;
		}
		steps.push({ kind: 'read', node: id, from: id, attribute, value: text(node.attribute) });
		if (i === c.path.length - 1) {
			steps.push({ kind: 'no-branch', node: id, attribute, value: text(node.attribute) });
			break;
		}
		steps.push({
			kind: 'follow',
			node: c.path[i + 1],
			from: id,
			attribute,
			value: text(node.attribute)
		});
	}
	return steps;
}

/** What the tree shows at a walk step: nodes and edges walked so far, and the current node. */
export function walkAt(
	steps: readonly WalkStep[],
	index: number
): { visited: number[]; edges: number[]; current: number; attribute: string | null } {
	const last = Math.max(0, Math.min(index, steps.length - 1));
	const visited = [0];
	const edges: number[] = [];
	for (let i = 1; i <= last; i++) {
		const s = steps[i];
		if (s.kind === 'follow') {
			visited.push(s.node);
			edges.push(s.node);
		}
	}
	const s = steps[last];
	return {
		visited,
		edges,
		current: s.node,
		attribute: s.kind === 'read' || s.kind === 'no-branch' ? (s.attribute ?? null) : null
	};
}
