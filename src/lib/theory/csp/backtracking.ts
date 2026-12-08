/**
 * RECURSIVE-BACKTRACKING (Constraint Satisfaction Problems, slides 19 and 26)
 * with its hooks: SELECT-UNASSIGNED-VARIABLE (static order, minimum
 * remaining values, MRV with the most-constraining-variable tie-breaker,
 * most constraining variable alone; slides 20–23), ORDER-DOMAIN-VALUES
 * (static order, least constraining value; slides 24–25), and inference after
 * each assignment (none, forward checking, maintaining arc consistency;
 * slides 26–40).
 *
 * ```
 * function RECURSIVE-BACKTRACKING(assignment, csp)
 *    if assignment is complete then return assignment
 *    var ← SELECT-UNASSIGNED-VARIABLE(VARIABLES[csp], assignment, csp)
 *    for each value in ORDER-DOMAIN-VALUES(var, assignment, csp)
 *       if value is consistent with assignment given CONSTRAINTS[csp]
 *          add {var = value} to assignment
 *          (inference)
 *          result ← RECURSIVE-BACKTRACKING(assignment, csp)
 *          if result ≠ failure then return result
 *          remove {var = value} from assignment
 *    return failure
 * ```
 *
 * Defaults where the slides are silent:
 * - Ties between variables go to the one listed first (slide 21 picks NT over
 *   SA after WA = red); MRV + degree breaks MRV ties by the number of
 *   unassigned neighbors, then list order. Degree = the number of unassigned
 *   variables a variable shares a constraint with.
 * - Values are tried in domain order (red, green, blue); least constraining
 *   value sorts the values consistent with the assignment by the number of
 *   values they rule out in the unassigned neighbors' legal values (ties in
 *   domain order), then the inconsistent ones (they are tried and rejected).
 * - Without inference every value of the domain is tried; with forward
 *   checking or MAC only the values left in the pruned domain.
 * - Forward checking prunes, for each constraint on the assigned variable
 *   with exactly one unassigned variable, that variable's values without a
 *   support; all of them before checking for an empty domain (the slide 32
 *   table prunes NSW and SA after V = blue). MAC runs generalized arc consistency on the unassigned
 *   variables, starting with the arcs of the assigned variable's constraints.
 * - A "backtrack" is one "remove {var = value} from assignment".
 */
import { revise } from './consistency';
import { constraintsOn, initialDomains, neighbors, scopeValues, toBinary } from './model';
import type { Assignment, Csp, Domains, Value } from './types';

export type VariableOrdering = 'static' | 'mrv' | 'mrv-degree' | 'degree';
export type ValueOrdering = 'static' | 'lcv';
export type Inference = 'none' | 'fc' | 'mac';

export const VARIABLE_ORDERINGS: readonly VariableOrdering[] = [
	'static',
	'mrv',
	'mrv-degree',
	'degree'
];
export const VALUE_ORDERINGS: readonly ValueOrdering[] = ['static', 'lcv'];
export const INFERENCES: readonly Inference[] = ['none', 'fc', 'mac'];

export const DEFAULT_MAX_TRIED = 5000;

export interface BacktrackOptions {
	variableOrdering?: VariableOrdering;
	valueOrdering?: ValueOrdering;
	inference?: Inference;
	/** Assign these first, one per level: the variable, and the value tried first. */
	first?: readonly { variable: number; value: Value }[];
	/** Keep searching after a solution (find them all). */
	all?: boolean;
	/** Stop after this many values tried (default 5000). */
	maxTried?: number;
}

export interface Pruned {
	variable: number;
	values: Value[];
}

export type NodeOutcome = 'consistent' | 'inconsistent' | 'wipeout' | 'solution';

