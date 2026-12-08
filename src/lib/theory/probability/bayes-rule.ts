/**
 * Bayes' rule for a hypothesis h and evidence e (Bayesian Inference and
 * Naïve Bayes, slides 2–8):
 *
 *   P(h | e) = P(e | h) P(h) / P(e)
 *            = P(e | h) P(h) / [P(e | h) P(h) + P(e | ¬h) P(¬h)]
 *
 * with the evidence P(e) from the law of total probability (slide 5). P(h)
 * is the prior, P(e | h) the likelihood (a causal probability, from cause to
 * effect) and P(h | e) the posterior (a diagnostic probability).
 */
import type { Diagnostic } from '../diagnostics';
import { fraction, fractionTimes, lcm, oneMinus, type Fraction } from './numbers';

export interface BayesInputs {
	/** P(h), the prior. */
	prior: number;
	/** P(e | h), the likelihood. */
	likelihood: number;
	/** P(e | ¬h): the evidence without the hypothesis (a false alarm). */
	falseAlarm: number;
}

export interface BayesResult extends BayesInputs {
	/** P(¬h) = 1 − P(h). */
	notPrior: number;
	/** P(¬e | h) = 1 − P(e | h). */
	miss: number;
	/** P(¬e | ¬h) = 1 − P(e | ¬h). */
	correctRejection: number;
	/** P(e | h) P(h) = P(e, h): the numerator. */
	joint: number;
	/** P(e | ¬h) P(¬h) = P(e, ¬h). */
	jointNot: number;
	/** P(e) = P(e | h) P(h) + P(e | ¬h) P(¬h) (law of total probability). */
	evidence: number;
	/** P(h | e); NaN when P(e) = 0. */
	posterior: number;
	/** P(¬h | e) = 1 − P(h | e). */
	posteriorNot: number;
	/** P(¬h | e) / P(h | e) = P(e | ¬h) P(¬h) / (P(e | h) P(h)) (slide 8 notes); ∞ when P(e, h) = 0. */
	oddsAgainst: number;
	/** P(¬e) and the posterior after the opposite evidence, P(h | ¬e). */
	notEvidence: number;
	posteriorGivenNotE: number;
}

const inUnit = (x: number) => Number.isFinite(x) && x >= 0 && x <= 1;

/** Problems with the inputs: each must be a probability, and P(e) must be positive. */
export function checkBayesInputs(inputs: BayesInputs): Diagnostic[] {
	const out: Diagnostic[] = [];
	const names: [keyof BayesInputs, string][] = [
		['prior', 'P(h)'],
		['likelihood', 'P(e | h)'],
		['falseAlarm', 'P(e | ¬h)']
	];
	for (const [k, label] of names)
		if (!inUnit(inputs[k]))
			out.push({ severity: 'error', message: `${label} must be a probability from 0 to 1.` });
	if (!out.length) {
		const r = bayesRule(inputs);
		if (!(r.evidence > 0))
			out.push({
				severity: 'error',
				message: 'P(e) = 0: the evidence is impossible, so P(h | e) is not defined.'
			});
	}
	return out;
}

/** Every quantity of the two-hypothesis Bayes' rule computation. */
export function bayesRule(inputs: BayesInputs): BayesResult {
	const { prior, likelihood, falseAlarm } = inputs;
	const notPrior = 1 - prior;
	const joint = likelihood * prior;
	const jointNot = falseAlarm * notPrior;
	const evidence = joint + jointNot;
	const posterior = evidence > 0 ? joint / evidence : NaN;
	const notEvidence = 1 - evidence;
	const missJoint = (1 - likelihood) * prior;
	return {
		prior,
		likelihood,
		falseAlarm,
		notPrior,
		miss: 1 - likelihood,
		correctRejection: 1 - falseAlarm,
		joint,
		jointNot,
		evidence,
		posterior,
		posteriorNot: evidence > 0 ? jointNot / evidence : NaN,
		oddsAgainst: joint > 0 ? jointNot / joint : evidence > 0 ? Infinity : NaN,
		notEvidence,
		posteriorGivenNotE: notEvidence > 0 ? missJoint / notEvidence : NaN
	};
}

// ---------------------------------------------------------------------------
// Natural frequencies
// ---------------------------------------------------------------------------

export interface NaturalFrequencies {
	population: number;
	/** Cases with h: N P(h). */
	withH: number;
	withoutH: number;
	/** Cases with h and e: N P(h) P(e | h). */
	hAndE: number;
	/** Cases with ¬h and e: N P(¬h) P(e | ¬h). */
	notHAndE: number;
	hAndNotE: number;
	notHAndNotE: number;
	/** All cases with e. */
	withE: number;
	/** Every count is a whole number. */
	whole: boolean;
}

const isWhole = (x: number) => Math.abs(x - Math.round(x)) < 1e-6;

/** The counts out of `population` cases (not rounded). */
export function naturalFrequencies(r: BayesResult, population: number): NaturalFrequencies {
	const withH = population * r.prior;
	const withoutH = population - withH;
	const hAndE = withH * r.likelihood;
	const notHAndE = withoutH * r.falseAlarm;
	const counts = {
		population,
		withH,
		withoutH,
		hAndE,
		notHAndE,
		hAndNotE: withH - hAndE,
		notHAndNotE: withoutH - notHAndE,
		withE: hAndE + notHAndE
	};
	return { ...counts, whole: Object.values(counts).every(isWhole) };
}

/** Largest population the tools pick on their own. */
export const MAX_POPULATION = 10_000_000;

/**
 * The smallest population in which every natural-frequency count is a whole
 * number, from the exact inputs: the least common multiple of the
 * denominators of P(h), P(h) P(e | h) and P(¬h) P(e | ¬h). Marie's wedding
 * (5/365, 0.9, 0.1) gives 730 days; the screening test (0.01, 0.8, 0.096)
 * 12,500 women. Null when that population is larger than `max` (or 1, which
 * is no population to speak of: then 100 works).
 */
export function wholePopulation(
	prior: Fraction,
	likelihood: Fraction,
	falseAlarm: Fraction,
	max = MAX_POPULATION
): number | null {
	const parts = [
		prior,
		fractionTimes(prior, likelihood),
		fractionTimes(oneMinus(prior), falseAlarm)
	];
	let n = 1n;
	for (const f of parts) n = lcm(n, fraction(f.num, f.den).den);
	if (n > BigInt(max)) return null;
	let out = Number(n);
	// Scale tiny populations up to at least 100 cases.
	while (out < 100) out *= 10;
	return out;
}

/** A round population for counts that cannot all be whole: 10ᵏ with N P(h) ≥ 10, at most 10⁷. */
export function roundPopulation(prior: number): number {
	let n = 100;
	while (n < MAX_POPULATION && n * Math.min(prior, 1 - prior) < 10) n *= 10;
	return n;
}
