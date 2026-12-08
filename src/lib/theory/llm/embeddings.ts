/**
 * Token ids, embeddings and position vectors (Large Language Models slides
 * 12–14). Every number here is illustrative, as on the slides: slide 12's
 * table is "made up for illustration", slide 13's coordinates are
 * "invented", and the slide 14 vectors are invented for this tool.
 */

/** Slide 12: the first 5 of 768 numbers of three token embeddings (made-up numbers). */
export const SLIDE_12_EMBEDDINGS: readonly { token: string; first: readonly number[] }[] = [
	{ token: 'the', first: [0.12, -0.4, 0.07, 0.91, -0.33] },
	{ token: 'cat', first: [-0.58, 0.21, 0.66, -0.14, 0.4] },
	{ token: 'sat', first: [0.03, 0.77, -0.29, 0.52, -0.61] }
];

/** GPT-2 small: vocabulary and vector size (slides 9, 12). */
export const GPT2_VOCABULARY = 50_257;
export const GPT2_WIDTH = 768;

/** Learned weights of an embedding table: one row of `width` numbers per token. */
export function embeddingWeights(vocabulary: number, width: number): number {
	return vocabulary * width;
}

export type Cluster = 'Animals' | 'Cities' | 'Vehicles';

export interface Point2D {
	word: string;
	x: number;
	y: number;
	cluster: Cluster;
}

/**
 * Slide 13's 2-D cartoon ("invented coordinates"), read from the figure:
 * x and y from 0 to 10, y up.
 */
export const SLIDE_13_POINTS: readonly Point2D[] = [
	{ word: 'cat', x: 2.0, y: 5.86, cluster: 'Animals' },
	{ word: 'dog', x: 3.08, y: 6.48, cluster: 'Animals' },
	{ word: 'horse', x: 2.46, y: 4.78, cluster: 'Animals' },
	{ word: 'Paris', x: 6.64, y: 6.95, cluster: 'Cities' },
	{ word: 'Rome', x: 5.86, y: 6.02, cluster: 'Cities' },
	{ word: 'London', x: 7.41, y: 5.86, cluster: 'Cities' },
	{ word: 'bus', x: 6.02, y: 3.53, cluster: 'Vehicles' },
	{ word: 'truck', x: 7.41, y: 3.22, cluster: 'Vehicles' },
	{ word: 'car', x: 6.48, y: 2.29, cluster: 'Vehicles' }
];

/** The cluster outlines of slide 13: centers and radii (same coordinates). */
export const SLIDE_13_CLUSTERS: readonly { cluster: Cluster; cx: number; cy: number }[] = [
	{ cluster: 'Animals', cx: 2.54, cy: 5.71 },
	{ cluster: 'Cities', cx: 6.64, cy: 6.33 },
	{ cluster: 'Vehicles', cx: 6.64, cy: 2.99 }
];
export const SLIDE_13_RADII = { rx: 2.27, ry: 1.85 } as const;

/** Euclidean distance between two points. */
export function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
	return Math.hypot(a.x - b.x, a.y - b.y);
}

/** The other points by distance from `word`, nearest first (ties in list order). */
export function nearest(
	word: string,
	points: readonly Point2D[] = SLIDE_13_POINTS
): { point: Point2D; distance: number }[] {
	const from = points.find((p) => p.word === word);
	if (!from) return [];
	return points
		.filter((p) => p !== from)
		.map((point) => ({ point, distance: distance(from, point) }))
		.sort((a, b) => a.distance - b.distance);
}

/** Vector sum (same lengths). */
export function addVectors(a: readonly number[], b: readonly number[]): number[] {
	if (a.length !== b.length) throw new RangeError('vectors of different lengths');
	return a.map((x, i) => x + b[i]);
}

/** Slide 14's sentences: the same words in a different order. */
export const POSITION_SENTENCES = ['dog bites man', 'man bites dog'] as const;

/** Invented 2-D token embeddings for the slide 14 words. */
export const POSITION_TOKENS: Readonly<Record<string, readonly number[]>> = {
	dog: [2, 1],
	bites: [0, 2],
	man: [1, -1]
};

/** Invented 2-D position vectors for positions 1, 2, 3 (GPT-2 learns 1,024 of them). */
export const POSITION_VECTORS: readonly (readonly number[])[] = [
	[0.5, 0],
	[0, 0.5],
	[-0.5, 0]
];

export interface ModelInputRow {
	token: string;
	/** 1-based position. */
	position: number;
	embedding: readonly number[];
	positionVector: readonly number[];
	/** Model input = token embedding + position vector (slide 14). */
	input: number[];
}

/** The model inputs of a sentence of the slide 14 words. Unknown words are skipped. */
export function modelInputs(
	words: readonly string[],
	tokens: Readonly<Record<string, readonly number[]>> = POSITION_TOKENS,
	positions: readonly (readonly number[])[] = POSITION_VECTORS
): ModelInputRow[] {
	return words.flatMap((token, i) => {
		const embedding = tokens[token];
		const positionVector = positions[i];
		if (!embedding || !positionVector) return [];
		return [
			{
				token,
				position: i + 1,
				embedding,
				positionVector,
				input: addVectors(embedding, positionVector)
			}
		];
	});
}

/** Whether two lists hold the same vectors, ignoring order (a "bag of vectors"). */
export function sameVectors(
	a: readonly (readonly number[])[],
	b: readonly (readonly number[])[]
): boolean {
	const key = (v: readonly number[]) => v.join(',');
	const sa = a.map(key).sort();
	const sb = b.map(key).sort();
	return sa.length === sb.length && sa.every((x, i) => x === sb[i]);
}
