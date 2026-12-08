/**
 * Arc consistency on a constraint network (CSPs and Arc Consistency, slides
 * 9–16): arcs ⟨X, r(X, Ȳ)⟩ join a variable X to a constraint r on X and the
 * other variables Ȳ. The slides state the rules but print no algorithm; this
 * follows the textbook's generalized arc consistency with a to-do set of arcs:
 *
 * ```
 * make every variable domain consistent (unary constraints, slides 7–8)
 * TDA := every arc ⟨X, c⟩ of the network
 * while TDA is not empty
 *     select and remove the first arc ⟨X, c⟩
 *     ND := the values x of dom(X) with some ȳ ∈ dom(Ȳ) such that c(x, ȳ)
 *     if ND ≠ dom(X)
 *         add to TDA every ⟨Z, c′⟩ with X ∈ Ȳ of c′ (Z ≠ X), c′ ≠ c, not already in TDA
 *         dom(X) := ND
 * ```
 *
 * Defaults where the slides are silent:
 * - TDA starts with the arcs in constraint order, for each constraint its
 *   variables in the order they appear; it is a FIFO list, and an arc
 *   already in it is not added again. Arcs are added in constraint order.
 * - The revisit rule is the textbook's: "c′ ≠ c" leaves out the other arcs
 *   of the constraint just used (the values X lost had no support in them,
 *   so they supported nothing there). `revisit: 'all'` follows slide 14 as
 *   written, which adds those arcs too.
 * - Domain splitting (slide 16) splits the first variable, in variable
 *   order, with more than one value: the first ⌈k/2⌉ values, then the rest.
 *   After a split only the arcs ⟨Z, c⟩ of the split variable's constraints
 *   (Z ≠ X) go back on TDA: the other arcs are still consistent, so there is
 *   no need to restart from scratch. `restart: true` puts every arc back.
 * - The run does not stop at an empty domain unless `stopOnEmpty` is set.
 */
import { revise } from './consistency';
import { domainConsistency, initialDomains, toBinary } from './model';
import type { Csp, Domains, Value } from './types';

/** An arc ⟨X, c⟩: a variable and one of its constraints. */
export interface PmArc {
	variable: number;
	constraint: number;
}

export type RevisitRule = 'other' | 'all';
export type Outcome = 'empty' | 'unique' | 'several';

export interface GacOptions {
	/** Starting domains (default: the CSP's). */
	domains?: Domains;
	/** 'other': c′ ≠ c (textbook, default); 'all': slide 14 as written. */
	revisit?: RevisitRule;
	/** Split a domain when arc consistency leaves some with several values. */
	split?: boolean;
	/** After a split, put every arc back (default: only the arcs of the split variable). */
	restart?: boolean;
	stopOnEmpty?: boolean;
	/** Arc checks before the run stops (default 3000). */
	maxChecks?: number;
	/** Split-tree nodes before the run stops (default 200). */
	maxNodes?: number;
}

export const DEFAULT_MAX_CHECKS = 3000;
export const DEFAULT_MAX_SPLIT_NODES = 200;
/** Value combinations the support searches of one run may try (n-ary constraints). */
export const MAX_GAC_TUPLES = 200_000;

/**
 * What stopped a run early: the arc checks, the split-tree nodes, or the
 * support searches. A support search that runs out of tuples cannot prove a
 * value has no support, so the run stops there rather than report domains
 * (or "solutions") that are not arc consistent.
 */
export type GacLimit = 'checks' | 'nodes' | 'tuples';

export interface SplitNode {
	id: number;
	parent: number | null;
	/** The variable split to make this node, and the half it keeps (null for the root). */
	variable: number | null;
	half: Value[] | null;
	/** Domains when arc consistency on this node finished (null while running). */
	domains: Domains | null;
	outcome: Outcome | null;
	children: number[];
	firstStep: number;
	lastStep: number;
}

interface StepBase {
	domains: Domains;
	/** TDA after the step, first arc first. */
	todo: PmArc[];
	/** Split-tree node being worked on. */
	node: number;
	/** Arc checks so far. */
	checks: number;
}

