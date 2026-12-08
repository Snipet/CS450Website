/**
 * Constructing a Bayesian network from a variable ordering (Bayesian
 * Networks slide 24):
 *
 *   1. Choose an ordering of variables X1, …, Xn
 *   2. For i = 1 to n
 *      – add Xi to the network
 *      – select parents from X1, …, Xi-1 such that
 *        P(Xi | Parents(Xi)) = P(Xi | X1, … Xi-1)
 *
 * The independences come from a reference network (the causal burglar alarm
 * network for slides 25–33). The parents chosen are the smallest such set:
 * each earlier variable Y is a parent unless Xi is conditionally independent
 * of Y given the other earlier variables. (In a network that set is unique.)
 * Ordering M, J, A, B, E gives M: none, J: M, A: M, J, B: A, E: A, B, which
 * needs 1 + 2 + 4 + 2 + 4 = 13 numbers (slide 33).
 */
import { isIndependent } from './independence';
import { nodeOf, type BayesNet } from './network';

export interface ConstructionStep {
	/** The variable added at this step. */
	node: string;
	/** X1, …, Xi-1. */
	predecessors: string[];
	/** The parents selected, in ordering order. */
	parents: string[];
	/** Earlier variables left out: Xi is independent of each given the other earlier variables. */
	dropped: string[];
	/** 2^|parents|. */
	numbers: number;
}

export interface Construction {
	ordering: string[];
	steps: ConstructionStep[];
	/** The new network (structure only, nodes in the ordering). */
	net: BayesNet;
	total: number;
}

/** Whether `ordering` lists every node of `net` exactly once. */
export function isNodeOrdering(net: BayesNet, ordering: readonly string[]): boolean {
	return (
		ordering.length === net.nodes.length &&
		new Set(ordering).size === ordering.length &&
		ordering.every((n) => nodeOf(net, n))
	);
}

/** Builds the network for `ordering` (which must be an ordering of `reference`'s nodes). */
export function constructNetwork(reference: BayesNet, ordering: readonly string[]): Construction {
	const steps = ordering.map((node, i) => {
		const predecessors = ordering.slice(0, i);
		const parents = predecessors.filter(
			(y) =>
				!isIndependent(
					reference,
					[node],
					[y],
					predecessors.filter((p) => p !== y)
				)
		);
		return {
			node,
			predecessors,
			parents,
			dropped: predecessors.filter((p) => !parents.includes(p)),
			numbers: 2 ** parents.length
		};
	});
	const net: BayesNet = {
		nodes: steps.map((s) => {
			const ref = nodeOf(reference, s.node)!;
			return { name: s.node, short: ref.short, parents: s.parents, cpt: null, at: null };
		})
	};
	return {
		ordering: [...ordering],
		steps,
		net,
		total: steps.reduce((sum, s) => sum + s.numbers, 0)
	};
}
