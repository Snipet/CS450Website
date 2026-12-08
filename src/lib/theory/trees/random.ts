/**
 * Seeded random numbers for generated data sets and random feature subsets:
 * the same seed gives the same numbers on every machine (mulberry32).
 */

/** A generator of numbers in [0, 1) from a 32-bit seed. */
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

/** `k` distinct items drawn at random, in the order drawn (partial Fisher–Yates). */
export function sampleWithoutReplacement<T>(
	items: readonly T[],
	k: number,
	random: () => number
): T[] {
	const pool = [...items];
	const n = Math.max(0, Math.min(Math.floor(k), pool.length));
	for (let i = 0; i < n; i++) {
		const j = i + Math.floor(random() * (pool.length - i));
		[pool[i], pool[j]] = [pool[j], pool[i]];
	}
	return pool.slice(0, n);
}
