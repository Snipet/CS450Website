/**
 * Tree-structured CSPs and cutset conditioning (Constraint Satisfaction
 * Problems, slides 43–48).
 *
 * Algorithm for tree-structured CSPs (slides 44–46):
 * 1. Choose one variable as root, order variables from root to leaves such
 *    that every node's parent precedes it in the ordering.
 * 2. Backward removal phase: check arc consistency starting from the
 *    rightmost node and going backwards (make parent(X) → X consistent,
 *    removing values from the parent).
 * 3. Forward assignment phase: select an element from the domain of each
 *    variable going left to right, consistent with its parent's value.
 *
 * Defaults where the slides are silent: unary constraints (which make no
 * arcs) are applied to the domains first; the order is breadth first from the
 * root with neighbors in variable order (A, B, C, D, E, F on slide 44);
 * variables in other components (T on the map) follow, each component in
 * variable order from its first variable. The forward phase takes the first
 * consistent value in domain order (`pick: 'last'` takes the last one, which
 * gives the slide 46 choices D = green, E = blue).
 *
 * Cutset conditioning (slide 48): instantiate the cutset in all possible
 * ways (in domain order), prune the domains of the remaining variables, and
 * solve the remaining tree-structured CSP for each.
 */
import type { Diagnostic } from '../diagnostics';
import { removeInconsistentValues } from './ac3';
import { domainConsistency, initialDomains } from './model';
import type { Assignment, Csp, Domains, Value } from './types';

/** Binary neighbors of each variable in variable order (constraints with more variables make no edge). */
function binaryNeighbors(csp: Csp): number[][] {
	const sets = csp.variables.map(() => new Set<number>());
	for (const c of csp.constraints)
		if (c.scope.length === 2) {
			sets[c.scope[0]].add(c.scope[1]);
			sets[c.scope[1]].add(c.scope[0]);
		}
	return sets.map((s) => [...s].sort((a, b) => a - b));
}

/**
 * Whether the constraint graph restricted to `keep` (default: every
 * variable) has no loops, and a loop when it has one (variable indices).
 */
export function findLoop(csp: Csp, keep?: ReadonlySet<number>): number[] | null {
	const n = csp.variables.length;
	const inside = (v: number) => !keep || keep.has(v);
	const nb = binaryNeighbors(csp).map((list, v) => (inside(v) ? list.filter(inside) : []));
	const parent: (number | null)[] = new Array(n).fill(null);
	const seen = new Array(n).fill(false);
	for (let s = 0; s < n; s++) {
		if (!inside(s) || seen[s]) continue;
		const stack: number[] = [s];
		seen[s] = true;
		while (stack.length) {
			const v = stack.pop()!;
			for (const u of nb[v]) {
				if (u === parent[v]) continue;
				if (seen[u]) {
					// Loop: u … v plus the edge v–u.
					const pathV: number[] = [];
					for (let x: number | null = v; x !== null; x = parent[x]) pathV.push(x);
					const pathU: number[] = [];
					for (let x: number | null = u; x !== null; x = parent[x]) pathU.push(x);
					const common = pathV.find((x) => pathU.includes(x))!;
					const a = pathV.slice(0, pathV.indexOf(common) + 1);
					const b = pathU.slice(0, pathU.indexOf(common)).reverse();
					return [...a, ...b];
				}
				seen[u] = true;
				parent[u] = v;
				stack.push(u);
			}
		}
	}
	return null;
}

/** Problems that keep the tree algorithm from running: n-ary constraints, a loop. */
export function treeDiagnostics(csp: Csp, keep?: ReadonlySet<number>): Diagnostic[] {
	const out: Diagnostic[] = [];
	for (const c of csp.constraints)
		if (c.scope.length > 2 && (!keep || c.scope.filter((v) => keep.has(v)).length > 1))
			out.push({
				severity: 'error',
				message: `${c.label} has ${c.scope.length} variables; the tree algorithm needs binary constraints.`,
				span: c.span
			});
	const loop = findLoop(csp, keep);
	if (loop)
		out.push({
			severity: 'error',
			message: `The constraint graph has a loop: ${[...loop, loop[0]].map((v) => csp.variables[v].name).join(' – ')}.`
		});
	return out;
}

