/**
 * Decoding: how to pick the next token from the model's probabilities
 * (Large Language Models slides 33–35, 65).
 *
 * | Method   | How it picks (slide 33)                   |
 * | -------- | ----------------------------------------- |
 * | Greedy   | always the top token                      |
 * | Sampling | random draw by probability                |
 * | Top-k    | sample among the k likeliest              |
 * | Top-p    | sample from the smallest set adding to p  |
 *
 * Defaults where the slides are silent:
 * - Temperature is applied first (scores / T, softmax), then the top-k or
 *   top-p cut. Greedy takes the top token at any T (dividing by T does not
 *   change the order).
 * - Ranking: by probability, highest first; equal probabilities keep the order
 *   the tokens are listed in (so roof comes before other at 0.10 on slide 33).
 * - Top-p keeps the smallest set, in rank order, whose sum is ≥ p (within
 *   1e-9, so 0.40 + 0.25 + 0.15 + 0.10 reaches p = 0.9).
 * - The kept probabilities are renormalized to sum to 1 before sampling.
 * - A draw u in [0, 1) picks the first kept token, in rank order, whose
 *   cumulative renormalized probability exceeds u.
 */
import { argmax, softmax, withTemperature } from './softmax';
import { seededRandom } from './random';

export type DecodingMethod = 'greedy' | 'sampling' | 'top-k' | 'top-p';
export const DECODING_METHODS: readonly DecodingMethod[] = ['greedy', 'sampling', 'top-k', 'top-p'];

/** Whether a method draws at random (all but greedy). */
export const isRandomMethod = (m: DecodingMethod): boolean => m !== 'greedy';

export interface DecodingSettings {
	method: DecodingMethod;
	/** Temperature T > 0 (1 leaves the probabilities as they are). */
	temperature: number;
	/** Top-k: how many tokens to keep (clamped to 1…n). */
	k: number;
	/** Top-p: the probability mass to reach, in (0, 1]. */
	p: number;
}

export const DEFAULT_DECODING: DecodingSettings = {
	method: 'greedy',
	temperature: 1,
	k: 3,
	p: 0.9
};

/** Tolerance for the top-p boundary (0.40 + 0.25 + 0.15 + 0.10 = 0.9 in floating point). */
export const TOP_P_EPSILON = 1e-9;

export interface Decision {
	/** The model's probabilities (before temperature). */
	base: number[];
	/** After temperature. */
	adjusted: number[];
	/** Token indices by rank: highest adjusted probability first, ties in listed order. */
	order: number[];
	/** Rank of each token (0 = top). */
	rank: number[];
	/** Cumulative adjusted probability along `order` (cumulative[r] includes rank r). */
	cumulative: number[];
	/** Whether each token is in the kept set. */
	kept: boolean[];
	/** Number of kept tokens. */
	keptCount: number;
	/** Probability of each token after the cut, renormalized (0 outside the kept set). */
	final: number[];
	/** The k actually used (top-k), or null. */
	k: number | null;
	settings: DecodingSettings;
}

/** Token indices by probability, highest first; equal values keep their listed order. */
export function rankOrder(probs: readonly number[]): number[] {
	return probs.map((_, i) => i).sort((a, b) => probs[b] - probs[a] || a - b);
}

/**
 * The decision for one next-token distribution: temperature, the kept set of
 * the method, and the renormalized probabilities. `probs` must be
 * non-negative with a positive sum (they are normalized first).
 */
export function decide(probs: readonly number[], settings: DecodingSettings): Decision {
	const sum = probs.reduce((a, b) => a + b, 0);
	if (!(sum > 0)) throw new RangeError('probabilities must have a positive sum');
	const base = probs.map((p) => p / sum);
	const adjusted = settings.temperature === 1 ? base : withTemperature(base, settings.temperature);
	const order = rankOrder(adjusted);
	const rank: number[] = [];
	order.forEach((i, r) => (rank[i] = r));
	const cumulative: number[] = [];
	order.reduce((acc, i, r) => (cumulative[r] = acc + adjusted[i]), 0);

	const positive = order.filter((i) => adjusted[i] > 0).length;
	let keep: number;
	let k: number | null = null;
	switch (settings.method) {
		case 'greedy':
			keep = 1;
			break;
		case 'sampling':
			keep = positive;
			break;
		case 'top-k':
			k = Math.max(1, Math.min(Math.trunc(settings.k) || 1, base.length));
			keep = Math.min(k, positive);
			break;
		case 'top-p': {
			const target = settings.p;
			keep = cumulative.findIndex((c) => c >= target - TOP_P_EPSILON) + 1;
			if (keep === 0) keep = positive;
			keep = Math.min(keep, positive);
			break;
		}
	}
	if (settings.method === 'greedy') {
		// Greedy takes the top token itself, whatever T does to the others.
		const top = argmax(base);
		const kept = base.map((_, i) => i === top);
		return {
			base,
			adjusted,
			order,
			rank,
			cumulative,
			kept,
			keptCount: 1,
			final: kept.map((x) => (x ? 1 : 0)),
			k,
			settings
		};
	}
	const keptSet = new Set(order.slice(0, Math.max(1, keep)));
	const kept = base.map((_, i) => keptSet.has(i));
	const keptMass = order.slice(0, keptSet.size).reduce((a, i) => a + adjusted[i], 0);
	const final = adjusted.map((p, i) => (kept[i] ? p / keptMass : 0));
	return {
		base,
		adjusted,
		order,
		rank,
		cumulative,
		kept,
		keptCount: keptSet.size,
		final,
		k,
		settings
	};
}

/**
 * The token a draw `u` in [0, 1) picks: the first kept token, in rank order,
 * whose cumulative renormalized probability exceeds u. Greedy ignores u.
 */
export function pick(decision: Decision, u: number): number {
	if (decision.settings.method === 'greedy') return decision.kept.indexOf(true);
	let acc = 0;
	let last = -1;
	for (const i of decision.order) {
		if (!decision.kept[i]) continue;
		acc += decision.final[i];
		last = i;
		if (u < acc) return i;
	}
	return last;
}

/** The interval [from, to) of draws that pick each kept token (null for dropped tokens). */
export function drawIntervals(decision: Decision): ({ from: number; to: number } | null)[] {
	const out: ({ from: number; to: number } | null)[] = decision.base.map(() => null);
	if (decision.settings.method === 'greedy') {
		out[decision.kept.indexOf(true)] = { from: 0, to: 1 };
		return out;
	}
	let acc = 0;
	for (const i of decision.order) {
		if (!decision.kept[i]) continue;
		out[i] = { from: acc, to: acc + decision.final[i] };
		acc += decision.final[i];
	}
	return out;
}

/** Most draws `sampleCounts` makes. */
export const MAX_SAMPLES = 10_000;

/**
 * How often each token is picked in `n` seeded draws (n is clamped to
 * 0…MAX_SAMPLES). Greedy picks the top token every time.
 */
export function sampleCounts(decision: Decision, seed: number, n: number): number[] {
	const counts = decision.base.map(() => 0);
	const next = seededRandom(seed);
	const times = Math.max(0, Math.min(MAX_SAMPLES, Math.trunc(n)));
	for (let t = 0; t < times; t++) counts[pick(decision, next())]++;
	return counts;
}

/**
 * The softmax-with-temperature table of slide 65: the probabilities of
 * `scores` at each temperature (columns in the order given).
 */
export function temperatureTable(scores: readonly number[], temperatures: readonly number[]) {
	return temperatures.map((T) => ({ T, probs: softmax(scores, T) }));
}
