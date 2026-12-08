/**
 * Seeded random numbers for sampling (mulberry32, as the other engines use):
 * the same seed gives the same draws, so a shared link reproduces a run.
 */

/** A generator of numbers in [0, 1) for `seed` (any integer). */
export function seededRandom(seed: number): () => number {
	let a = Math.trunc(seed) >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** The first `n` numbers of `seed`'s stream. */
export function draws(seed: number, n: number): number[] {
	const next = seededRandom(seed);
	return Array.from({ length: Math.max(0, Math.trunc(n)) }, () => next());
}