/** The variable order from `root` (breadth first) and each variable's parent; other components follow. */
export function treeOrder(
	csp: Csp,
	root: number,
	keep?: ReadonlySet<number>
): { order: number[]; parent: (number | null)[] } {
	const n = csp.variables.length;
	const inside = (v: number) => !keep || keep.has(v);
	const nb = binaryNeighbors(csp);
	const parent: (number | null)[] = new Array(n).fill(null);
	const order: number[] = [];
	const seen = new Array(n).fill(false);
	const starts = [root, ...csp.variables.map((_, i) => i).filter((i) => i !== root)];
	for (const s of starts) {
		if (!inside(s) || seen[s]) continue;
		seen[s] = true;
		const queue = [s];
		while (queue.length) {
			const v = queue.shift()!;
			order.push(v);
			for (const u of nb[v]) {
				if (!inside(u) || seen[u]) continue;
				seen[u] = true;
				parent[u] = v;
				queue.push(u);
			}
		}
	}
	return { order, parent };
}

export type TreeStep =
	| { kind: 'order'; domains: Domains }
	/** Unary constraints applied before the backward phase (domain consistency). */
	| { kind: 'unary'; removals: { variable: number; values: Value[] }[]; domains: Domains }
	| { kind: 'remove'; variable: number; parent: number; removed: Value[]; domains: Domains }
	| { kind: 'fail'; variable: number; domains: Domains }
	| {
			kind: 'assign';
			variable: number;
			value: Value;
			choices: Value[];
			domains: Domains;
			assignment: Assignment;
	  }
	| { kind: 'done'; domains: Domains; assignment: Assignment };

export interface TreeSolve {
	order: number[];
	parent: (number | null)[];
	steps: TreeStep[];
	/** Domains after the backward removal phase. */
	domains: Domains;
	solution: Assignment | null;
}

/** The tree-structured CSP algorithm of slides 44–46 (the graph must have no loops). */
export function solveTree(
	csp: Csp,
	root: number,
	options: { domains?: Domains; pick?: 'first' | 'last'; keep?: ReadonlySet<number> } = {}
): TreeSolve {
	const { order, parent } = treeOrder(csp, root, options.keep);
	let domains: Value[][] = (options.domains ?? initialDomains(csp)).map((d) => [...d]);
	const steps: TreeStep[] = [{ kind: 'order', domains }];
	// Unary constraints make no arcs: apply them to the domains first.
	const dc = domainConsistency(csp, domains);
	const inside = (v: number) => !options.keep || options.keep.has(v);
	const removals = dc.removals
		.filter((r) => inside(r.variable))
		.map((r) => ({ variable: r.variable, values: r.values }));
	if (removals.length) {
		domains = domains.map((d, v) => (inside(v) ? dc.domains[v] : d));
		steps.push({ kind: 'unary', removals, domains });
		const empty = order.find((v) => !domains[v].length);
		if (empty !== undefined) {
			steps.push({ kind: 'fail', variable: empty, domains });
			return { order, parent, steps, domains, solution: null };
		}
	}
	// Backward removal: rightmost first.
	for (let k = order.length - 1; k >= 1; k--) {
		const x = order[k];
		const p = parent[x];
		if (p === null) continue;
		const r = removeInconsistentValues(csp, [p, x], domains);
		if (r.removed.length) {
			domains = domains.slice();
			domains[p] = domains[p].filter((v) => !r.removed.includes(v));
		}
		steps.push({ kind: 'remove', variable: x, parent: p, removed: r.removed, domains });
		if (!domains[p].length) {
			steps.push({ kind: 'fail', variable: p, domains });
			return { order, parent, steps, domains, solution: null };
		}
	}
	const afterRemoval = domains;
	if (order.some((v) => !domains[v].length)) {
		const v = order.find((x) => !domains[x].length)!;
		steps.push({ kind: 'fail', variable: v, domains });
		return { order, parent, steps, domains: afterRemoval, solution: null };
	}
	// Forward assignment: left to right.
	const values: (Value | undefined)[] = csp.variables.map(() => undefined);
	for (const x of order) {
		const p = parent[x];
		const choices =
			p === null
				? [...domains[x]]
				: domains[x].filter((v) =>
						removeInconsistentValues(csp, [x, p], withValue(domains, p, values[p]!)).kept.some(
							(k) => k.value === v
						)
					);
		const value = options.pick === 'last' ? choices[choices.length - 1] : choices[0];
		values[x] = value;
		steps.push({
			kind: 'assign',
			variable: x,
			value,
			choices,
			domains,
			assignment: values.slice()
		});
	}
	steps.push({ kind: 'done', domains, assignment: values.slice() });
	return { order, parent, steps, domains: afterRemoval, solution: values.slice() };
}

