/**
 * What the CSP formulation tool computes from its state: the assignment
 * checked against every constraint, the size of the assignment space, and
 * sentences that describe them.
 */
import {
	assignmentFrom,
	assignmentSpace,
	checkAssignment,
	commonDomainSize,
	formatValue,
	type AssignmentReport,
	type Csp,
	type Domains,
	type SolveResult,
	type Value
} from '$lib/theory/csp';
import { formatLarge } from '$lib/theory/search';
import { plural, superscript } from './view';

/** The value after `current` when a region or square is clicked: through the domain, then unassigned. */
export function nextValue(domain: readonly Value[], current: Value | undefined): Value | undefined {
	if (!domain.length) return undefined;
	if (current === undefined) return domain[0];
	const i = domain.indexOf(current);
	return i < 0 || i === domain.length - 1 ? undefined : domain[i + 1];
}

/** The record with `name` set to `value` (or removed when undefined). */
export function withValue(
	record: Readonly<Record<string, Value>>,
	name: string,
	value: Value | undefined
): Record<string, Value> {
	const out = { ...record };
	if (value === undefined) delete out[name];
	else out[name] = value;
	return out;
}

/** Only the entries of `record` that name variables of `csp` with a value in their domain. */
export function cleanRecord(
	csp: Csp,
	record: Readonly<Record<string, Value>>
): Record<string, Value> {
	const out: Record<string, Value> = {};
	for (const v of csp.variables) {
		const x = record[v.name];
		if (x !== undefined && v.domain.includes(x)) out[v.name] = x;
	}
	return out;
}

export interface Analysis {
	assignment: (Value | undefined)[];
	report: AssignmentReport;
	/** Variable pairs (i < j) of violated binary constraints. */
	violatedPairs: [number, number][];
}

export function analyze(csp: Csp, record: Readonly<Record<string, Value>>): Analysis {
	const assignment = assignmentFrom(csp, record) as (Value | undefined)[];
	const report = checkAssignment(csp, assignment);
	const violatedPairs: [number, number][] = [];
	for (const id of report.violated) {
		const c = csp.constraints[id];
		if (c.scope.length !== 2) continue;
		const [a, b] = [Math.min(...c.scope), Math.max(...c.scope)];
		if (!violatedPairs.some(([x, y]) => x === a && y === b)) violatedPairs.push([a, b]);
	}
	return { assignment, report, violatedPairs };
}

/** "3⁷ = 2,187" when all domains have size d, else "4 × 3 × 4 = 48" (shortened when long). */
export function spaceText(domains: Domains): string {
	const total = assignmentSpace(domains);
	const value = formatLarge(total);
	const d = commonDomainSize(domains);
	if (d !== null) return `${d}${superscript(domains.length)} = ${value}`;
	const sizes = domains.map((x) => x.length);
	const product =
		sizes.length <= 8
			? sizes.join(' × ')
			: `${sizes.slice(0, 3).join(' × ')} × … × ${sizes[sizes.length - 1]}`;
	return `${product} = ${value}`;
}

/** "18 solutions", "at least 1,000 solutions", "no solution". */
export function solutionsText(r: SolveResult): string {
	if (r.count === 0) return r.complete ? 'No solution' : 'No solution found yet (search stopped)';
	return r.complete ? plural(r.count, 'solution') : `At least ${plural(r.count, 'solution')}`;
}

/** One sentence about an assignment: a solution, violated constraints, or partial and consistent. */
export function statusSentence(csp: Csp, a: Analysis): string {
	const { report } = a;
	const n = csp.variables.length;
	if (report.solution) return 'Complete and consistent: a solution.';
	const parts: string[] = [];
	if (report.assigned === 0)
		return `Empty assignment: none of the ${plural(n, 'variable')} has a value.`;
	parts.push(
		report.complete ? 'Complete' : `${report.assigned} of ${plural(n, 'variable')} assigned`
	);
	if (report.outside.length)
		parts.push(
			`${report.outside.map((i) => `${csp.variables[i].name} = ${formatValue(a.assignment[i]!)}`).join(', ')} not in the domain`
		);
	if (report.violated.length)
		parts.push(
			`${plural(report.violated.length, 'constraint')} violated: ${report.violated.map((i) => csp.constraints[i].label).join('; ')}`
		);
	else if (!report.outside.length) parts.push('consistent so far');
	return `${parts.join('; ')}.`;
}

/** Ids of constraints on variable `v`. */
export function constraintsOnVariable(csp: Csp, v: number): number[] {
	return csp.constraints.filter((c) => c.scope.includes(v)).map((c) => c.id);
}
