/**
 * Conditional independence in a Bayesian network, read from the graph
 * (Bayesian Networks slides 9–17, 21–22).
 *
 * The slides' patterns decide each consecutive triple of a path between X
 * and Y given the observed set Z:
 *
 * - causal chain X → Y → Z: blocked when the middle node is observed;
 * - common cause X ← Y → Z: blocked when the middle node is observed;
 * - common effect X → Y ← Z: blocked unless the middle node or one of its
 *   descendants is observed.
 *
 * A path is active when none of its triples is blocked. X and Y are
 * conditionally independent given Z when no path between them is active
 * (for every choice of CPTs). The general rule of slides 16–17 is a special
 * case: a node is conditionally independent of its non-descendants given its
 * parents.
 */
import { childrenOf, descendantsOf, nodeOf, nonDescendantsOf, type BayesNet } from './network';

export type TriplePattern = 'chain' | 'common-cause' | 'common-effect';

/** The pattern of the triple a – b – c on a path (b in the middle). */
export function triplePattern(net: BayesNet, a: string, b: string, c: string): TriplePattern {
	const intoB = (x: string) => nodeOf(net, b)?.parents.includes(x) ?? false;
	const ab = intoB(a); // a → b
	const cb = intoB(c); // c → b
	if (ab && cb) return 'common-effect';
	if (!ab && !cb) return 'common-cause';
	return 'chain';
}

export interface PathTriple {
	/** The middle node. */
	node: string;
	pattern: TriplePattern;
	/** The middle node is observed. */
	observed: boolean;
	/** Common effect: a descendant of the middle node is observed (the first one in node order). */
	observedDescendant: string | null;
	blocked: boolean;
}

export interface NetworkPath {
	/** Nodes from an X node to a Y node. */
	nodes: string[];
	/** For each link: true when the arc points forward (nodes[i] → nodes[i + 1]). */
	forward: boolean[];
	triples: PathTriple[];
	active: boolean;
}

function neighbors(net: BayesNet, name: string): string[] {
	const parents = nodeOf(net, name)?.parents ?? [];
	const children = childrenOf(net, name);
	return net.nodes.map((n) => n.name).filter((n) => parents.includes(n) || children.includes(n));
}

/** The status of the triple prev – node – next given the observed set. */
export function tripleStatus(
	net: BayesNet,
	prev: string,
	node: string,
	next: string,
	observed: ReadonlySet<string>
): PathTriple {
	const pattern = triplePattern(net, prev, node, next);
	const isObserved = observed.has(node);
	let observedDescendant: string | null = null;
	if (pattern === 'common-effect' && !isObserved) {
		const d = descendantsOf(net, node);
		observedDescendant =
			net.nodes.map((n) => n.name).find((n) => d.has(n) && observed.has(n)) ?? null;
	}
	const blocked =
		pattern === 'common-effect' ? !isObserved && observedDescendant === null : isObserved;
	return { node, pattern, observed: isObserved, observedDescendant, blocked };
}

export interface PathSearch {
	paths: NetworkPath[];
	/** The search stopped at `maxPaths` paths (more exist). */
	truncated: boolean;
}

/**
 * Every simple path (arcs in either direction) from a node of `xs` to a node
 * of `ys` whose inner nodes are in neither set, with each triple's status.
 * Paths are listed shortest first, then in neighbor (node) order.
 */
