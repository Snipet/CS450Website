/**
 * Probabilities from a Bayesian network: the probability of a full
 * assignment as the product of CPT entries (Bayesian Networks slides 17, 20)
 * and inference by enumeration, P(X | e) = P(X, e) / P(e) ∝ Σ_y P(X, e, y)
 * (slide 1), for the questions of slide 6.
 */
import type { Diagnostic } from '../diagnostics';
import {
	isQuantified,
	nodeOf,
	nodeProbability,
	topologicalOrder,
	type BayesNet,
	type NetAssignment
} from './network';

export interface JointFactor {
	/** The node and its value. */
	node: string;
	value: boolean;
	parents: string[];
	parentValues: boolean[];
	/** P(node = value | parent values), from the CPT. */
	p: number;
}

/**
 * P(x₁, …, xₙ) = Π P(xᵢ | Parents(Xᵢ)) for a full assignment, the factors in
 * topological order (slide 20: P(j, m, a, ¬b, ¬e) = P(¬b) P(¬e) P(a | ¬b, ¬e)
 * P(j | a) P(m | a)). Needs a CPT for every node and a value for every node.
 */
export function jointProbability(
	net: BayesNet,
	assignment: NetAssignment
): { factors: JointFactor[]; product: number } {
	const factors = topologicalOrder(net).map((name) => {
		const node = nodeOf(net, name)!;
		const value = assignment[name] ?? true;
		const parentValues = node.parents.map((p) => assignment[p] ?? true);
		return {
			node: name,
			value,
			parents: [...node.parents],
			parentValues,
			p: nodeProbability(node, value, parentValues)
		};
	});
	return { factors, product: factors.reduce((s, f) => s * f.p, 1) };
}

/** Most hidden variables enumeration sums over (2¹⁰ terms per query value). */
export const MAX_HIDDEN = 10;

export interface EnumerationTerm {
	/** The query variable's value in this term. */
	queryValue: boolean;
	/** Values of the hidden variables, in `hidden` order. */
	hiddenValues: boolean[];
	/** P(x, e, y): the product of the CPT entries for this full assignment. */
	product: number;
}

export interface Enumeration {
	query: string;
	evidence: NetAssignment;
	/** The unobserved variables summed over, in topological order. */
	hidden: string[];
	/** Every term: all hidden assignments for X = true, then for X = false (true before false). */
	terms: EnumerationTerm[];
	/** P(x, e) and P(¬x, e): the sums of the terms. */
	sums: [number, number];
	/** P(e) = P(x, e) + P(¬x, e). */
	evidenceProbability: number;
	/** P(x | e) and P(¬x | e); NaN when P(e) = 0. */
	posterior: [number, number];
}

/** Every assignment of `n` Boolean variables, true before false, first variable slowest. */
function booleanRows(n: number): boolean[][] {
	const out: boolean[][] = [];
	for (let r = 0; r < 2 ** n; r++) {
		const row: boolean[] = [];
		for (let i = n - 1; i >= 0; i--) row.push(((r >> i) & 1) === 0);
		out.push(row);
	}
	return out;
}

/**
 * P(X | e) by enumeration: for each value x, sum P(x, e, y) over every
 * assignment y of the hidden variables, then normalize. Diagnostics when a
 * node has no CPT, the query is observed or unknown, or there are more than
 * MAX_HIDDEN hidden variables.
 */
export function enumerate(
	net: BayesNet,
	query: string,
	evidence: NetAssignment
): { result: Enumeration | null; diagnostics: Diagnostic[] } {
	const diagnostics: Diagnostic[] = [];
	const fail = (message: string) => {
		diagnostics.push({ severity: 'error', message });
		return { result: null, diagnostics };
	};
	if (!isQuantified(net)) return fail('Inference needs a CPT for every node.');
	if (!nodeOf(net, query)) return fail(`${query} is not a node of the network.`);
	if (query in evidence) return fail(`${query} is observed; choose an unobserved query variable.`);
	const ev: Record<string, boolean> = {};
	for (const [k, v] of Object.entries(evidence)) if (nodeOf(net, k)) ev[k] = v;
	const hidden = topologicalOrder(net).filter((n) => n !== query && !(n in ev));
	if (hidden.length > MAX_HIDDEN)
		return fail(
			`${hidden.length} hidden variables: enumeration would sum ${(2 ** hidden.length).toLocaleString('en-US')} terms per value; observe more variables (at most ${MAX_HIDDEN} hidden).`
		);
	const rows = booleanRows(hidden.length);
	const terms: EnumerationTerm[] = [];
	const sums: [number, number] = [0, 0];
	for (const queryValue of [true, false]) {
		for (const hiddenValues of rows) {
			const a: Record<string, boolean> = { ...ev, [query]: queryValue };
			hidden.forEach((h, i) => (a[h] = hiddenValues[i]));
			const { product } = jointProbability(net, a);
			terms.push({ queryValue, hiddenValues, product });
			sums[queryValue ? 0 : 1] += product;
		}
	}
	const pe = sums[0] + sums[1];
	return {
		result: {
			query,
			evidence: ev,
			hidden,
			terms,
			sums,
			evidenceProbability: pe,
			posterior: pe > 0 ? [sums[0] / pe, sums[1] / pe] : [NaN, NaN]
		},
		diagnostics
	};
}

/** P(x | e) for X = true, or NaN (a shortcut over `enumerate`). */
export function posteriorTrue(net: BayesNet, query: string, evidence: NetAssignment): number {
	return enumerate(net, query, evidence).result?.posterior[0] ?? NaN;
}