const withValue = (domains: Domains, v: number, x: Value): Value[][] =>
	domains.map((d, i) => (i === v ? [x] : [...d]));

export interface CutsetCase {
	/** Values of the cutset variables, in cutset order. */
	values: Value[];
	/** Whether the cutset assignment satisfies the constraints among the cutset. */
	consistent: boolean;
	/** Domains of the remaining variables after pruning (cutset variables keep their value). */
	domains: Domains;
	/** Values removed from each remaining variable by the pruning. */
	pruned: { variable: number; values: Value[] }[];
	/** The tree algorithm's result on the rest (null when the cutset values are inconsistent). */
	tree: TreeSolve | null;
	solution: Assignment | null;
}

export interface CutsetResult {
	cutset: number[];
	/** The variables left (a forest when the cutset is valid). */
	rest: number[];
	diagnostics: Diagnostic[];
	cases: CutsetCase[];
}

export const MAX_CUTSET_CASES = 729;

/** Cutset conditioning with `cutset` (variable indices). */
export function cutsetConditioning(
	csp: Csp,
	cutset: readonly number[],
	options: { pick?: 'first' | 'last' } = {}
): CutsetResult {
	const set = new Set(cutset);
	const rest = csp.variables.map((_, i) => i).filter((i) => !set.has(i));
	const diagnostics = treeDiagnostics(csp, new Set(rest));
	let count = 1;
	for (const v of cutset) count *= csp.variables[v].domain.length;
	if (count > MAX_CUTSET_CASES)
		diagnostics.push({
			severity: 'error',
			message: `${count.toLocaleString('en-US')} ways to instantiate the cutset (at most ${MAX_CUTSET_CASES}).`
		});
	if (diagnostics.some((d) => d.severity === 'error'))
		return { cutset: [...cutset], rest, diagnostics, cases: [] };
	const cases: CutsetCase[] = [];
	const combos: Value[][] = [[]];
	for (const v of cutset) {
		const next: Value[][] = [];
		for (const c of combos) for (const x of csp.variables[v].domain) next.push([...c, x]);
		combos.splice(0, combos.length, ...next);
	}
	const start = initialDomains(csp);
	for (const vals of combos) {
		const assignment: (Value | undefined)[] = csp.variables.map(() => undefined);
		cutset.forEach((v, i) => (assignment[v] = vals[i]));
		const consistent = csp.constraints.every((c) => {
			if (!c.scope.every((v) => set.has(v))) return true;
			return c.check(c.scope.map((v) => assignment[v])) !== false;
		});
		let domains: Value[][] = start.map((d, i) => (set.has(i) ? [assignment[i]!] : [...d]));
		const pruned: { variable: number; values: Value[] }[] = [];
		if (consistent) {
			for (const v of rest) {
				const gone = domains[v].filter((x) =>
					csp.constraints.some((c) => {
						if (!c.scope.includes(v) || c.scope.some((u) => u !== v && !set.has(u))) return false;
						return c.check(c.scope.map((u) => (u === v ? x : assignment[u]))) === false;
					})
				);
				if (gone.length) {
					pruned.push({ variable: v, values: gone });
					domains = domains.slice();
					domains[v] = domains[v].filter((x) => !gone.includes(x));
				}
			}
		}
		const tree =
			consistent && rest.length
				? solveTree(csp, rest[0], { domains, pick: options.pick, keep: new Set(rest) })
				: null;
		let solution: Assignment | null = null;
		if (consistent && (tree?.solution || !rest.length)) {
			const full = assignment.slice();
			if (tree?.solution) for (const v of rest) full[v] = tree.solution[v];
			solution = full;
		}
		cases.push({ values: vals, consistent, domains, pruned, tree, solution });
	}
	return { cutset: [...cutset], rest, diagnostics, cases };
}

/** n·m² for a tree (slide 47) and m^c·(n − c)·m² for a cutset of size c (slide 48), with n, m. */
export function structureCosts(
	n: number,
	m: number,
	c: number
): { tree: number; cutset: number; backtracking: number } {
	return { tree: n * m * m, cutset: m ** c * (n - c) * m * m, backtracking: m ** n };
}
