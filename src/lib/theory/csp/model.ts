/**
 * Questions about a CSP and an assignment: which constraints an assignment
 * violates, whether it is complete and consistent (a solution), domain
 * consistency, the size of the assignment space, and the number of solutions.
 */
import { formatDomain, formatValue } from './text';
import type { Assignment, Constraint, Csp, Domains, Value } from './types';

/** Index of the variable called `name`, or -1. */
export function variableIndex(csp: Csp, name: string): number {
	return csp.variables.findIndex((v) => v.name === name);
}

/** Variable names of a scope. */
export function scopeNames(csp: Csp, c: Constraint): string[] {
	return c.scope.map((i) => csp.variables[i].name);
}

/** The constraints on each variable, by variable index, in constraint order. */
export function constraintsOn(csp: Csp): number[][] {
	const out: number[][] = csp.variables.map(() => []);
	for (const c of csp.constraints) for (const v of c.scope) out[v].push(c.id);
	return out;
}

/**
 * The neighbors of each variable: the variables it shares a constraint with
 * (unary constraints add none), in variable order.
 */
export function neighbors(csp: Csp): number[][] {
	const sets = csp.variables.map(() => new Set<number>());
	for (const c of csp.constraints)
		for (const a of c.scope) for (const b of c.scope) if (a !== b) sets[a].add(b);
	return sets.map((s) => [...s].sort((x, y) => x - y));
}

/** Edges of the constraint graph: pairs of variables sharing a constraint, i < j, sorted. */
export function constraintGraphEdges(csp: Csp): [number, number][] {
	const nb = neighbors(csp);
	const out: [number, number][] = [];
	nb.forEach((list, i) => {
		for (const j of list) if (i < j) out.push([i, j]);
	});
	return out;
}

/** Values of `assignment` in the order of `c`'s scope. */
export function scopeValues(c: Constraint, assignment: Assignment): (Value | undefined)[] {
	return c.scope.map((i) => assignment[i]);
}

export type ConstraintStatus = 'satisfied' | 'violated' | 'unchecked';

/** Whether `assignment` satisfies `c`, violates it, or leaves it unchecked (a variable is unassigned). */
export function constraintStatus(c: Constraint, assignment: Assignment): ConstraintStatus {
	const r = c.check(scopeValues(c, assignment));
	return r === undefined ? 'unchecked' : r ? 'satisfied' : 'violated';
}

export interface AssignmentReport {
	/** Variables with a value. */
	assigned: number;
	complete: boolean;
	/** No constraint is violated. */
	consistent: boolean;
	/** Complete and consistent. */
	solution: boolean;
	status: ConstraintStatus[];
	violated: number[];
	/** Variables whose value is outside their domain. */
	outside: number[];
}

/** Checks an assignment against every constraint (Constraint Satisfaction Problems, slides 3, 5). */
export function checkAssignment(csp: Csp, assignment: Assignment): AssignmentReport {
	const status = csp.constraints.map((c) => constraintStatus(c, assignment));
	const violated = status.flatMap((s, i) => (s === 'violated' ? [i] : []));
	let assigned = 0;
	const outside: number[] = [];
	csp.variables.forEach((v, i) => {
		const x = assignment[i];
		if (x === undefined) return;
		assigned++;
		if (!v.domain.includes(x)) outside.push(i);
	});
	const complete = assigned === csp.variables.length;
	const consistent = violated.length === 0 && outside.length === 0;
	return {
		assigned,
		complete,
		consistent,
		solution: complete && consistent,
		status,
		violated,
		outside
	};
}

/** An assignment from a name → value record (names that are not variables are ignored). */
export function assignmentFrom(csp: Csp, record: Readonly<Record<string, Value>>): Assignment {
	return csp.variables.map((v) => (Object.hasOwn(record, v.name) ? record[v.name] : undefined));
}

/** A name → value record of the assigned variables. */
export function assignmentRecord(csp: Csp, assignment: Assignment): Record<string, Value> {
	const out: Record<string, Value> = {};
	csp.variables.forEach((v, i) => {
		const x = assignment[i];
		if (x !== undefined) out[v.name] = x;
	});
	return out;
}

