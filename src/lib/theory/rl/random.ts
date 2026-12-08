/** Seeded pseudo-random numbers in [0, 1) (mulberry32): the same seed gives the same sequence. */
export function seededRandom(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** An index drawn with the given probabilities (which sum to 1), from one random number u. */
export function pick(probabilities: readonly number[], u: number): number {
	let acc = 0;
	for (let i = 0; i < probabilities.length; i++) {
		acc += probabilities[i];
		if (u < acc) return i;
	}
	// Rounding: the last index with positive probability.
	for (let i = probabilities.length - 1; i >= 0; i--) if (probabilities[i] > 0) return i;
	return 0;
}
