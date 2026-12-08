/**
 * The ordering heuristics at a partial assignment (Constraint Satisfaction
 * Problems, slides 20–25): what SELECT-UNASSIGNED-VARIABLE and
 * ORDER-DOMAIN-VALUES see once some variables have values. The answers are
 * read off `backtrack` itself, so they are the backtracking tool's: the given
 * assignments are its `first` script, one per level, and the run stops right
 * after the next variable is selected and its values ordered (before any
 * value is tried).
 *
 * The defaults are backtrack's (no inference):
 * - legal values: the domain values consistent with the assignment;
 * - degree (most constraining variable): the number of unassigned variables
 *   a variable shares a constraint with;
 * - ties between variables go to the one listed first; MRV with the degree
 *   tie-breaker (slide 22) narrows MRV's ties by degree, then by list order;
 * - least constraining value sorts the legal values by the values they rule
 *   out in the unassigned neighbors' legal values, ties in domain order; values
 *   inconsistent with the assignment come last (ruledOut null).
 */
import {
	backtrack,
	type BtStep,
	type Candidate,
	type ValueRank,
	type VariableOrdering
} from './backtracking';
import { checkAssignment } from './model';
import type { Csp, Domains, Value } from './types';

/** Assignments made so far, in the order made. */
export type PartialAssignment = readonly { variable: number; value: Value }[];

export interface VariableChoice {
	/** The variable picked. */
	variable: number;
	/** The variables tied at the deciding criterion, in variable order (empty when one was best). */
	tied: number[];
}

export interface OrderingState {
	/** Legal values of every variable (an assigned one: its value). */
	legal: Domains;
	/** The unassigned variables in variable order: legal values left and unassigned neighbors. */
	candidates: Candidate[];
	/** Minimum remaining values alone; `tied` lists the variables with the fewest legal values when several have. */
	mrv: VariableChoice;
	/** Most constraining variable (degree) alone. */
	degree: VariableChoice;
	/** MRV with the degree as tie-breaker; `tied` lists the variables still tied after the degree. */
	mrvDegree: VariableChoice;
}

type SelectStep = Extract<BtStep, { kind: 'select' }>;
type OrderStep = Extract<BtStep, { kind: 'order' }>;

/**
 * A script entry that only selects its variable: '' is never a domain value
 * (values are numbers or words), so backtrack moves no value to the front.
 */
const SELECT_ONLY = '';

/** The partial assignment as an Assignment, or null if it is inconsistent, repeats a variable, or is complete. */
function usable(csp: Csp, partial: PartialAssignment): (Value | undefined)[] | null {
	const values: (Value | undefined)[] = csp.variables.map(() => undefined);
	for (const { variable, value } of partial) {
		if (variable < 0 || variable >= csp.variables.length || values[variable] !== undefined)
			return null;
		values[variable] = value;
	}
	const report = checkAssignment(csp, values);
	if (!report.consistent || report.complete) return null;
	return values;
}

/** The select and order steps of the level after the script. */
function levelAfter(
	csp: Csp,
	first: PartialAssignment,
	tried: number,
	variableOrdering: VariableOrdering
): { select: SelectStep; order: OrderStep } {
	const run = backtrack(csp, {
		variableOrdering,
		valueOrdering: 'lcv',
		inference: 'none',
		first,
		maxTried: tried
	});
	let select: SelectStep | null = null;
	let order: OrderStep | null = null;
	for (const s of run.steps) {
		if (s.kind === 'select') select = s;
		else if (s.kind === 'order') order = s;
	}
	return { select: select!, order: order! };
}

const choice = (s: SelectStep): VariableChoice => ({ variable: s.variable, tied: s.tied });

/**
 * The variable-ordering heuristics after the assignments in `partial`; null
 * when the assignment is inconsistent, assigns a variable twice, or is
 * complete.
 */
export function orderingAt(csp: Csp, partial: PartialAssignment): OrderingState | null {
	if (!usable(csp, partial)) return null;
	const k = partial.length;
	const mrv = levelAfter(csp, partial, k, 'mrv').select;
	const degree = levelAfter(csp, partial, k, 'degree').select;
	const mrvDegree = levelAfter(csp, partial, k, 'mrv-degree').select;
	return {
		legal: mrv.domains,
		candidates: mrv.candidates,
		mrv: choice(mrv),
		degree: choice(degree),
		mrvDegree: choice(mrvDegree)
	};
}

/**
 * ORDER-DOMAIN-VALUES with the least constraining value for `variable` after
 * the assignments in `partial`: every domain value, the legal ones first by
 * the values they rule out (ties in domain order), each with its effect on the
 * unassigned neighbors. Null when the variable is assigned or `partial` is not
 * usable (as for `orderingAt`).
 */
export function lcvOrderAt(
	csp: Csp,
	partial: PartialAssignment,
	variable: number
): ValueRank[] | null {
	const values = usable(csp, partial);
	if (!values || values[variable] !== undefined) return null;
	const script = [...partial, { variable, value: SELECT_ONLY }];
	return levelAfter(csp, script, partial.length, 'static').order.ranks;
}
