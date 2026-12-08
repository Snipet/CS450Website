/**
 * Constraint satisfaction problems (Constraint Satisfaction Problems, slide 3;
 * CSPs and Arc Consistency, slide 2): variables, each with a domain of values,
 * and constraints on subsets of the variables that specify the allowed
 * combinations of values.
 */
import type { Span } from '../diagnostics';

/** A domain value: a whole number (1, 2, 3, 4) or a word (red, green, blue; ant, bus). */
export type Value = number | string;

export interface CspVariable {
	name: string;
	/** The domain in the order it was written; the static value order. */
	domain: readonly Value[];
}

/**
 * How a constraint was written:
 * - `compare`: two expressions and a relation (`A ≠ B`, `C < D`, `B ≠ 3`,
 *   `O + O = R + 10·X1`, `1A[3] = 2D[1]`, `|Q1 − Q2| ≠ 1`);
 * - `alldiff`: Alldiff(…), every pair of its variables different;
 * - `queens`: non-threatening(Qi, Qj) from `queens(Q1, …, Qn)`;
 * - `table`: allowed tuples, `(WA, NT) in {(red, green), …}`.
 */
export type ConstraintKind = 'compare' | 'alldiff' | 'queens' | 'table';

export interface Constraint {
	/** Position in `csp.constraints`. */
	id: number;
	/** Display form, e.g. "A ≠ B", "Alldiff(T, W, O, F, U, R)", "non-threatening(Q1, Q2)". */
	label: string;
	kind: ConstraintKind;
	/** Indices of its variables, distinct, in the order they appear. */
	scope: readonly number[];
	/**
	 * Whether the values (in scope order) satisfy it: `true`, `false`, or
	 * `undefined` while a value it needs is missing. Alldiff answers `false` as
	 * soon as two assigned values are equal; every other kind waits for all of
	 * its variables ("evaluate each constraint predicate as soon as all its
	 * variables are bound", CSPs and Arc Consistency, slide 5).
	 */
	check(values: readonly (Value | undefined)[]): boolean | undefined;
	/** Where it was written in the CSP text. */
	span?: Span;
	/** For the pairwise constraints `toBinary` makes from Alldiff: the Alldiff's id. */
	origin?: number;
}

export interface Csp {
	variables: readonly CspVariable[];
	constraints: readonly Constraint[];
}

/** Values by variable index; `undefined` for an unassigned variable. */
export type Assignment = readonly (Value | undefined)[];

/** Current domains by variable index. */
export type Domains = readonly (readonly Value[])[];
