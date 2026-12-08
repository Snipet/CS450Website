/**
 * Seeded random numbers for reproducible data sets, weight initialisation,
 * and batch shuffling: the same seed always gives the same run.
 */

/** A mulberry32 generator: uniform numbers in [0, 1) from a 32-bit seed. */
export function seededRandom(seed: number): () => number {
	let a = Math.trunc(Number.isFinite(seed) ? seed : 0) >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** A standard normal number (Box–Muller) from a uniform generator. */
export function gaussian(rand: () => number): number {
	const u = 1 - rand(); // (0, 1]: log(0) never happens
	const v = rand();
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** A uniform number in [lo, hi). */
export function uniform(rand: () => number, lo: number, hi: number): number {
	return lo + (hi - lo) * rand();
}

/** A shuffled copy (Fisher–Yates); the input is not changed. */
export function shuffled<T>(items: readonly T[], rand: () => number): T[] {
	const out = items.slice();
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}
