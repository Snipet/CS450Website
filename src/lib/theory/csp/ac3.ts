/**
 * AC-3 as printed on Constraint Satisfaction Problems, slide 41, on a binary
 * CSP (arcs X → Y between variables; slides 34–40):
 *
 * ```
 * function AC-3(csp) returns the CSP, possibly with reduced domains
 *    inputs: csp, a binary CSP with variables {X1, X2, …, Xn}
 *    local variables: queue, a queue of arcs, initially all the arcs in csp
 *    while queue is not empty
 *       (Xi, Xj) ← REMOVE-FIRST(queue)
 *       if REMOVE-INCONSISTENT-VALUES(Xi, Xj) then
 *          for each Xk in NEIGHBORS[Xi] do
 *             add (Xk, Xi) to queue
 *
 * function REMOVE-INCONSISTENT-VALUES(Xi, Xj) returns true iff succeeds
 *    removed ← false
 *    for each x in DOMAIN[Xi]
 *       if no value y in DOMAIN[Xj] allows (x,y) to satisfy the constraint Xi ↔ Xj
 *          then delete x from DOMAIN[Xi]; removed ← true
 *    return removed
 * ```
 *
 * As on the slide, every neighbor Xk of Xi is re-added, Xj included (the
 * textbook leaves Xj out: `excludeSource`), and the loop does not stop at an
 * empty domain (`stopOnEmpty`). Defaults where the slide is silent: the queue
 * starts with the arcs (Xi, Xj) for Xi in variable order and Xj in
 * NEIGHBORS[Xi] in variable order; an arc already in the queue is not added
 * a second time. Unary constraints are applied first (domain consistency).
 * With `script`, the listed arcs are checked in that order instead of a
 * queue, as on slides 34–40, and the arcs that would be re-added are listed
 * as needing a recheck.
 */
import type { Diagnostic } from '../diagnostics';
import { domainConsistency, initialDomains, toBinary } from './model';
import type { Csp, Domains, Value } from './types';
import { outcomeOf, type Outcome } from './gac';

/** An arc (Xi, Xj), written Xi → Xj: checking it removes values of Xi. */
export type Arc = readonly [number, number];

export interface Ac3Options {
	domains?: Domains;
	/** Check exactly these arcs, in order, instead of running the queue. */
	script?: readonly Arc[];
	/** Leave Xj out when re-adding (Xk, Xi) (textbook); default false (slide 41). */
	excludeSource?: boolean;
	stopOnEmpty?: boolean;
	/** Arcs removed from the queue before the run stops (default 2000). */
	maxChecks?: number;
}

export const DEFAULT_AC3_CHECKS = 2000;

interface StepBase {
	domains: Domains;
	queue: Arc[];
	checks: number;
}

export type Ac3Step = StepBase &
	(
		| { kind: 'domain'; variable: number; constraint: number; removed: Value[] }
		| { kind: 'init' }
		| {
				kind: 'revise';
				arc: Arc;
				/** Values of Xi kept, each with an allowed value of Xj. */
				kept: { value: Value; support: Value }[];
				removed: Value[];
				/** Arcs (Xk, Xi) added to the queue. */
				added: Arc[];
				/** Arcs (Xk, Xi) already in the queue. */
				already: Arc[];
				/** Script mode: the arcs (Xk, Xi) that need to be rechecked. */
				recheck: Arc[];
		  }
		| { kind: 'end'; outcome: Outcome; empty: number | null; limited: boolean }
	);

export interface Ac3Result {
	csp: Csp;
	steps: Ac3Step[];
	domains: Domains;
	outcome: Outcome;
	/** Binary neighbors of each variable (NEIGHBORS[Xi]). */
	neighbors: number[][];
	checks: number;
	limited: boolean;
	/** Constraints with more than two variables (ignored by AC-3). */
	diagnostics: Diagnostic[];
}

type DistOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** NEIGHBORS[Xi]: variables sharing a binary constraint with Xi, in variable order. */
export function binaryNeighbors(csp: Csp): number[][] {
	const sets = csp.variables.map(() => new Set<number>());
	for (const c of csp.constraints)
		if (c.scope.length === 2) {
			sets[c.scope[0]].add(c.scope[1]);
			sets[c.scope[1]].add(c.scope[0]);
		}
	return sets.map((s) => [...s].sort((a, b) => a - b));
}

/** Every arc of the CSP, (Xi, Xj) for Xi in variable order and Xj in NEIGHBORS[Xi]. */
export function allArcs(csp: Csp): Arc[] {
	return binaryNeighbors(csp).flatMap((nb, i) => nb.map((j) => [i, j] as const));
}

/**
 * REMOVE-INCONSISTENT-VALUES(Xi, Xj) on `domains`: the values of Xi with no
 * allowed value of Xj under every constraint between the two.
 */
export function removeInconsistentValues(
	csp: Csp,
	arc: Arc,
	domains: Domains
): { kept: { value: Value; support: Value }[]; removed: Value[] } {
	const [i, j] = arc;
	const between = csp.constraints.filter(
		(c) => c.scope.length === 2 && c.scope.includes(i) && c.scope.includes(j)
	);
	const kept: { value: Value; support: Value }[] = [];
	const removed: Value[] = [];
	for (const x of domains[i]) {
		const y = domains[j].find((yy) =>
			between.every((c) => {
				const vals = c.scope[0] === i ? [x, yy] : [yy, x];
				return c.check(vals) === true;
			})
		);
		if (y === undefined) removed.push(x);
		else kept.push({ value: x, support: y });
	}
	return { kept, removed };
}

