/**
 * Sentences for the steps of the tree-structured CSP algorithm (Constraint
 * Satisfaction Problems, slides 44–46).
 *
 * | Step   | Sentence                                                                                     |
 * | ------ | -------------------------------------------------------------------------------------------- |
 * | order  | Root A; order A, B, C, D, E, F: every node’s parent precedes it.                              |
 * | unary  | Unary constraints first (domain consistency): A loses red.                                    |
 * | remove | Backward removal, D → F: D loses blue (no value of F allows it).                              |
 * | assign | Forward assignment: D = red, the first value of {red, green} consistent with B = blue.       |
 * | done   | Every variable has a value: A = red, B = blue, … (no backtracking).                           |
 * | fail   | dom(B) is empty: the CSP has no solution.                                                     |
 */
import { formatDomain, formatValue, type Csp, type TreeSolve } from '$lib/theory/csp';
import { valuesText } from '$lib/tools/csp/view';

const name = (csp: Csp, v: number) => csp.variables[v].name;

export function describeTreeStep(
	csp: Csp,
	run: TreeSolve,
	index: number,
	pick: 'first' | 'last' = 'first'
): string {
	const s = run.steps[Math.max(0, Math.min(index, run.steps.length - 1))];
	if (!s) return 'No steps.';
	switch (s.kind) {
		case 'order': {
			const order = run.order.map((v) => name(csp, v)).join(', ');
			return `Root ${name(csp, run.order[0])}; order ${order}: every node’s parent precedes it.`;
		}
		case 'unary':
			return `Unary constraints first (domain consistency): ${s.removals
				.map((r) => `${name(csp, r.variable)} loses ${valuesText(r.values)}`)
				.join('; ')}.`;
		case 'remove': {
			const p = name(csp, s.parent);
			const x = name(csp, s.variable);
			return s.removed.length
				? `Backward removal, ${p} → ${x}: ${p} loses ${valuesText(s.removed)} (no value of ${x} allows it).`
				: `Backward removal, ${p} → ${x}: consistent, every value of ${p} has an allowed value of ${x}.`;
		}
		case 'fail':
			return `dom(${name(csp, s.variable)}) is empty: the CSP has no solution.`;
		case 'assign': {
			const x = name(csp, s.variable);
			const p = run.parent[s.variable];
			const which = pick === 'last' ? 'last' : 'first';
			if (p === null)
				return `Forward assignment: ${x} = ${formatValue(s.value)}, the ${which} value of ${formatDomain(s.domains[s.variable])}${run.order[0] === s.variable ? ' (the root)' : ' (the first of its component)'}.`;
			return `Forward assignment: ${x} = ${formatValue(s.value)}, the ${which} value of ${formatDomain(s.choices)} consistent with ${name(csp, p)} = ${formatValue(s.assignment[p]!)}.`;
		}
		case 'done':
			return `Every variable has a value: ${run.order.map((v) => `${name(csp, v)} = ${formatValue(s.assignment[v]!)}`).join(', ')}. No backtracking was needed.`;
	}
}
