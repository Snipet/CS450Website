/**
 * Numbers a Bayesian network needs when its variables have any number of
 * values (Bayesian Networks slide 23 counts Boolean variables only).
 *
 * A node X with d values and parents of sizes d₁, …, dₖ has a CPT of
 * d₁ × … × dₖ rows; each row is a distribution over X's d values, so it needs
 * d − 1 numbers (the last is 1 minus the others). For a Boolean X with k
 * Boolean parents that is the slide's 2ᵏ rows of one number each. The full
 * joint table of variables with sizes d₁, …, dₙ has d₁ × … × dₙ entries, one
 * fewer of them independent (Probability Review slides 15 and 29: 2³ − 1 = 7).
 *
 * The slides state only the Boolean case; the general count follows from the
 * same reasoning (a row sums to 1) and is this site's extension.
 */
import type { BayesNet } from './network';

export interface DomainParameterCount {
	name: string;
	parents: string[];
	/** Number of values of the variable (d). */
	size: number;
	/** CPT rows: the product of the parents' sizes (1 without parents). */
	rows: number;
	/** Independent numbers: (d − 1) × rows. */
	numbers: number;
}

export interface DomainCounts {
	nodes: DomainParameterCount[];
	/** Numbers the network needs: the sum over the nodes. */
	total: number;
	/** Entries of the full joint table: the product of the sizes. */
	entries: number;
	/** Independent entries of the full joint table: entries − 1. */
	fullJoint: number;
}

/**
 * Per-node and total numbers for the network with the given domain sizes
 * (variables not listed are Boolean). Sizes must be whole numbers ≥ 1; the
 * counts are exact while they stay below 2⁵³.
 */
export function domainParameterCounts(
	net: BayesNet,
	sizes: Readonly<Record<string, number>> = {}
): DomainCounts {
	const sizeOf = (name: string): number => {
		const d = sizes[name] ?? 2;
		if (!Number.isInteger(d) || d < 1) throw new RangeError(`bad domain size ${d} for ${name}`);
		return d;
	};
	const nodes = net.nodes.map((n) => {
		const size = sizeOf(n.name);
		const rows = n.parents.reduce((r, p) => r * sizeOf(p), 1);
		return { name: n.name, parents: [...n.parents], size, rows, numbers: (size - 1) * rows };
	});
	const entries = nodes.reduce((e, n) => e * n.size, 1);
	return {
		nodes,
		total: nodes.reduce((s, n) => s + n.numbers, 0),
		entries,
		fullJoint: entries - 1
	};
}