/** "WA = red, NT = green" (assigned variables in variable order). */
export function formatAssignment(csp: Csp, assignment: Assignment): string {
	const parts: string[] = [];
	csp.variables.forEach((v, i) => {
		const x = assignment[i];
		if (x !== undefined) parts.push(`${v.name} = ${formatValue(x)}`);
	});
	return parts.join(', ');
}

/** The starting domains of a CSP. */
export function initialDomains(csp: Csp): Value[][] {
	return csp.variables.map((v) => [...v.domain]);
}

export interface DomainRemoval {
	variable: number;
	constraint: number;
	values: Value[];
}

export interface DomainConsistency {
	domains: Value[][];
	/** One entry per unary constraint that removes values, in constraint order. */
	removals: DomainRemoval[];
	/** Whether the starting domains were already domain consistent. */
	consistent: boolean;
}

/**
 * Domain consistency (CSPs and Arc Consistency, slides 7–8): removes from each
 * domain the values a unary constraint rules out.
 */
export function domainConsistency(
	csp: Csp,
	domains: Domains = initialDomains(csp)
): DomainConsistency {
	const out = domains.map((d) => [...d]);
	const removals: DomainRemoval[] = [];
	for (const c of csp.constraints) {
		if (c.scope.length !== 1) continue;
		const v = c.scope[0];
		const gone = out[v].filter((x) => c.check([x]) === false);
		if (!gone.length) continue;
		out[v] = out[v].filter((x) => !gone.includes(x));
		removals.push({ variable: v, constraint: c.id, values: gone });
	}
	return { domains: out, removals, consistent: removals.length === 0 };
}

/** Whether the CSP has unary constraints. */
export const hasUnary = (csp: Csp): boolean => csp.constraints.some((c) => c.scope.length === 1);

/** Whether every constraint has at most two variables. */
export const isBinary = (csp: Csp): boolean => csp.constraints.every((c) => c.scope.length <= 2);

/**
 * The same CSP with every Alldiff replaced by the pairwise ≠ constraints it
 * stands for (labelled "T ≠ W", `origin` = the Alldiff's id). Other
 * constraints keep their order; ids are renumbered.
 */
export function toBinary(csp: Csp): Csp {
	if (!csp.constraints.some((c) => c.kind === 'alldiff' && c.scope.length > 2)) return csp;
	const out: Constraint[] = [];
	for (const c of csp.constraints) {
		if (c.kind !== 'alldiff' || c.scope.length <= 2) {
			out.push({ ...c, id: out.length });
			continue;
		}
		for (let a = 0; a < c.scope.length; a++)
			for (let b = a + 1; b < c.scope.length; b++) {
				const x = c.scope[a];
				const y = c.scope[b];
				out.push({
					id: out.length,
					label: `${csp.variables[x].name} ≠ ${csp.variables[y].name}`,
					kind: 'compare',
					scope: [x, y],
					span: c.span,
					origin: c.id,
					check: ([p, q]) => (p === undefined || q === undefined ? undefined : p !== q)
				});
			}
	}
	return { variables: csp.variables, constraints: out };
}

/** Product of the domain sizes: the size of the assignment space D = D₁ × … × Dₙ. */
export function assignmentSpace(domains: Domains): bigint {
	let n = 1n;
	for (const d of domains) n *= BigInt(d.length);
	return n;
}

/** The common domain size when every domain has the same size, else null. */
export function commonDomainSize(domains: Domains): number | null {
	if (!domains.length) return null;
	const d = domains[0].length;
	return domains.every((x) => x.length === d) ? d : null;
}

/** "{1, 2, 3, 4}" for one variable's domain. */
export const domainText = (domains: Domains, i: number): string => formatDomain(domains[i]);

// ---------------------------------------------------------------------------
// Solving (for counts; the traced searches are in backtracking.ts)
// ---------------------------------------------------------------------------