export type GacStep = StepBase &
	(
		| { kind: 'domain'; variable: number; constraint: number; removed: Value[] }
		| { kind: 'init' }
		| {
				kind: 'arc';
				arc: PmArc;
				kept: { value: Value; support: Value[] }[];
				removed: Value[];
				/** Arcs put on TDA (not already there). */
				added: PmArc[];
				/** Arcs the rule asks for that were already on TDA. */
				already: PmArc[];
		  }
		| { kind: 'outcome'; outcome: Outcome; empty: number | null }
		| { kind: 'split'; variable: number; halves: [Value[], Value[]] }
		| { kind: 'branch'; variable: number; half: Value[]; added: PmArc[] }
		| {
				kind: 'end';
				result: 'done' | 'limit';
				/** Which limit stopped the run (null when it finished). */
				limit: GacLimit | null;
				solutions: Value[][];
		  }
	);

export interface GacResult {
	csp: Csp;
	steps: GacStep[];
	tree: SplitNode[];
	/** Domains when arc consistency first finished (before any split). */
	domains: Domains;
	outcome: Outcome;
	/** Solutions found by splitting (each domain a single value). */
	solutions: Value[][];
	/** Arc checks in all. */
	checks: number;
	limited: boolean;
	limit: GacLimit | null;
}

class Stop extends Error {
	constructor(readonly limit: GacLimit) {
		super(limit);
	}
}

type DistOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** Every arc ⟨X, c⟩ of the network (non-unary constraints), in constraint order. */
export function networkArcs(csp: Csp): PmArc[] {
	const out: PmArc[] = [];
	for (const c of csp.constraints)
		if (c.scope.length > 1) for (const v of c.scope) out.push({ variable: v, constraint: c.id });
	return out;
}

/** The outcome of arc consistency (slide 15). */
export function outcomeOf(domains: Domains): { outcome: Outcome; empty: number | null } {
	const empty = domains.findIndex((d) => d.length === 0);
	if (empty >= 0) return { outcome: 'empty', empty };
	return { outcome: domains.every((d) => d.length === 1) ? 'unique' : 'several', empty: null };
}

/** Arcs to revisit when dom(x) shrank while processing ⟨x, c⟩. */
export function revisitArcs(csp: Csp, x: number, c: number, rule: RevisitRule): PmArc[] {
	const out: PmArc[] = [];
	for (const k of csp.constraints) {
		if (k.scope.length < 2 || !k.scope.includes(x)) continue;
		if (rule === 'other' && k.id === c) continue;
		for (const z of k.scope) if (z !== x) out.push({ variable: z, constraint: k.id });
	}
	return out;
}

/** Splits a domain in half: the first ⌈k/2⌉ values, then the rest. */
export function splitDomain(values: readonly Value[]): [Value[], Value[]] {
	const mid = Math.ceil(values.length / 2);
	return [values.slice(0, mid), values.slice(mid)];
}

