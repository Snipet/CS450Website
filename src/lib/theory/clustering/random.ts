/**
 * Seeded random numbers for reproducible initial centroids (random choice,
 * Clustering slide 20; k-means++, slide 27): the same seed gives the same
 * centroids.
 */

export const MAX_SEED = 99_999;

/** mulberry32: a function returning numbers in [0, 1). */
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
