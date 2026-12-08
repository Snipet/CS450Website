/**
 * What the backtracking tool shows at a step: the search tree (assignments
 * tried, with the untried consistent values of the open levels), the domain
 * table (one row per assignment on the path, slide 32), the pseudocode line,
 * and facts about the size of the search (slides 13–14).
 */
import {
	AUSTRALIA_VARIABLES,
	backtrack,
	onPathAt,
	parseAssignments,
	type BacktrackResult,
	type BtStep,
	type Csp,
	type Value
} from '$lib/theory/csp';
import { layoutTree } from '$lib/components/search';
import type { Diagnostic } from '$lib/theory/diagnostics';
import type { DomainRow } from '$lib/tools/csp/view';
import type { BacktrackingScenario } from './state';

/** Runs the search for the tool's settings; problems in "Assign first" are diagnostics. */
export function runSearch(
	csp: Csp,
	s: Pick<
		BacktrackingScenario,
		'variableOrdering' | 'valueOrdering' | 'inference' | 'first' | 'all'
	>
): { run: BacktrackResult; diagnostics: Diagnostic[] } {
	const parsed = parseAssignments(csp, s.first, 'first');
	const run = backtrack(csp, {
		variableOrdering: s.variableOrdering,
		valueOrdering: s.valueOrdering,
		inference: s.inference,
		first: parsed.diagnostics.length ? [] : parsed.assignments,
		all: s.all
	});
	return { run, diagnostics: parsed.diagnostics };
}

export type TreeStatus =
	'root' | 'path' | 'rejected' | 'wipeout' | 'failed' | 'solution' | 'pending';

export interface TreeItem {
	/** Node id, or −1, −2, … for untried values. */
	id: number;
	parent: number | null;
	label: string;
	variable: number | null;
	value: Value | null;
	status: TreeStatus;
}

export interface TreeView {
	items: TreeItem[];
	/** The node the step is about. */
	current: number;
	/** Nodes left out (beyond `maxNodes`). */
	hidden: number;
}

/** The search tree at `step`: nodes created so far plus the untried consistent values on the path. */
export function treeAt(
	run: BacktrackResult,
	step: number,
	options: { rejected?: boolean; maxNodes?: number } = {}
): TreeView {
	const showRejected = options.rejected ?? true;
	const maxNodes = options.maxNodes ?? 500;
	const s = run.steps[Math.max(0, Math.min(step, run.steps.length - 1))];
	const csp = run.csp;
	const solutionAt = new Map<number, number>();
	run.steps.forEach((x, i) => {
		if (x.kind === 'solution') solutionAt.set(x.node, i);
	});
	const items: TreeItem[] = [];
	let hidden = 0;
	const label = (v: number | null, x: Value | null) =>
		v === null ? '{ }' : `${csp.variables[v].name}=${x}`;
	const shown = new Set<number>();
	for (const n of run.nodes) {
		if (n.created > step) break;
		if (n.outcome === 'inconsistent' && !showRejected) continue;
		if (n.parent !== null && !shown.has(n.parent)) continue;
		if (items.length >= maxNodes) {
			hidden++;
			continue;
		}
		let status: TreeStatus;
		const sol = solutionAt.get(n.id);
		if (n.parent === null) status = 'root';
		else if (n.outcome === 'inconsistent') status = 'rejected';
		else if (sol !== undefined && sol <= step) status = 'solution';
		else if (n.outcome === 'wipeout' && step > n.created) status = 'wipeout';
		else if (onPathAt(n, step)) status = 'path';
		else status = 'failed';
		items.push({
			id: n.id,
			parent: n.parent,
			label: label(n.variable, n.value),
			variable: n.variable,
			value: n.value,
			status
		});
		shown.add(n.id);
	}
	// Untried consistent values of the levels on the path (dashed on the slides' tree figures).
	let pid = -1;
	for (const id of s.path) {
		const p = run.nodes[id];
		if (p.orderedAt === null || p.orderedAt > step || p.childVariable === null || !shown.has(id))
			continue;
		const tried = new Set(
			run.nodes.filter((c) => c.parent === id && c.created <= step).map((c) => String(c.value))
		);
		for (const x of p.consistentValues) {
			if (tried.has(String(x))) continue;
			items.push({
				id: pid--,
				parent: id,
				label: label(p.childVariable, x),
				variable: p.childVariable,
				value: x,
				status: 'pending'
			});
		}
	}
	return { items, current: s.node, hidden };
}

/**
 * Positions of a tree view's nodes (tidy tree, children in order); `width`
 * gives each box's width and `height` the row height.
 */