export const DEFAULT_SOLUTION_LIMIT = 1000;
export const DEFAULT_SOLVE_NODES = 200_000;

export interface SolveResult {
	/** Solutions found, as assignments, in the order found (at most `keep`). */
	solutions: Value[][];
	/** Number of solutions found (up to `limit`). */
	count: number;
	/** True when the whole space was searched: `count` is the exact number. */
	complete: boolean;
	/** Values tried. */
	nodes: number;
}

/**
 * All solutions (up to `limit`) by backtracking with minimum remaining values
 * and forward checking on the binary form of the CSP, extending `fixed` (a
 * partial assignment). Stops after `maxNodes` values tried.
 */
export function solveAll(
	csp: Csp,
	options: {
		limit?: number;
		keep?: number;
		maxNodes?: number;
		fixed?: Assignment;
		domains?: Domains;
	} = {}
): SolveResult {
	const limit = options.limit ?? DEFAULT_SOLUTION_LIMIT;
	const keep = options.keep ?? 20;
	const maxNodes = options.maxNodes ?? DEFAULT_SOLVE_NODES;
	const bin = toBinary(csp);
	const n = bin.variables.length;
	const on = constraintsOn(bin);
	const values: (Value | undefined)[] = new Array(n).fill(undefined);
	const start = options.domains ?? initialDomains(bin);
	let domains: Value[][] = start.map((d) => [...d]);
	// Unary constraints first.
	domains = domainConsistency(bin, domains).domains;
	const fixed = options.fixed ?? [];

	const solutions: Value[][] = [];
	let count = 0;
	let nodes = 0;
	let stopped = false;

	const consistent = (v: number): boolean =>
		on[v].every(
			(ci) => bin.constraints[ci].check(scopeValues(bin.constraints[ci], values)) !== false
		);

	/** Forward checking after assigning v: prune variables left alone in a constraint with v. */
	const forward = (v: number, doms: Value[][]): Value[][] | null => {
		let next = doms;
		for (const ci of on[v]) {
			const c = bin.constraints[ci];
			const open = c.scope.filter((u) => values[u] === undefined);
			if (open.length !== 1) continue;
			const u = open[0];
			const kept = next[u].filter((x) => {
				values[u] = x;
				const ok = c.check(scopeValues(c, values)) !== false;
				values[u] = undefined;
				return ok;
			});
			if (kept.length !== next[u].length) {
				if (next === doms) next = doms.slice();
				next[u] = kept;
				if (!kept.length) return null;
			}
		}
		return next;
	};

	// Place the fixed values.
	for (let i = 0; i < n; i++) {
		const x = fixed[i];
		if (x === undefined) continue;
		if (!domains[i].includes(x)) return { solutions, count: 0, complete: true, nodes };
		values[i] = x;
	}
	for (let i = 0; i < n; i++) {
		if (values[i] === undefined) continue;
		if (!consistent(i)) return { solutions, count: 0, complete: true, nodes };
	}
	for (let i = 0; i < n; i++) {
		if (values[i] === undefined) continue;
		domains[i] = [values[i] as Value];
		const next = forward(i, domains);
		if (!next) return { solutions, count: 0, complete: true, nodes };
		domains = next;
	}

	const search = (doms: Value[][]) => {
		if (stopped) return;
		let best = -1;
		for (let i = 0; i < n; i++)
			if (values[i] === undefined && (best < 0 || doms[i].length < doms[best].length)) best = i;
		if (best < 0) {
			count++;
			if (solutions.length < keep) solutions.push(values.slice() as Value[]);
			if (count >= limit) stopped = true;
			return;
		}
		for (const x of doms[best]) {
			if (nodes >= maxNodes) {
				stopped = true;
				return;
			}
			nodes++;
			values[best] = x;
			if (consistent(best)) {
				const d2 = doms.slice();
				d2[best] = [x];
				const next = forward(best, d2);
				if (next) search(next);
			}
			values[best] = undefined;
			if (stopped) return;
		}
	};
	search(domains);
	return { solutions, count, complete: !stopped, nodes };
}