export interface BtNode {
	id: number;
	parent: number | null;
	depth: number;
	/** null for the root (the empty assignment). */
	variable: number | null;
	value: Value | null;
	outcome: NodeOutcome;
	/** The constraint an inconsistent value violates. */
	violated: number | null;
	/** The variable inference left without values. */
	emptied: number | null;
	created: number;
	/** Step at which it left the assignment (undone, or rejected at once); null if never. */
	closed: number | null;
	/** Domains after this assignment and its inference (legal values without inference). */
	domains: Domains;
	/** The variable chosen below it, and ORDER-DOMAIN-VALUES' list (from step `orderedAt`). */
	childVariable: number | null;
	orderedAt: number | null;
	childValues: Value[];
	/** Values of childValues consistent with this node's assignment. */
	consistentValues: Value[];
}

export interface Candidate {
	variable: number;
	/** Legal values left. */
	legal: number;
	/** Unassigned neighbors. */
	degree: number;
}

export interface ValueRank {
	value: Value;
	/** Values ruled out in the unassigned neighbors (null: the value is not consistent). */
	ruledOut: number | null;
	/** Per neighbor: what it would keep. */
	effects: { variable: number; removed: Value[]; left: number }[];
}

export interface Counts {
	/** Values tried (consistency checks of the for loop). */
	tried: number;
	/** Assignments made (values consistent with the assignment). */
	assigned: number;
	/** "remove {var = value} from assignment" executed. */
	backtracks: number;
	/** Values removed by inference. */
	pruned: number;
	solutions: number;
}

interface StepBase {
	/** Node the step is about. */
	node: number;
	assignment: Assignment;
	/** Current domains (legal values without inference). */
	domains: Domains;
	/** Node ids of the current assignment, root first. */
	path: number[];
	counts: Counts;
}

export type BtStep = StepBase &
	(
		| { kind: 'start' }
		| {
				kind: 'select';
				variable: number;
				reason: 'first' | VariableOrdering;
				candidates: Candidate[];
				/** Variables tied at the deciding criterion (more than one: list order decided). */
				tied: number[];
		  }
		| {
				kind: 'order';
				variable: number;
				values: Value[];
				ranks: ValueRank[] | null;
				first: Value | null;
		  }
		| { kind: 'try'; variable: number; value: Value; consistent: boolean; violated: number | null }
		| { kind: 'infer'; variable: number; value: Value; pruned: Pruned[]; emptied: number | null }
		| { kind: 'undo'; variable: number; value: Value; wipeout: boolean }
		| { kind: 'fail'; variable: number }
		| { kind: 'solution' }
		| { kind: 'end'; result: 'solution' | 'failure' | 'limit' | 'all' }
	);

export interface BacktrackResult {
	csp: Csp;
	options: Required<Omit<BacktrackOptions, 'first'>> & {
		first: { variable: number; value: Value }[];
	};
	nodes: BtNode[];
	steps: BtStep[];
	/** The first solution found (or null). */
	solution: Assignment | null;
	solutions: Assignment[];
	result: 'solution' | 'failure' | 'limit' | 'all';
	counts: Counts;
}

class Stop extends Error {}

type DistOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type StepData = DistOmit<BtStep, Exclude<keyof StepBase, 'node'>>;

