/**
 * What the CSP structure tool shows: the tree algorithm's run for a root,
 * the linear order with each variable's values at a step (slide 46), and the
 * cases of cutset conditioning.
 */
import {
	cutsetConditioning,
	solveTree,
	treeDiagnostics,
	type Csp,
	type CutsetResult,
	type TreeSolve,
	type Value
} from '$lib/theory/csp';
import type { Diagnostic } from '$lib/theory/diagnostics';
import type { Pick } from './state';

/** The root's index: the named variable, else the first one. */
export function rootIndex(csp: Csp, root: string): number {
	const i = csp.variables.findIndex((v) => v.name === root);
	return i < 0 ? 0 : i;
}

export function runTree(
	csp: Csp,
	root: string,
	pick: Pick
): { solve: TreeSolve | null; diagnostics: Diagnostic[] } {
	const diagnostics = treeDiagnostics(csp);
	if (diagnostics.length) return { solve: null, diagnostics };
	return { solve: solveTree(csp, rootIndex(csp, root), { pick }), diagnostics };
}

export function runCutset(csp: Csp, cutset: readonly string[], pick: Pick): CutsetResult {
	const idx = cutset.map((n) => csp.variables.findIndex((v) => v.name === n)).filter((i) => i >= 0);
	return cutsetConditioning(csp, idx, { pick });
}

export interface LinearNode {
	variable: number;
	name: string;
	/** Position in the order (0 = root). */
	position: number;
	/** Position of the parent, or null. */
	parent: number | null;
	values: { value: Value; removed: boolean; chosen: boolean }[];
	current: boolean;
}

/** The variables in order with their values at `step`: removed values crossed, chosen ones circled. */
export function linearAt(
	csp: Csp,
	solve: TreeSolve,
	step: number
): { nodes: LinearNode[]; arc: [number, number] | null } {
	const s = solve.steps[Math.max(0, Math.min(step, solve.steps.length - 1))];
	let assignment: readonly (Value | undefined)[] = csp.variables.map(() => undefined);
	for (let k = 0; k <= step && k < solve.steps.length; k++) {
		const t = solve.steps[k];
		if (t.kind === 'assign' || t.kind === 'done') assignment = t.assignment;
	}
	const start = solve.steps[0].domains;
	const pos = new Map(solve.order.map((v, i) => [v, i]));
	const currentVar =
		s.kind === 'remove' ? s.parent : s.kind === 'assign' || s.kind === 'fail' ? s.variable : null;
	const nodes = solve.order.map((v, i) => {
		const p = solve.parent[v];
		return {
			variable: v,
			name: csp.variables[v].name,
			position: i,
			parent: p === null ? null : pos.get(p)!,
			values: start[v].map((x) => ({
				value: x,
				removed: !s.domains[v].includes(x),
				chosen: assignment[v] === x
			})),
			current: currentVar === v
		};
	});
	const arc: [number, number] | null =
		s.kind === 'remove' ? [pos.get(s.parent)!, pos.get(s.variable)!] : null;
	return { nodes, arc };
}

/** The cutset variables' values of a case as text: "SA = red". */
export function caseText(csp: Csp, r: CutsetResult, k: number): string {
	return r.cutset.map((v, i) => `${csp.variables[v].name} = ${r.cases[k].values[i]}`).join(', ');
}
