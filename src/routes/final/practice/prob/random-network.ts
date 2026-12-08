/**
 * Small random Bayesian network structures for the network drills: a
 * connected directed acyclic graph over the letters A, B, C, … (no CPTs).
 * Every node after the first gets one parent among the nodes placed before
 * it (so the graph is connected and acyclic), then a few extra arcs are added
 * between random earlier and later nodes. The letters are shuffled over the
 * positions, so alphabetical order is not the topological order.
 */
import { formatNetwork, type BayesNet } from '$lib/theory/probability';

export type Random = () => number;

export const pick = <T>(rand: Random, list: readonly T[]): T =>
	list[Math.floor(rand() * list.length)];

export const between = (rand: Random, lo: number, hi: number): number =>
	lo + Math.floor(rand() * (hi - lo + 1));

export function shuffled<T>(rand: Random, list: readonly T[]): T[] {
	const out = [...list];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;

export interface RandomNetworkOptions {
	/** Number of nodes, from `minNodes` to `maxNodes` (at most 8). */
	minNodes: number;
	maxNodes: number;
	/** Arcs added beyond the n − 1 that connect the graph. */
	minExtra: number;
	maxExtra: number;
	/** Most parents a node may have. */
	maxParents: number;
}

/**
 * A random connected DAG. Nodes are listed in topological order (parents
 * before children), each node's parents in alphabetical order.
 */
export function randomNetwork(rand: Random, options: RandomNetworkOptions): BayesNet {
	const n = Math.min(LETTERS.length, between(rand, options.minNodes, options.maxNodes));
	const order = shuffled(rand, LETTERS.slice(0, n));
	const parents = new Map<string, Set<string>>(order.map((name) => [name, new Set()]));
	for (let i = 1; i < n; i++) parents.get(order[i])!.add(order[between(rand, 0, i - 1)]);
	const extra = between(rand, options.minExtra, options.maxExtra);
	for (let added = 0, tries = 0; added < extra && tries < 50; tries++) {
		const j = between(rand, 1, n - 1);
		const i = between(rand, 0, j - 1);
		const ps = parents.get(order[j])!;
		if (ps.has(order[i]) || ps.size >= options.maxParents) continue;
		ps.add(order[i]);
		added++;
	}
	return {
		nodes: order.map((name) => ({
			name,
			short: null,
			parents: [...parents.get(name)!].sort(),
			cpt: null,
			at: null
		}))
	};
}

/** Whether two nodes are joined by an arc (either way). */
export function adjacent(net: BayesNet, a: string, b: string): boolean {
	return net.nodes.some(
		(n) => (n.name === a && n.parents.includes(b)) || (n.name === b && n.parents.includes(a))
	);
}

/** The network as text for the Bayesian networks tool (structure only). */
export const networkText = (net: BayesNet): string => formatNetwork(net);