/** Generalized arc consistency with the to-do arc set, then (optionally) domain splitting. */
export function gac(source: Csp, options: GacOptions = {}): GacResult {
	const csp = toBinary(source);
	const rule = options.revisit ?? 'other';
	const maxChecks = options.maxChecks ?? DEFAULT_MAX_CHECKS;
	const maxNodes = options.maxNodes ?? DEFAULT_MAX_SPLIT_NODES;
	const steps: GacStep[] = [];
	const tree: SplitNode[] = [];
	const solutions: Value[][] = [];
	let checks = 0;
	let domains: Value[][] = (options.domains ?? initialDomains(csp)).map((d) => [...d]);
	let todo: PmArc[] = [];
	let node = 0;
	let firstDomains: Domains | null = null;
	let firstOutcome: Outcome | null = null;
	const budget = { left: MAX_GAC_TUPLES };

	const push = (s: DistOmit<GacStep, keyof StepBase>) =>
		steps.push({ ...s, domains, todo: todo.slice(), node, checks } as GacStep);
	const same = (a: PmArc, b: PmArc) => a.variable === b.variable && a.constraint === b.constraint;

	const newNode = (parent: number | null, variable: number | null, half: Value[] | null) => {
		const t: SplitNode = {
			id: tree.length,
			parent,
			variable,
			half,
			domains: null,
			outcome: null,
			children: [],
			firstStep: steps.length,
			lastStep: steps.length
		};
		tree.push(t);
		if (parent !== null) tree[parent].children.push(t.id);
		return t;
	};

	function runArcs() {
		while (todo.length) {
			if (checks >= maxChecks) throw new Stop('checks');
			const arc = todo.shift()!;
			checks++;
			const c = csp.constraints[arc.constraint];
			const r = revise(c, c.scope.indexOf(arc.variable), domains, budget);
			if (budget.left <= 0) throw new Stop('tuples');
			const added: PmArc[] = [];
			const already: PmArc[] = [];
			if (r.removed.length) {
				for (const a of revisitArcs(csp, arc.variable, arc.constraint, rule)) {
					if (todo.some((t) => same(t, a)) || added.some((t) => same(t, a))) already.push(a);
					else added.push(a);
				}
				todo.push(...added);
				domains = domains.slice();
				domains[arc.variable] = domains[arc.variable].filter((x) => !r.removed.includes(x));
			}
			push({ kind: 'arc', arc, kept: r.kept, removed: r.removed, added, already });
			if (options.stopOnEmpty && domains[arc.variable].length === 0) {
				todo = [];
				break;
			}
		}
	}

	function finish(t: SplitNode) {
		const o = outcomeOf(domains);
		t.domains = domains;
		t.outcome = o.outcome;
		push({ kind: 'outcome', outcome: o.outcome, empty: o.empty });
		t.lastStep = steps.length - 1;
		if (firstDomains === null) {
			firstDomains = domains;
			firstOutcome = o.outcome;
		}
		if (o.outcome === 'unique') solutions.push(domains.map((d) => d[0]));
		return o.outcome;
	}

	function splitAt(t: SplitNode) {
		const x = domains.findIndex((d) => d.length > 1);
		const halves = splitDomain(domains[x]);
		push({ kind: 'split', variable: x, halves });
		const saved = domains;
		for (const half of halves) {
			if (tree.length >= maxNodes) throw new Stop('nodes');
			domains = saved.slice();
			domains[x] = half;
			const child = newNode(t.id, x, half);
			node = child.id;
			todo = options.restart
				? networkArcs(csp)
				: csp.constraints
						.filter((c) => c.scope.length > 1 && c.scope.includes(x))
						.flatMap((c) =>
							c.scope.filter((z) => z !== x).map((z) => ({ variable: z, constraint: c.id }))
						);
			push({ kind: 'branch', variable: x, half, added: todo.slice() });
			child.firstStep = steps.length - 1;
			runArcs();
			if (finish(child) === 'several') splitAt(child);
			child.lastStep = steps.length - 1;
			node = t.id;
		}
	}

	const root = newNode(null, null, null);
	let limit: GacLimit | null = null;
	try {
		const dc = domainConsistency(csp, domains);
		for (const r of dc.removals) {
			domains = domains.slice();
			domains[r.variable] = domains[r.variable].filter((x) => !r.values.includes(x));
			push({ kind: 'domain', variable: r.variable, constraint: r.constraint, removed: r.values });
		}
		todo = networkArcs(csp);
		push({ kind: 'init' });
		runArcs();
		if (finish(root) === 'several' && options.split) splitAt(root);
	} catch (e) {
		if (!(e instanceof Stop)) throw e;
		limit = e.limit;
		todo = [];
	}
	root.lastStep = steps.length - 1;
	push({
		kind: 'end',
		result: limit ? 'limit' : 'done',
		limit,
		solutions: solutions.slice()
	});
	return {
		csp,
		steps,
		tree,
		domains: firstDomains ?? domains,
		outcome: firstOutcome ?? outcomeOf(domains).outcome,
		solutions,
		checks,
		limited: limit !== null,
		limit
	};
}
