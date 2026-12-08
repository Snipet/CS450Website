/**
 * Layout of a decision tree drawing (as the slides draw them: internal nodes
 * as ovals with the attribute, leaves as boxes with the class, edge labels
 * on the branches). The whole tree is laid out once, so positions stay put
 * while a build is stepped through; `visible` picks what is drawn.
 */
import { layoutTree } from '$lib/components/search/tree-layout';
import {
	type Attribute,
	type DecisionTree,
	conditionText,
	countsText,
	isLeaf
} from '$lib/theory/trees';

export const NODE_H = 28;
export const NODE_H_COUNTS = 44;
export const V_GAP = 60;
export const H_GAP = 18;

/** Rough text widths (px) of the drawing's fonts. */
export const textWidth = (text: string, size = 13): number => Math.ceil(text.length * size * 0.58);

export interface SceneNode {
	id: number;
	x: number;
	y: number;
	w: number;
	h: number;
	kind: 'internal' | 'leaf';
	/** Attribute (internal) or class (leaf). */
	label: string;
	/** Class counts line, when shown. */
	sub: string | null;
	/** Class index of a leaf's label (-1 when not a class). */
	classIndex: number;
}

export interface SceneEdge {
	parent: number;
	child: number;
	x1: number;
	y1: number;
	x2: number;
	y2: number;
	/** Label position and width. */
	lx: number;
	ly: number;
	lw: number;
	label: string;
}

export interface TreeScene {
	nodes: SceneNode[];
	edges: SceneEdge[];
	byId: Map<number, SceneNode>;
	width: number;
	height: number;
}

export interface SceneOptions {
	/** Show class counts under each node. */
	counts?: boolean;
	/** Padding around the drawing. */
	pad?: number;
}

/** Positions of every node and edge of the tree. */
export function treeScene(
	tree: DecisionTree,
	attributes: readonly Attribute[],
	options: SceneOptions = {}
): TreeScene {
	const pad = options.pad ?? 12;
	const showCounts = options.counts ?? false;
	const h = showCounts ? NODE_H_COUNTS : NODE_H;
	const byName = new Map(attributes.map((a) => [a.name, a]));
	const labels = tree.nodes.map((n) => (isLeaf(n) ? (n.label ?? '?') : (n.attribute ?? '?')));
	const subs = tree.nodes.map((n) =>
		showCounts && n.counts ? countsText(tree.classes, n.counts) : null
	);
	const edgeLabels = tree.nodes.map((n) => {
		if (n.parent === null || !n.condition) return '';
		const attr = byName.get(tree.nodes[n.parent].attribute ?? '');
		return conditionText(n.condition, attr);
	});
	const nodeW = tree.nodes.map((n, i) =>
		Math.max(
			isLeaf(n) ? 44 : 64,
			textWidth(labels[i], 13) + (isLeaf(n) ? 22 : 30),
			subs[i] ? textWidth(subs[i]!, 11) + 16 : 0
		)
	);
	const layoutW = tree.nodes.map((_, i) => Math.max(nodeW[i], textWidth(edgeLabels[i], 12) + 14));
	const layout = layoutTree(
		tree.nodes.map((n) => ({ id: n.id, parent: n.parent })),
		0,
		{ width: (id) => layoutW[id], hGap: H_GAP, vGap: V_GAP, levelHeight: h }
	);
	const nodes: SceneNode[] = tree.nodes.map((n, i) => {
		const p = layout.pos.get(n.id) ?? { x: 0, y: 0 };
		return {
			id: n.id,
			x: p.x + pad,
			y: p.y + pad,
			w: nodeW[i],
			h,
			kind: isLeaf(n) ? 'leaf' : 'internal',
			label: labels[i],
			sub: subs[i],
			classIndex: isLeaf(n) && n.label !== null ? tree.classes.indexOf(n.label) : -1
		};
	});
	const byId = new Map(nodes.map((n) => [n.id, n]));
	const edges: SceneEdge[] = [];
	for (const n of tree.nodes) {
		if (n.parent === null) continue;
		const a = byId.get(n.parent)!;
		const b = byId.get(n.id)!;
		const x1 = a.x;
		const y1 = a.y + a.h / 2;
		const x2 = b.x;
		const y2 = b.y - b.h / 2;
		const t = 0.72;
		edges.push({
			parent: n.parent,
			child: n.id,
			x1,
			y1,
			x2,
			y2,
			lx: x1 + (x2 - x1) * t,
			ly: y1 + (y2 - y1) * t,
			lw: textWidth(edgeLabels[n.id], 12) + 10,
			label: edgeLabels[n.id]
		});
	}
	return {
		nodes,
		edges,
		byId,
		width: Math.max(1, layout.width + 2 * pad),
		height: Math.max(1, layout.height + 2 * pad)
	};
}
