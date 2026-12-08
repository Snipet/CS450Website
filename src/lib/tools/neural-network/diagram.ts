/**
 * Layout of a fully connected network drawing (slides 7 and 9): one column
 * per layer from the inputs to the output, neurons spread evenly in each
 * column, and, when biases are drawn as on slide 9, a constant node "1" at
 * the bottom of every column but the last that feeds the next layer.
 */

export interface DiagramNode {
	/** "l:i" for neuron i of layer l (layer 0 = inputs); "l:bias" for a bias node. */
	key: string;
	layer: number;
	/** Neuron index, or −1 for a bias node. */
	index: number;
	bias: boolean;
	x: number;
	y: number;
}

export interface DiagramEdge {
	/** "l:from>to": into layer l (1 = the first layer after the inputs); from −1 is the bias node. */
	key: string;
	/** Layer the edge goes into (1…), its source index in the layer before (−1 = bias), its target. */
	layer: number;
	from: number;
	to: number;
	x1: number;
	y1: number;
	x2: number;
	y2: number;
}

export interface DiagramLayout {
	width: number;
	height: number;
	nodes: DiagramNode[];
	edges: DiagramEdge[];
	/** Column x positions. */
	columns: number[];
	radius: number;
}

export interface LayoutOptions {
	width?: number;
	/** Vertical distance between neurons (default 70). */
	spacing?: number;
	/** Draw bias nodes "1" (slide 9). */
	bias?: boolean;
	radius?: number;
	/** Space above and below (default 40). */
	pad?: number;
	/** Space left and right (default 50). */
	side?: number;
}

/** Positions of the neurons, bias nodes, and edges for layer sizes like [2, 2, 1]. */
export function layoutNetwork(sizes: readonly number[], opts: LayoutOptions = {}): DiagramLayout {
	const width = opts.width ?? 420;
	const spacing = opts.spacing ?? 70;
	const radius = opts.radius ?? 20;
	const pad = opts.pad ?? 40;
	const side = opts.side ?? 50;
	const bias = opts.bias ?? false;
	const L = sizes.length;
	// Rows per column, counting a bias node below the neurons.
	const rows = sizes.map((n, l) => n + (bias && l < L - 1 ? 1 : 0));
	const tallest = Math.max(1, ...rows);
	const height = pad * 2 + (tallest - 1) * spacing;
	const columns = sizes.map((_, l) =>
		L === 1 ? width / 2 : side + (l * (width - 2 * side)) / (L - 1)
	);
	const nodes: DiagramNode[] = [];
	const at = new Map<string, DiagramNode>();
	sizes.forEach((n, l) => {
		const count = rows[l];
		const top = pad + ((tallest - count) * spacing) / 2;
		for (let r = 0; r < count; r++) {
			const isBias = r >= n;
			const node: DiagramNode = {
				key: isBias ? `${l}:bias` : `${l}:${r}`,
				layer: l,
				index: isBias ? -1 : r,
				bias: isBias,
				x: columns[l],
				y: top + r * spacing
			};
			nodes.push(node);
			at.set(node.key, node);
		}
	});
	const edges: DiagramEdge[] = [];
	for (let l = 1; l < L; l++) {
		const sources = [...Array.from({ length: sizes[l - 1] }, (_, i) => i), ...(bias ? [-1] : [])];
		for (let to = 0; to < sizes[l]; to++)
			for (const from of sources) {
				const a = at.get(from === -1 ? `${l - 1}:bias` : `${l - 1}:${from}`)!;
				const b = at.get(`${l}:${to}`)!;
				const dx = b.x - a.x;
				const dy = b.y - a.y;
				const len = Math.hypot(dx, dy) || 1;
				edges.push({
					key: `${l}:${from}>${to}`,
					layer: l,
					from,
					to,
					x1: a.x + (dx / len) * radius,
					y1: a.y + (dy / len) * radius,
					x2: b.x - (dx / len) * (radius + 4),
					y2: b.y - (dy / len) * (radius + 4)
				});
			}
	}
	return { width, height, nodes, edges, columns, radius };
}

/** A point a fraction t along an edge (for its weight label). */
export function alongEdge(e: DiagramEdge, t: number): { x: number; y: number } {
	return { x: e.x1 + (e.x2 - e.x1) * t, y: e.y1 + (e.y2 - e.y1) * t };
}