export function networkPaths(
	net: BayesNet,
	xs: readonly string[],
	ys: readonly string[],
	given: readonly string[],
	maxPaths = 60
): PathSearch {
	const observed = new Set(given);
	const ends = new Set(ys);
	const starts = new Set(xs);
	const found: string[][] = [];
	let truncated = false;
	let budget = 50_000;
	const walk = (path: string[]) => {
		if (truncated) return;
		if (--budget <= 0) {
			truncated = true;
			return;
		}
		const last = path[path.length - 1];
		for (const n of neighbors(net, last)) {
			if (path.includes(n) || starts.has(n)) continue;
			if (ends.has(n)) {
				if (found.length >= maxPaths) {
					truncated = true;
					return;
				}
				found.push([...path, n]);
				continue;
			}
			path.push(n);
			walk(path);
			path.pop();
		}
	};
	for (const x of xs) if (nodeOf(net, x) && !ends.has(x)) walk([x]);
	const paths = found
		.map((nodes) => {
			const forward = nodes.slice(1).map((n, i) => nodeOf(net, n)!.parents.includes(nodes[i]));
			const triples = nodes
				.slice(1, -1)
				.map((n, i) => tripleStatus(net, nodes[i], n, nodes[i + 2], observed));
			return { nodes, forward, triples, active: triples.every((t) => !t.blocked) };
		})
		.sort((a, b) => a.nodes.length - b.nodes.length);
	return { paths, truncated };
}

/**
 * Whether X and Y are conditionally independent given Z for every choice of
 * CPTs: no active path between them. Decided by a reachability search over
 * (node, direction) pairs, so it does not depend on the path list's limit.
 */
export function isIndependent(
	net: BayesNet,
	xs: readonly string[],
	ys: readonly string[],
	given: readonly string[]
): boolean {
	const observed = new Set(given);
	// Observed nodes and their ancestors: a common effect is open when it is one of these.
	const openEffects = new Set<string>();
	for (const z of observed) {
		openEffects.add(z);
		const stack = [...(nodeOf(net, z)?.parents ?? [])];
		while (stack.length) {
			const p = stack.pop()!;
			if (openEffects.has(p)) continue;
			openEffects.add(p);
			stack.push(...(nodeOf(net, p)?.parents ?? []));
		}
	}
	const targets = new Set(ys);
	// up: reached from a child (travelling against an arc); down: reached from a parent.
	const visited = new Set<string>();
	const queue: [string, 'up' | 'down'][] = xs.filter((x) => nodeOf(net, x)).map((x) => [x, 'up']);
	while (queue.length) {
		const [n, dir] = queue.shift()!;
		const key = `${dir}:${n}`;
		if (visited.has(key)) continue;
		visited.add(key);
		if (!xs.includes(n) && targets.has(n) && !observed.has(n)) return false;
		const parents = nodeOf(net, n)?.parents ?? [];
		const children = childrenOf(net, n);
		if (dir === 'up' && !observed.has(n)) {
			for (const p of parents) queue.push([p, 'up']);
			for (const c of children) queue.push([c, 'down']);
		} else if (dir === 'down') {
			if (!observed.has(n)) for (const c of children) queue.push([c, 'down']);
			if (openEffects.has(n)) for (const p of parents) queue.push([p, 'up']);
		}
	}
	return true;
}

export interface NonDescendantRule {
	/** The node the rule is about. */
	node: string;
	parents: string[];
	nonDescendants: string[];
}

/**
 * The general rule of slides 16–17 when it settles the question directly:
 * one side is a single node X, the given set is exactly X's parents, and the
 * other side lies among X's non-descendants (parents excluded). Null otherwise.
 */
export function nonDescendantRule(
	net: BayesNet,
	xs: readonly string[],
	ys: readonly string[],
	given: readonly string[]
): NonDescendantRule | null {
	const tryRule = (one: readonly string[], other: readonly string[]): NonDescendantRule | null => {
		if (one.length !== 1 || !other.length) return null;
		const node = nodeOf(net, one[0]);
		if (!node) return null;
		const sameSet =
			node.parents.length === given.length && node.parents.every((p) => given.includes(p));
		if (!sameSet) return null;
		const nd = nonDescendantsOf(net, node.name);
		if (!other.every((o) => nd.includes(o) && !node.parents.includes(o))) return null;
		return { node: node.name, parents: [...node.parents], nonDescendants: nd };
	};
	return tryRule(xs, ys) ?? tryRule(ys, xs);
}
