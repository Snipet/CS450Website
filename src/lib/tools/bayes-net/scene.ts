/**
 * The network drawing in pixels: node positions (from the text's `at:`
 * lines, or a layered layout: parents above children), ellipses sized to
 * their labels as on the slides, and arcs from ellipse edge to ellipse edge.
 */
import type { BayesNet } from '$lib/theory/probability';

export interface Point {
	x: number;
	y: number;
}

/**
 * Positions in grid units for a network without `at:` lines: each node one
 * row below its lowest parent; within a row, nodes are ordered by their
 * parents' average position (two sweeps), then centered. A row with a single
 * node is shifted half a column on odd rows so that arcs skipping a row do
 * not run through it.
 */
export function layoutNetwork(net: BayesNet): Map<string, Point> {
	const layer = new Map<string, number>();
	const depth = (name: string, seen: Set<string> = new Set()): number => {
		if (layer.has(name)) return layer.get(name)!;
		if (seen.has(name)) return 0;
		seen.add(name);
		const node = net.nodes.find((n) => n.name === name);
		const d =
			node && node.parents.length ? 1 + Math.max(...node.parents.map((p) => depth(p, seen))) : 0;
		layer.set(name, d);
		return d;
	};
	for (const n of net.nodes) depth(n.name);
	const rows: string[][] = [];
	for (const n of net.nodes) (rows[layer.get(n.name)!] ??= []).push(n.name);
	const pos = new Map<string, Point>();
	const place = () =>
		rows.forEach((row, y) =>
			row.forEach((name, i) => {
				const shift = row.length === 1 && y % 2 === 1 ? 0.5 : 0;
				pos.set(name, { x: i - (row.length - 1) / 2 + shift, y });
			})
		);
	place();
	for (let sweep = 0; sweep < 2; sweep++) {
		rows.forEach((row, y) => {
			if (y === 0) return;
			const bary = (name: string) => {
				const ps = net.nodes.find((n) => n.name === name)!.parents;
				return ps.length ? ps.reduce((s, p) => s + pos.get(p)!.x, 0) / ps.length : 0;
			};
			const keyed = row.map((name, i) => ({ name, key: bary(name), i }));
			keyed.sort((a, b) => a.key - b.key || a.i - b.i);
			rows[y] = keyed.map((k) => k.name);
		});
		place();
	}
	return pos;
}

/** Positions from the network's `at:` lines, else the layered layout. */
export function networkPositions(net: BayesNet): Map<string, Point> {
	if (net.nodes.length && net.nodes.every((n) => n.at))
		return new Map(net.nodes.map((n) => [n.name, { ...n.at! }]));
	return layoutNetwork(net);
}

export interface SceneNode {
	name: string;
	/** Center, radii and label lines. */
	cx: number;
	cy: number;
	rx: number;
	ry: number;
	lines: string[];
}

export interface SceneEdge {
	from: string;
	to: string;
	x1: number;
	y1: number;
	x2: number;
	y2: number;
}

export interface NetworkScene {
	width: number;
	height: number;
	nodes: SceneNode[];
	edges: SceneEdge[];
}

/** Approximate width of a character of the 13 px label font. */
export const CHAR = 7.3;
const LINE = 15;
const MARGIN = 14;

/** Splits a long label into at most two lines at a space ("alternator / broken"). */
export function labelLines(name: string, max = 11): string[] {
	if (name.length <= max || !name.includes(' ')) return [name];
	let best = name.length;
	let at = -1;
	for (let i = 0; i < name.length; i++) {
		if (name[i] !== ' ') continue;
		const worst = Math.max(i, name.length - i - 1);
		if (worst < best) {
			best = worst;
			at = i;
		}
	}
	return [name.slice(0, at), name.slice(at + 1)];
}

/** Ellipse radii for a label. */
export function nodeSize(lines: readonly string[]): { rx: number; ry: number } {
	const w = Math.max(...lines.map((l) => l.length)) * CHAR;
	return { rx: Math.max(26, w / 2 + 16), ry: lines.length > 1 ? 24 : 17 };
}

/** The point where the ray from an ellipse's center toward (dx, dy) leaves it. */
export function ellipseEdge(n: SceneNode, dx: number, dy: number, gap = 0): Point {
	const len = Math.hypot(dx, dy) || 1;
	const t = 1 / Math.sqrt((dx / n.rx) ** 2 + (dy / n.ry) ** 2);
	const k = (t * len + gap) / len;
	return { x: n.cx + dx * k, y: n.cy + dy * k };
}

/**
 * Lays out the network in pixels. Grid units are scaled so the widest nodes
 * of neighboring columns do not touch.
 */
export function networkScene(net: BayesNet, positions: Map<string, Point>): NetworkScene {
	const sized = net.nodes.map((n) => {
		const lines = labelLines(n.name);
		return { name: n.name, lines, ...nodeSize(lines) };
	});
	const pts = sized.map((n) => positions.get(n.name) ?? { x: 0, y: 0 });
	// Scale: the smallest horizontal gap between nodes of the same row must fit both half-widths.
	let unitX = 120;
	for (let i = 0; i < sized.length; i++)
		for (let j = i + 1; j < sized.length; j++) {
			const dy = Math.abs(pts[i].y - pts[j].y);
			const dx = Math.abs(pts[i].x - pts[j].x);
			if (dy < 0.5 && dx > 0) unitX = Math.max(unitX, (sized[i].rx + sized[j].rx + 14) / dx);
		}
	unitX = Math.min(unitX, 260);
	const unitY = 92;
	const minX = Math.min(...pts.map((p, i) => p.x * unitX - sized[i].rx));
	const minY = Math.min(...pts.map((p, i) => p.y * unitY - sized[i].ry));
	const nodes: SceneNode[] = sized.map((n, i) => ({
		name: n.name,
		lines: n.lines,
		rx: n.rx,
		ry: n.ry,
		cx: pts[i].x * unitX - minX + MARGIN,
		cy: pts[i].y * unitY - minY + MARGIN
	}));
	const at = new Map(nodes.map((n) => [n.name, n]));
	const edges: SceneEdge[] = [];
	for (const child of net.nodes)
		for (const p of child.parents) {
			const a = at.get(p)!;
			const b = at.get(child.name)!;
			const s = ellipseEdge(a, b.cx - a.cx, b.cy - a.cy);
			const e = ellipseEdge(b, a.cx - b.cx, a.cy - b.cy, 1);
			edges.push({ from: p, to: child.name, x1: s.x, y1: s.y, x2: e.x, y2: e.y });
		}
	// Room on the right for a badge beside the node.
	const width = Math.ceil(Math.max(...nodes.map((n) => n.cx + n.rx)) + MARGIN + 18);
	const height = Math.ceil(Math.max(...nodes.map((n) => n.cy + n.ry)) + MARGIN);
	return { width, height, nodes, edges };
}

/** Vertical offset of label line `i` of `count` (line height 15 px). */
export const lineOffset = (i: number, count: number): number => (i - (count - 1) / 2) * LINE + 4.5;