/** Runs AC-3 (or checks the arcs of `script`). */
export function ac3(source: Csp, options: Ac3Options = {}): Ac3Result {
	const csp = toBinary(source);
	const maxChecks = options.maxChecks ?? DEFAULT_AC3_CHECKS;
	const nb = binaryNeighbors(csp);
	const diagnostics: Diagnostic[] = csp.constraints
		.filter((c) => c.scope.length > 2)
		.map((c) => ({
			severity: 'warning' as const,
			message: `AC-3 works on binary constraints; ${c.label} has ${c.scope.length} variables and is left out.`,
			span: c.span
		}));
	let domains: Value[][] = (options.domains ?? initialDomains(csp)).map((d) => [...d]);
	let queue: Arc[] = [];
	let checks = 0;
	const steps: Ac3Step[] = [];
	const push = (s: DistOmit<Ac3Step, keyof StepBase>) =>
		steps.push({ ...s, domains, queue: queue.slice(), checks } as Ac3Step);
	const same = (a: Arc, b: Arc) => a[0] === b[0] && a[1] === b[1];

	const dc = domainConsistency(csp, domains);
	for (const r of dc.removals) {
		domains = domains.slice();
		domains[r.variable] = domains[r.variable].filter((x) => !r.values.includes(x));
		push({ kind: 'domain', variable: r.variable, constraint: r.constraint, removed: r.values });
	}

	const script = options.script;
	queue = script ? script.slice() : allArcs(csp);
	push({ kind: 'init' });
	let limited = false;
	while (queue.length) {
		if (checks >= maxChecks) {
			limited = true;
			break;
		}
		const arc = queue.shift()!;
		checks++;
		const [i, j] = arc;
		const r = removeInconsistentValues(csp, arc, domains);
		const added: Arc[] = [];
		const already: Arc[] = [];
		const recheck: Arc[] = [];
		if (r.removed.length) {
			domains = domains.slice();
			domains[i] = domains[i].filter((x) => !r.removed.includes(x));
			for (const k of nb[i]) {
				if (options.excludeSource && k === j) continue;
				const a: Arc = [k, i];
				if (script) recheck.push(a);
				else if (queue.some((q) => same(q, a))) already.push(a);
				else {
					added.push(a);
					queue.push(a);
				}
			}
		}
		push({ kind: 'revise', arc, kept: r.kept, removed: r.removed, added, already, recheck });
		if (options.stopOnEmpty && domains[i].length === 0) {
			queue = [];
			break;
		}
	}
	const o = outcomeOf(domains);
	push({ kind: 'end', outcome: o.outcome, empty: o.empty, limited });
	return { csp, steps, domains, outcome: o.outcome, neighbors: nb, checks, limited, diagnostics };
}

/** "SA → NSW". */
export const arcText = (csp: Csp, arc: Arc): string =>
	`${csp.variables[arc[0]].name} → ${csp.variables[arc[1]].name}`;

/**
 * Parses a list of arcs such as "SA → NSW, NSW -> SA, V NSW" (arrows `→`,
 * `->`, `-` or a space; arcs separated by commas or line breaks). Each arc
 * needs a binary constraint between its variables.
 */
export function parseArcList(csp: Csp, text: string): { arcs: Arc[]; diagnostics: Diagnostic[] } {
	const diagnostics: Diagnostic[] = [];
	const arcs: Arc[] = [];
	const nb = binaryNeighbors(toBinary(csp));
	const index = new Map(csp.variables.map((v, i) => [v.name, i]));
	const re = /[^,;\n]+/g;
	let m: RegExpExecArray | null;
	while ((m = re.exec(text))) {
		const raw = m[0];
		if (!raw.trim()) continue;
		const start = m.index + raw.search(/\S/);
		const end = m.index + raw.trimEnd().length;
		const span = { start, end, source: 'arcs' };
		const parts = raw
			.trim()
			.split(/\s*(?:→|->|-|\s)\s*/)
			.filter(Boolean);
		if (parts.length !== 2) {
			diagnostics.push({
				severity: 'error',
				message: `Write an arc as "X → Y": "${raw.trim()}".`,
				span
			});
			continue;
		}
		const [a, b] = parts.map((p) => index.get(p));
		if (a === undefined || b === undefined) {
			const bad = a === undefined ? parts[0] : parts[1];
			diagnostics.push({ severity: 'error', message: `${bad} is not a variable.`, span });
			continue;
		}
		if (!nb[a].includes(b)) {
			diagnostics.push({
				severity: 'error',
				message: `There is no binary constraint between ${parts[0]} and ${parts[1]}.`,
				span
			});
			continue;
		}
		arcs.push([a, b]);
	}
	if (arcs.length > 200)
		diagnostics.push({
			severity: 'error',
			message: 'At most 200 arcs.',
			span: { start: 0, end: text.length, source: 'arcs' }
		});
	return { arcs, diagnostics };
}
