/**
 * Why ensembles work (Ensemble Methods, slides 3–8, 14, 17, 29–30): the error
 * rate of a majority vote of n base classifiers, the chance that an instance
 * is left out of a bootstrap sample, the importance α of an AdaBoost base
 * classifier, and voting with class-label subsets.
 *
 * Defaults where the slides are silent:
 * - The vote of n independent classifiers is wrong when more than half of
 *   them are wrong (slide 5: "only makes a wrong prediction if more than half
 *   of the base classifiers predict incorrectly"). The tools take odd n, so a
 *   vote is never tied.
 * - Logs are natural logs in α = ½ ln((1 − ε)/ε) (slide 29).
 */

/** The largest number of base classifiers in the error calculation. */
export const MAX_BASE_CLASSIFIERS = 101;

/** C(n, k): the number of ways to choose k of n (0 outside 0 ≤ k ≤ n). */
export function binomial(n: number, k: number): number {
	if (!Number.isInteger(n) || !Number.isInteger(k) || k < 0 || k > n) return 0;
	const kk = Math.min(k, n - k);
	let r = 1;
	for (let i = 1; i <= kk; i++) r = (r * (n - kk + i)) / i;
	return Math.round(r);
}

/** The fewest wrong base classifiers that make the vote wrong: more than half of n. */
export function wrongVotesNeeded(n: number): number {
	return Math.floor(n / 2) + 1;
}

/** One term of the sum on slide 5: C(n, i) εⁱ (1 − ε)ⁿ⁻ⁱ. */
export interface VoteTerm {
	/** i: the number of base classifiers that are wrong. */
	wrong: number;
	/** C(n, i). */
	ways: number;
	/** εⁱ (1 − ε)ⁿ⁻ⁱ: one particular set of i wrong. */
	each: number;
	/** C(n, i) εⁱ (1 − ε)ⁿ⁻ⁱ. */
	term: number;
}

/**
 * The terms of e_ensemble = Σ_{i > n/2} C(n, i) εⁱ (1 − ε)ⁿ⁻ⁱ (slide 5), for
 * n independent base classifiers with error rate ε each.
 */
export function ensembleTerms(n: number, eps: number): VoteTerm[] {
	const terms: VoteTerm[] = [];
	for (let i = wrongVotesNeeded(n); i <= n; i++) {
		const ways = binomial(n, i);
		const each = eps ** i * (1 - eps) ** (n - i);
		terms.push({ wrong: i, ways, each, term: ways * each });
	}
	return terms;
}

/**
 * The error rate of a majority vote of n independent base classifiers, each
 * with error rate ε (slide 5: 0.06 for n = 25, ε = 0.35). Identical
 * classifiers vote alike, so their ensemble error is ε itself (slide 4).
 */
export function ensembleError(n: number, eps: number): number {
	const e = ensembleTerms(n, eps).reduce((s, t) => s + t.term, 0);
	return Math.min(1, Math.max(0, e));
}

export interface EnsembleCurvePoint {
	/** Base classifier error ε. */
	eps: number;
	/** Ensemble error of independent base classifiers (the solid curve). */
	independent: number;
	/** Ensemble error of identical base classifiers: ε (the dashed diagonal). */
	identical: number;
}

/**
 * Ensemble error against base classifier error for ε = 0, step, 2·step, …, 1
 * (slide 7, Figure 5.30: n = 25, a dot every 0.05).
 */
export function ensembleCurve(n: number, step = 0.05): EnsembleCurvePoint[] {
	const count = Math.max(1, Math.round(1 / step));
	return Array.from({ length: count + 1 }, (_, k) => {
		const eps = Math.round((k / count) * 1e9) / 1e9;
		return { eps, independent: ensembleError(n, eps), identical: eps };
	});
}

/**
 * (1 − 1/n)ⁿ: the chance that a particular instance is not picked in a
 * bootstrap sample of n draws from n instances (slide 8; slide 17 gives the
 * chance it is picked, 1 − (1 − 1/N)^N). It approaches e⁻¹ = 0.368.
 */
export function bootstrapLeftOut(n: number): number {
	return n >= 1 ? (1 - 1 / n) ** n : 1;
}

/** e⁻¹ = 0.368: the limit of (1 − 1/n)ⁿ (and 1 − 1/e = 0.632 picked, slide 17). */
export const LEFT_OUT_LIMIT = Math.exp(-1);

/**
 * The importance of an AdaBoost base classifier, α = ½ ln((1 − ε)/ε)
 * (slide 29): large and positive near ε = 0, 0 at ε = 0.5, large and negative
 * near ε = 1 (slide 30); +∞ at ε = 0 and −∞ at ε = 1.
 */
export function classifierImportance(eps: number): number {
	if (eps <= 0) return Infinity;
	if (eps >= 1) return -Infinity;
	return 0.5 * Math.log((1 - eps) / eps);
}

/** A base classifier of the class-label method (slide 14). */
export interface LabelCoder {
	/** The classes relabelled as class 1 (subset A₁); the rest form A₀ (class 0). */
	ones: readonly string[];
	/** The subset the classifier predicts for the test instance: 0 (A₀) or 1 (A₁). */
	prediction: 0 | 1;
}

export interface LabelVote {
	/** Votes per class, in class order. */
	votes: number[];
	/** The classes with the highest count (more than one when tied). */
	winners: string[];
}

/**
 * Testing with class-label subsets (slide 14): each base classifier predicts
 * its subset A₀ or A₁, every class in that subset receives a vote, and the
 * class with the highest count wins.
 */
export function classLabelVote(
	classes: readonly string[],
	coders: readonly LabelCoder[]
): LabelVote {
	const votes = classes.map(() => 0);
	for (const c of coders) {
		classes.forEach((name, k) => {
			if (c.ones.includes(name) === (c.prediction === 1)) votes[k]++;
		});
	}
	const top = Math.max(0, ...votes);
	const winners = top > 0 ? classes.filter((_, k) => votes[k] === top) : [];
	return { votes, winners };
}

/**
 * A random partition of the classes into two non-empty subsets (slide 14,
 * training step 1): returns A₁, in class order. Fewer than two classes give
 * an empty A₁.
 */
export function randomPartition(classes: readonly string[], random: () => number): string[] {
	if (classes.length < 2) return [];
	for (let attempt = 0; attempt < 100; attempt++) {
		const ones = classes.filter(() => random() < 0.5);
		if (ones.length > 0 && ones.length < classes.length) return ones;
	}
	return [classes[classes.length - 1]];
}
