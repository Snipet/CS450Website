/**
 * Practice drills for "Probability and Bayesian networks" on the final review
 * page: the components (no required props) and what each one asks.
 */
import type { Component } from 'svelte';
import BayesRuleDrill from './BayesRuleDrill.svelte';
import IndependenceDrill from './IndependenceDrill.svelte';
import ParameterCountDrill from './ParameterCountDrill.svelte';

export { BayesRuleDrill, IndependenceDrill, ParameterCountDrill };

export type ProbDrillId = 'bayes-rule' | 'network-independence' | 'parameter-counts';

export interface ProbDrillMeta {
	id: ProbDrillId;
	title: string;
	/** One line: what the drill asks. */
	description: string;
}

export const BAYES_RULE_DRILL: ProbDrillMeta = {
	id: 'bayes-rule',
	title: 'Bayes’ rule problem',
	description:
		'A worded screening-test or forecast problem: give the evidence P(e) by the law of total probability and the posterior P(h | e).'
};

export const INDEPENDENCE_DRILL: ProbDrillMeta = {
	id: 'network-independence',
	title: 'Independence in a Bayesian network',
	description:
		'Is X conditionally independent of Y given the observed nodes? Name the pattern at each node of each path, say whether it blocks the path, and answer Yes or No.'
};

export const PARAMETER_COUNT_DRILL: ProbDrillMeta = {
	id: 'parameter-counts',
	title: 'Parameter counts',
	description:
		'The independent numbers each node’s CPT needs, the network’s total, and the full joint distribution’s 2ⁿ − 1, for Boolean or multi-valued variables.'
};

/** The drills in sheet order, each with its component. */
export const PROB_DRILLS: readonly (ProbDrillMeta & { component: Component })[] = [
	{ ...BAYES_RULE_DRILL, component: BayesRuleDrill },
	{ ...INDEPENDENCE_DRILL, component: IndependenceDrill },
	{ ...PARAMETER_COUNT_DRILL, component: ParameterCountDrill }
];
