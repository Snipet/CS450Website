/**
 * Practice drills for "Constraint satisfaction" on the final review page:
 * the components (no required props) and what each one asks.
 */

export type CspDrillId = 'arc-consistency' | 'ordering-heuristics';

export interface CspDrillMeta {
	id: CspDrillId;
	title: string;
	/** One line: what the drill asks. */
	description: string;
}

export const ARC_CONSISTENCY_DRILL: CspDrillMeta = {
	id: 'arc-consistency',
	title: 'Practice: tracing arc consistency',
	description:
		'A constraint network of 3–5 variables: the domains when TDA is empty, the values one arc ⟨X, c⟩ deletes, the arcs to revisit after that, and whether the outcome means no solution, a unique solution, or maybe a solution.'
};

export const ORDERING_DRILL: CspDrillMeta = {
	id: 'ordering-heuristics',
	title: 'Practice: variable and value ordering',
	description:
		'A partly colored map (Australia or a generated one): the variables with the fewest legal values (MRV), the degree heuristic’s pick alone and as MRV’s tie-breaker, and one variable’s least-constraining-value order with the values its neighbors keep.'
};