/** Runs RECURSIVE-BACKTRACKING on `csp` (Alldiff is checked as its pairwise ≠ constraints). */
export function backtrack(source: Csp, options: BacktrackOptions = {}): BacktrackResult {
	const csp = toBinary(source);
	const opts = {
		variableOrdering: options.variableOrdering ?? 'static',
		valueOrdering: options.valueOrdering ?? 'static',
		inference: options.inference ?? 'none',
		all: options.all ?? false,
		maxTried: options.maxTried ?? DEFAULT_MAX_TRIED,
		first: [...(options.first ?? [])]
	};
	const n = csp.variables.length;
	const on = constraintsOn(csp);
	const nb = neighbors(csp);
	const values: (Value | undefined)[] = new Array(n).fill(undefined);
	const nodes: BtNode[] = [];
	const steps: BtStep[] = [];
	const solutions: Assignment[] = [];
	const counts: Counts = { tried: 0, assigned: 0, backtracks: 0, pruned: 0, solutions: 0 };
	const path: number[] = [];

	/** Constraint ok with the current values (undefined = unchecked counts as ok). */
	const okWith = (v: number): number | null => {
		for (const ci of on[v]) {
			const c = csp.constraints[ci];
			if (c.check(scopeValues(c, values)) === false) return ci;
		}
		return null;
	};
	const isConsistent = (v: number, x: Value): number | null => {
		const old = values[v];
		values[v] = x;
		const r = okWith(v);
		values[v] = old;
		return r;
	};
	/** Values of v's current domain consistent with the assignment. */
	const legal = (v: number, doms: Domains): Value[] =>
		doms[v].filter((x) => isConsistent(v, x) === null);
	const legalDomains = (doms: Domains): Value[][] =>
		doms.map((d, v) => (values[v] !== undefined ? [values[v] as Value] : legal(v, doms)));
	/**
	 * Without inference the domains of unassigned variables never change, so
	 * the legal domains depend on the assignment alone: they are computed once
	 * per assignment (`version` counts the changes), not once per step.
	 */
	let version = 0;
	let cached: { version: number; domains: Value[][] } | null = null;
	const legalNow = (doms: Domains): Value[][] => {
		if (!cached || cached.version !== version) cached = { version, domains: legalDomains(doms) };
		return cached.domains;
	};

	const snapshot = (doms: Domains) => ({
		assignment: values.slice(),
		domains: opts.inference === 'none' ? legalNow(doms) : doms,
		path: path.slice(),
		counts: { ...counts }
	});
	const push = (step: StepData, doms: Domains) => {
		steps.push({ ...snapshot(doms), ...step } as BtStep);
	};

	const unassignedNeighbors = (v: number) => nb[v].filter((u) => values[u] === undefined).length;

	function select(
		doms: Domains,
		depth: number
	): Omit<Extract<BtStep, { kind: 'select' }>, keyof StepBase | 'kind'> {
		const open: number[] = [];
		for (let v = 0; v < n; v++) if (values[v] === undefined) open.push(v);
		const legalOf = (v: number) => (opts.inference === 'none' ? legalNow(doms)[v] : legal(v, doms));
		const candidates: Candidate[] = open.map((v) => ({
			variable: v,
			legal: legalOf(v).length,
			degree: unassignedNeighbors(v)
		}));
		const script = opts.first[depth];
		if (script && values[script.variable] === undefined)
			return { variable: script.variable, reason: 'first', candidates, tied: [] };
		const by = (key: (c: Candidate) => number, pool: Candidate[]) => {
			const best = Math.min(...pool.map(key));
			return pool.filter((c) => key(c) === best);
		};
		let pool = candidates;
		let tied: Candidate[] = [];
		switch (opts.variableOrdering) {
			case 'static':
				pool = candidates.slice(0, 1);
				break;
			case 'mrv':
				pool = by((c) => c.legal, candidates);
				tied = pool;
				break;
			case 'mrv-degree':
				pool = by((c) => c.legal, candidates);
				if (pool.length > 1) pool = by((c) => -c.degree, pool);
				tied = pool;
				break;
			case 'degree':
				pool = by((c) => -c.degree, candidates);
				tied = pool;
				break;
		}
		return {
			variable: pool[0].variable,
			reason: opts.variableOrdering,
			candidates,
			tied: tied.length > 1 ? tied.map((c) => c.variable) : []
		};
	}

	function rank(v: number, doms: Domains, list: Value[]): ValueRank[] {
		const others = nb[v].filter((u) => values[u] === undefined);
		const before = new Map(
			others.map((u) => [u, opts.inference === 'none' ? legalNow(doms)[u] : legal(u, doms)])
		);
		return list.map((x) => {
			if (isConsistent(v, x) !== null) return { value: x, ruledOut: null, effects: [] };
			values[v] = x;
			const effects = others.map((u) => {
				const was = before.get(u)!;
				const now = legal(u, doms);
				return { variable: u, removed: was.filter((y) => !now.includes(y)), left: now.length };
			});
			values[v] = undefined;
			return { value: x, ruledOut: effects.reduce((s, e) => s + e.removed.length, 0), effects };
		});
	}

	function infer(
		v: number,
		doms: Domains
	): { domains: Value[][]; pruned: Pruned[]; emptied: number | null } {
		// Assigned variables are reduced to their value once, not once per arc.
		const next: Value[][] = withAssigned(doms as Value[][]);
		const removed = new Map<number, Value[]>();
		const note = (u: number, gone: Value[]) => {
			if (!gone.length) return;
			removed.set(u, [...(removed.get(u) ?? []), ...gone]);
		};
		const finish = (emptied: number | null) => {
			const pruned = [...removed.entries()]
				.sort((a, b) => a[0] - b[0])
				.map(([variable, vals]) => ({ variable, values: vals }));
			return { domains: next, pruned, emptied };
		};
		if (opts.inference === 'fc') {
			for (const ci of on[v]) {
				const c = csp.constraints[ci];
				const open = c.scope.filter((u) => values[u] === undefined);
				if (open.length !== 1) continue;
				const u = open[0];
				const r = revise(c, c.scope.indexOf(u), next);
				if (r.removed.length) {
					next[u] = next[u].filter((x) => !r.removed.includes(x));
					note(u, r.removed);
				}
			}
			// Every neighbor is pruned before the check, as in the slide 32 table.
			const empty = next.findIndex((d, i) => values[i] === undefined && d.length === 0);
			return finish(empty >= 0 ? empty : null);
		}
		// MAC: generalized arc consistency over the unassigned variables.
		const queue: [number, number][] = [];
		const key = (u: number, ci: number) => `${u}:${ci}`;
		const queued = new Set<string>();
		const enqueue = (u: number, ci: number) => {
			if (values[u] !== undefined || queued.has(key(u, ci))) return;
			queued.add(key(u, ci));
			queue.push([u, ci]);
		};
		for (const ci of on[v]) for (const u of csp.constraints[ci].scope) if (u !== v) enqueue(u, ci);
		while (queue.length) {
			const [u, ci] = queue.shift()!;
			queued.delete(key(u, ci));
			const c = csp.constraints[ci];
			const r = revise(c, c.scope.indexOf(u), next);
			if (!r.removed.length) continue;
			next[u] = next[u].filter((x) => !r.removed.includes(x));
			note(u, r.removed);
			if (!next[u].length) return finish(u);
			for (const cj of on[u])
				if (cj !== ci) for (const w of csp.constraints[cj].scope) if (w !== u) enqueue(w, cj);
		}
		return finish(null);
	}

	/** Domains with assigned variables reduced to their value. */
	const withAssigned = (doms: Value[][]): Value[][] =>
		doms.map((d, i) => (values[i] !== undefined ? [values[i] as Value] : d));

	const newNode = (
		parent: number | null,
		variable: number | null,
		value: Value | null,
		doms: Domains
	): BtNode => {
		const node: BtNode = {
			id: nodes.length,
			parent,
			depth: parent === null ? 0 : nodes[parent].depth + 1,
			variable,
			value,
			outcome: 'consistent',
			violated: null,
			emptied: null,
			created: steps.length,
			closed: null,
			domains: doms,
			childVariable: null,
			orderedAt: null,
			childValues: [],
			consistentValues: []
		};
		nodes.push(node);
		return node;
	};

	function search(nodeId: number, doms: Value[][], depth: number): boolean {
		if (values.every((x) => x !== undefined)) {
			nodes[nodeId].outcome = 'solution';
			counts.solutions++;
			solutions.push(values.slice());
			push({ kind: 'solution', node: nodeId }, doms);
			return !opts.all;
		}
		const sel = select(doms, depth);
		const v = sel.variable;
		push({ kind: 'select', node: nodeId, ...sel }, doms);
		// ORDER-DOMAIN-VALUES
		const base = opts.inference === 'none' ? [...csp.variables[v].domain] : [...doms[v]];
		let ranks: ValueRank[] | null = null;
		let list = base;
		if (opts.valueOrdering === 'lcv') {
			ranks = rank(v, doms, base);
			const ok = ranks.filter((r) => r.ruledOut !== null).sort((a, b) => a.ruledOut! - b.ruledOut!);
			const bad = ranks.filter((r) => r.ruledOut === null);
			ranks = [...ok, ...bad];
			list = ranks.map((r) => r.value);
		}
		const script = opts.first[depth];
		let first: Value | null = null;
		if (script && script.variable === v && list.includes(script.value)) {
			first = script.value;
			list = [script.value, ...list.filter((x) => x !== script.value)];
			if (ranks)
				ranks = [ranks.find((r) => r.value === first)!, ...ranks.filter((r) => r.value !== first)];
		}
		const node = nodes[nodeId];
		node.childVariable = v;
		node.childValues = list;
		node.consistentValues = list.filter((x) => isConsistent(v, x) === null);
		node.orderedAt = steps.length;
		push({ kind: 'order', node: nodeId, variable: v, values: list, ranks, first }, doms);

		for (const x of list) {
			if (counts.tried >= opts.maxTried) throw new Stop();
			counts.tried++;
			const violated = isConsistent(v, x);
			const child = newNode(nodeId, v, x, doms);
			if (violated !== null) {
				child.outcome = 'inconsistent';
				child.violated = violated;
				child.closed = steps.length;
				push(
					{ kind: 'try', node: child.id, variable: v, value: x, consistent: false, violated },
					doms
				);
				continue;
			}
			// add {var = value} to assignment
			values[v] = x;
			version++;
			counts.assigned++;
			path.push(child.id);
			let next: Value[][] = doms.map((d, i) => (i === v ? [x] : (d as Value[])));
			child.domains = opts.inference === 'none' ? legalNow(next) : next;
			push(
				{ kind: 'try', node: child.id, variable: v, value: x, consistent: true, violated: null },
				next
			);
			let wipeout = false;
			if (opts.inference !== 'none') {
				const r = infer(v, doms as Value[][]);
				next = r.domains;
				counts.pruned += r.pruned.reduce((s, p) => s + p.values.length, 0);
				child.domains = next;
				if (r.emptied !== null) {
					child.outcome = 'wipeout';
					child.emptied = r.emptied;
					wipeout = true;
				}
				push(
					{
						kind: 'infer',
						node: child.id,
						variable: v,
						value: x,
						pruned: r.pruned,
						emptied: r.emptied
					},
					next
				);
			}
			if (!wipeout && search(child.id, next, depth + 1)) return true;
			// remove {var = value} from assignment
			values[v] = undefined;
			version++;
			path.pop();
			counts.backtracks++;
			child.closed = steps.length;
			push({ kind: 'undo', node: child.id, variable: v, value: x, wipeout }, doms);
		}
		push({ kind: 'fail', node: nodeId, variable: v }, doms);
		return false;
	}

	const start = initialDomains(csp);
	const root = newNode(null, null, null, start);
	path.push(root.id);
	root.domains = opts.inference === 'none' ? legalNow(start) : start;
	push({ kind: 'start', node: 0 }, start);
	let result: BacktrackResult['result'];
	try {
		const found = search(0, start, 0);
		result = found ? 'solution' : opts.all && solutions.length ? 'all' : 'failure';
	} catch (e) {
		if (!(e instanceof Stop)) throw e;
		result = 'limit';
	}
	const last = steps[steps.length - 1];
	push({ kind: 'end', node: last.node, result }, last.domains);
	return {
		csp,
		options: opts,
		nodes,
		steps,
		solution: solutions[0] ?? null,
		solutions,
		result,
		counts: { ...counts }
	};
}

/** Whether node `id` is on the assignment at step `step` (created, not yet closed). */
export const onPathAt = (node: BtNode, step: number): boolean =>
	node.created <= step && (node.closed === null || node.closed > step);
