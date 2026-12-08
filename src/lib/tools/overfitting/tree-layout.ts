/**
 * Layout of the M1 and M2 tree diagrams (Decision Trees, slides 75–78):
 * leaves left to right in branch order, each test node centered over its
 * children, one row per depth; and the nodes a record visits.
 */
import { edgeFor, type MammalLeaf, type MammalRecord, type MammalTree } from '$lib/theory/learning';

export interface TreeBox {
	/** "r", "r.0", "r.0.1": the branch indices from the root. */
	id: string;
	x: number;
	y: number;
	label: string;
	leaf: MammalLeaf | null;
}

export interface TreeLink {
	from: string;
	to: string;
	label: string;
	x1: number;
	y1: number;
	x2: number;
	y2: number;
}

export interface TreeLayout {
	nodes: TreeBox[];
	links: TreeLink[];
	width: number;
	height: number;
}

export function layoutMammalTree(
	tree: MammalTree,
	{ leafGap = 116, rowGap = 78, pad = 60 }: { leafGap?: number; rowGap?: number; pad?: number } = {}
): TreeLayout {
	const nodes: TreeBox[] = [];
	const links: TreeLink[] = [];
	let nextLeaf = 0;
	let depthMax = 0;
	const place = (t: MammalTree, id: string, depth: number): TreeBox => {
		depthMax = Math.max(depthMax, depth);
		const y = pad * 0.5 + depth * rowGap;
		if ('leaf' in t) {
			const box = { id, x: pad + nextLeaf++ * leafGap, y, label: t.leaf, leaf: t.leaf };
			nodes.push(box);
			return box;
		}
		const kids = t.branches.map((b, i) => ({ b, box: place(b.child, `${id}.${i}`, depth + 1) }));
		const x = (kids[0].box.x + kids[kids.length - 1].box.x) / 2;
		const box = { id, x, y, label: t.test, leaf: null };
		nodes.push(box);
		for (const k of kids)
			links.push({
				from: id,
				to: k.box.id,
				label: k.b.edge,
				x1: x,
				y1: y,
				x2: k.box.x,
				y2: k.box.y
			});
		return box;
	};
	place(tree, 'r', 0);
	return {
		nodes,
		links,
		width: pad * 2 + Math.max(0, nextLeaf - 1) * leafGap,
		height: pad + depthMax * rowGap
	};
}

/** Ids of the nodes a record visits, root first. */
export function visitedIds(tree: MammalTree, r: MammalRecord): string[] {
	const ids = ['r'];
	let node = tree;
	let id = 'r';
	while ('test' in node) {
		const edge = edgeFor(node.test, r);
		const i = node.branches.findIndex((b) => b.edge === edge);
		if (i < 0) break;
		id = `${id}.${i}`;
		ids.push(id);
		node = node.branches[i].child;
	}
	return ids;
}