export function layoutTreeView(
	view: TreeView,
	width: (it: TreeItem) => number,
	height: number
): { pos: Map<number, { x: number; y: number }>; width: number; height: number } {
	const byId = new Map(view.items.map((it) => [it.id, it]));
	const pos = new Map<number, { x: number; y: number }>();
	const root = view.items.find((it) => it.parent === null);
	if (!root) return { pos, width: 0, height: 0 };
	// layoutTree wants non-negative ids: shift them.
	const shift = view.items.length + 1;
	const nodes = view.items.map((it) => ({
		id: it.id + shift,
		parent: it.parent === null ? null : it.parent + shift
	}));
	const l = layoutTree(nodes, root.id + shift, {
		width: (id) => width(byId.get(id - shift)!),
		hGap: 10,
		vGap: 30,
		levelHeight: height
	});
	for (const [id, p] of l.pos) pos.set(id - shift, p);
	return { pos, width: l.width, height: l.height };
}

/** Domain-table rows for the path at `step` (Constraint Satisfaction Problems, slide 32). */
export function rowsAt(run: BacktrackResult, step: number): DomainRow[] {
	const s = run.steps[Math.max(0, Math.min(step, run.steps.length - 1))];
	const csp = run.csp;
	const assigned: (Value | undefined)[] = csp.variables.map(() => undefined);
	return s.path.map((id, k) => {
		const n = run.nodes[id];
		if (n.variable !== null) assigned[n.variable] = n.value!;
		const last = k === s.path.length - 1;
		const removed =
			last && s.kind === 'infer'
				? csp.variables.map((_, v) => s.pruned.find((p) => p.variable === v)?.values)
				: undefined;
		return {
			label: n.variable === null ? 'Start' : `${csp.variables[n.variable].name} = ${n.value}`,
			domains: last ? s.domains : n.domains,
			assigned: assigned.slice(),
			removed,
			current: last
		};
	});
}

/** Pseudocode lines (1-based) of RECURSIVE-BACKTRACKING with the inference line of slide 26. */
export const PSEUDOCODE: readonly string[] = [
	'function RECURSIVE-BACKTRACKING(assignment, csp)',
	'   if assignment is complete then return assignment',
	'   var ← SELECT-UNASSIGNED-VARIABLE(VARIABLES[csp], assignment, csp)',
	'   for each value in ORDER-DOMAIN-VALUES(var, assignment, csp)',
	'      if value is consistent with assignment given CONSTRAINTS[csp]',
	'         add {var = value} to assignment',
	'         apply inference (forward checking or arc consistency)',
	'         result ← RECURSIVE-BACKTRACKING(assignment, csp)',
	'         if result ≠ failure then return result',
	'         remove {var = value} from assignment',
	'   return failure'
];

/** The pseudocode line a step executes (null for the end of the run). */
export function lineOf(s: BtStep | undefined): number | null {
	if (!s) return null;
	switch (s.kind) {
		case 'start':
			return 1;
		case 'solution':
			return 2;
		case 'select':
			return 3;
		case 'order':
			return 4;
		case 'try':
			return s.consistent ? 6 : 5;
		case 'infer':
			return 7;
		case 'undo':
			return 10;
		case 'fail':
			return 11;
		case 'end':
			return null;
	}
}

/** The variable a step is about (drawn as current), or null. */
export function variableAt(s: BtStep | undefined): number | null {
	if (!s) return null;
	return 'variable' in s ? s.variable : null;
}

/** How to draw the CSP: the map, a board (variables Q1 … Qn with columns 1 … n), or its constraint graph. */
export function drawingOf(
	csp: Csp
): { kind: 'map' } | { kind: 'queens'; n: number } | { kind: 'graph' } {
	const names = csp.variables.map((v) => v.name);
	if (
		names.length === AUSTRALIA_VARIABLES.length &&
		AUSTRALIA_VARIABLES.every((x) => names.includes(x))
	)
		return { kind: 'map' };
	const n = names.length;
	if (
		n >= 4 &&
		n <= 12 &&
		names.every((x, i) => x === `Q${i + 1}`) &&
		csp.variables.every((v) => v.domain.every((x) => typeof x === 'number' && x >= 1 && x <= n))
	)
		return { kind: 'queens', n };
	return { kind: 'graph' };
}

export interface SearchFacts {
	n: number;
	/** Common domain size, or null when the domains differ. */
	m: number | null;
	/** n! · mⁿ: paths in the search tree when any unassigned variable can be chosen (slide 13). */
	paths: bigint;
	/** mⁿ (product of the domain sizes): leaves with a fixed variable order (slide 14). */
	leaves: bigint;
}

export function searchFacts(csp: Csp): SearchFacts {
	const n = csp.variables.length;
	let fact = 1n;
	for (let i = 2; i <= n; i++) fact *= BigInt(i);
	let leaves = 1n;
	for (const v of csp.variables) leaves *= BigInt(v.domain.length);
	const m = csp.variables.every((v) => v.domain.length === csp.variables[0]?.domain.length)
		? (csp.variables[0]?.domain.length ?? null)
		: null;
	return { n, m, paths: fact * leaves, leaves };
}
