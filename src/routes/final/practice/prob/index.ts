/**
 * Practice drills for "Probability and Bayesian networks" on the final review
 * page: the components (no required props) and what each one asks.
 */

export type ProbDrillId = 'bayes-rule' | 'network-independence' | 'parameter-counts';

export interface ProbDrillMeta {
	id: ProbDrillId;
	title: string;
	/** One line: what the drill asks. */
	description: string;
}

export const BAYES_RULE_DRILL: ProbDrillMeta = {
	id: 'bayes-rule',
	title: 'Practice: a Bayes’ rule problem',
	description:
		'A worded screening-test or forecast problem: give the evidence P(e) by the law of total probability and the posterior P(h | e).'
};

export const INDEPENDENCE_DRILL: ProbDrillMeta = {
	id: 'network-independence',
	title: 'Practice: independence in a Bayesian network',
	description:
		'Is X conditionally independent of Y given the observed nodes? Name the pattern at each node of each path, say whether it blocks the path, and answer Yes or No.'
};

export const PARAMETER_COUNT_DRILL: ProbDrillMeta = {
	id: 'parameter-counts',
	title: 'Practice: parameter counts',
	description:
		'The independent numbers each node’s CPT needs, the network’s total, and the full joint distribution’s 2ⁿ − 1, for Boolean or multi-valued variables.'
};
