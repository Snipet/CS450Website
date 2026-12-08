/**
 * Node impurity measures (Decision Trees, slides 28 and 34–37). Each takes the
 * class counts at a node (any non-negative numbers, e.g. weighted counts);
 * p_i is the fraction of the records in class i. Lower means purer.
 *
 * - Entropy(n) = −Σ p_i log₂ p_i, with 0 log 0 = 0 (slides 28, 34)
 * - Gini(n) = 1 − Σ [p_i]² (slide 34)
 * - MisclassificationError(n) = 1 − max p_i (slide 34)
 *
 * An empty node (no records) has impurity 0.
 */

export type ImpurityMeasure = 'entropy' | 'gini' | 'misclassification';

export const IMPURITY_MEASURES: readonly ImpurityMeasure[] = [
	'entropy',
	'gini',
	'misclassification'
];

/** Names as the slides write them (slide 34). */
export const MEASURE_NAMES: Record<ImpurityMeasure, string> = {
	entropy: 'Entropy',
	gini: 'Gini',
	misclassification: 'Misclassification error'
};

/** Largest value of each measure for c classes (all classes equally likely). */
export function maxImpurity(measure: ImpurityMeasure, classes: number): number {
	if (classes < 2) return 0;
	if (measure === 'entropy') return Math.log2(classes);
	return 1 - 1 / classes;
}

function fractions(counts: readonly number[]): number[] {
	const total = counts.reduce((s, c) => s + c, 0);
	return total > 0 ? counts.map((c) => c / total) : counts.map(() => 0);
}

/** −Σ p_i log₂ p_i (0 log 0 = 0). */
export function entropy(counts: readonly number[]): number {
	let h = 0;
	for (const p of fractions(counts)) if (p > 0) h -= p * Math.log2(p);
	return h <= 0 ? 0 : h;
}

/** One term of Entropy(n) = −Σ p_i log₂ p_i, for writing the sum out. */
export interface EntropyTerm {
	/** The class count (may be weighted). */
	count: number;
	/** p_i: the fraction of the records in this class. */
	p: number;
	/** log₂ p_i, or null when p_i = 0 (0 log 0 = 0, slide 34). */
	log: number | null;
	/** −p_i log₂ p_i (0 when p_i = 0). */
	term: number;
}

/**
 * The terms of the entropy sum, one per class in count order (slides 28, 46:
 * −(9/14) log₂(9/14) − (5/14) log₂(5/14) = 0.410 + 0.531 = 0.940). The terms
 * add up to `entropy(counts)`; an empty node gives p_i = 0 for every class.
 */
export function entropyTerms(counts: readonly number[]): EntropyTerm[] {
	return fractions(counts).map((p, i) => {
		const log = p > 0 ? Math.log2(p) : null;
		const term = log === null ? 0 : -p * log;
		return { count: counts[i], p, log, term: term <= 0 ? 0 : term };
	});
}

/** 1 − Σ [p_i]². */
export function gini(counts: readonly number[]): number {
	const ps = fractions(counts);
	if (ps.every((p) => p === 0)) return 0;
	const g = 1 - ps.reduce((s, p) => s + p * p, 0);
	return Math.abs(g) < 1e-15 ? 0 : g;
}

/** 1 − max p_i. */
export function misclassification(counts: readonly number[]): number {
	const ps = fractions(counts);
	if (ps.every((p) => p === 0)) return 0;
	const e = 1 - Math.max(...ps);
	return Math.abs(e) < 1e-15 ? 0 : e;
}

export function impurity(measure: ImpurityMeasure, counts: readonly number[]): number {
	switch (measure) {
		case 'entropy':
			return entropy(counts);
		case 'gini':
			return gini(counts);
		case 'misclassification':
			return misclassification(counts);
	}
}

/**
 * The measure for two classes as a function of p, the fraction in one class
 * (slide 36, Figure 4.13): entropy −p log₂ p − (1−p) log₂(1−p), Gini
 * 2p(1−p), misclassification 1 − max(p, 1−p).
 */
export function binaryImpurity(measure: ImpurityMeasure, p: number): number {
	const q = Math.min(1, Math.max(0, p));
	return impurity(measure, [q, 1 - q]);
}

/**
 * Size-weighted impurity of the parts of a split: Σ (N(v_j)/N) I(v_j)
 * (slides 31, 38; the "Weighting Term" is N(v_j)/N). Parts are class counts.
 */
export function weightedImpurity(measure: ImpurityMeasure, parts: readonly number[][]): number {
	const sizes = parts.map((c) => c.reduce((s, x) => s + x, 0));
	const total = sizes.reduce((s, n) => s + n, 0);
	if (total <= 0) return 0;
	return parts.reduce((s, c, j) => s + (sizes[j] / total) * impurity(measure, c), 0);
}

/**
 * Δ = I(parent) − Σ (N(v_j)/N) I(v_j) (slide 38): information gain when the
 * measure is entropy (slide 31). Tiny negative rounding errors read as 0.
 */
export function gain(
	measure: ImpurityMeasure,
	parent: readonly number[],
	parts: readonly number[][]
): number {
	const g = impurity(measure, parent) - weightedImpurity(measure, parts);
	return Math.abs(g) < 1e-12 ? 0 : g;
}

/**
 * Split_Info = −Σ P(v_i) log₂ P(v_i) over the k partitions (slide 43), from
 * the partition sizes. Empty partitions add nothing.
 */
export function splitInfo(sizes: readonly number[]): number {
	return entropy(sizes);
}

/** GainRatio = Δ_info / Split_Info (slide 43); 0 when Split_Info is 0. */
export function gainRatio(gainValue: number, info: number): number {
	return info > 1e-12 ? gainValue / info : 0;
}
