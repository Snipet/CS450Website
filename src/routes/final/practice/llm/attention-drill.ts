/**
 * Attention practice (Large Language Models slides 17–18, 20, 64): one query
 * against the keys of 3–4 earlier words of a sentence, as in the worked
 * example of slide 18 — the scores q·key (divided by √d_k when that option is
 * on, slide 64), the softmax weights, and the output Σ weight × value — and,
 * for one token of another sentence, the tokens the causal mask lets it
 * attend to (slide 20: itself and the earlier tokens).
 *
 * Computed with the attention engine ($lib/theory/llm: `attend`,
 * `causalMask`). Vectors are 2-D with small whole entries, so d_k = 2 and
 * √d_k ≈ 1.414 (the slide 64 notes divide the slide 18 scores by √2). The
 * words are ones that come before the query's token, so the example is also
 * valid under the causal mask. The output is computed from the exact
 * weights (slide 18 does this too: adding the rounded products can differ in
 * the last decimal).
 */
import {
	attend,
	causalMask,
	dot,
	formatAttention,
	seededRandom,
	trim,
	type AttentionInput,
	type AttentionResult
} from '$lib/theory/llm';
import {
	fieldsText,
	gradeFields,
	gradeSelection,
	verdict,
	type FeedbackLine,
	type FieldsGrade,
	type SelectionGrade
} from './answers';

export interface AttentionTheme {
	sentence: string;
	/** The token whose query is used. */
	query: string;
	/** Earlier words of the sentence whose keys the query is compared with, in sentence order. */
	words: readonly string[];
}

/** Sentences for the query (the first is slide 15's "it" sentence). */
export const THEMES: readonly AttentionTheme[] = [
	{
		sentence: 'The animal didn’t cross the street because it was too tired',
		query: 'it',
		words: ['animal', 'cross', 'street', 'because']
	},
	{ sentence: 'She sat on the river bank', query: 'bank', words: ['She', 'sat', 'on', 'river'] },
	{
		sentence: 'She deposited cash at the bank',
		query: 'bank',
		words: ['She', 'deposited', 'cash', 'at']
	},
	{
		sentence: 'The trophy did not fit in the suitcase because it was too big',
		query: 'it',
		words: ['trophy', 'fit', 'suitcase', 'because']
	},
	{
		sentence: 'The chef tasted the soup and said it was too salty',
		query: 'it',
		words: ['chef', 'tasted', 'soup', 'said']
	},
	{
		sentence: 'The students opened their books because they had a test',
		query: 'they',
		words: ['students', 'opened', 'books', 'because']
	}
];

/** Sentences for the causal-mask part, as word tokens (the first is slide 20's). */
export const MASK_SENTENCES: readonly (readonly string[])[] = [
	['The', 'cat', 'sat', 'on', 'the'],
	['The', 'cat', 'sat', 'on', 'the', 'mat'],
	['She', 'sat', 'on', 'the', 'river', 'bank'],
	['I', 'drank', 'a', 'cup', 'of', 'tea'],
	['The', 'dog', 'chased', 'the', 'red', 'ball'],
	['We', 'walked', 'to', 'the', 'park', 'today'],
	['The', 'model', 'predicts', 'the', 'next', 'token'],
	['A', 'robot', 'picked', 'up', 'the', 'red', 'block']
];

/** Queries to choose from: small whole entries, never the zero vector. */
const QUERIES: readonly (readonly number[])[] = [
	[1, 1],
	[1, 0],
	[0, 1],
	[2, 1],
	[1, 2],
	[1, -1],
	[2, 0],
	[-1, 1],
	[0, 2]
];
const KEY_ENTRIES = [-1, 0, 1, 2];
const VALUE_ENTRIES = [-1, 0, 0, 1, 1, 1, 2];

/** Typed scores within this of the exact value count as right. */
export const SCORE_TOLERANCE = 0.01;
/** Typed weights within this of the exact value count as right. */
export const WEIGHT_TOLERANCE = 0.005;
/** Typed output components within this of the exact value count as right. */
export const OUTPUT_TOLERANCE = 0.01;

export interface MaskProblem {
	tokens: string[];
	/** The token looking (0-based position). */
	row: number;
	/** The tokens it may attend to (row `row` of the causal mask). */
	allowed: boolean[];
}

export interface AttentionDrill {
	seed: number;
	/** Divide the scores by √d_k. */
	scale: boolean;
	sentence: string;
	/** The token whose query this is. */
	query: string;
	input: AttentionInput;
	result: AttentionResult;
	mask: MaskProblem;
}

type Random = () => number;
const pickOne = <T>(rand: Random, list: readonly T[]): T => list[Math.floor(rand() * list.length)];
const between = (rand: Random, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

/**
 * Keys and values for `n` words: distinct keys whose scores with q are whole
 * numbers from −2 to 4, not all equal and at most 4 apart; distinct non-zero
 * values.
 */
export function randomVectors(
	rand: Random,
	q: readonly number[],
	n: number
): { keys: number[][]; values: number[][] } | null {
	for (let attempt = 0; attempt < 200; attempt++) {
		const keys = distinct(n, () => {
			const k = [pickOne(rand, KEY_ENTRIES), pickOne(rand, KEY_ENTRIES)];
			const s = dot(q, k);
			return s >= -2 && s <= 4 ? k : null;
		});
		const values = distinct(n, () => {
			const v = [pickOne(rand, VALUE_ENTRIES), pickOne(rand, VALUE_ENTRIES)];
			return v[0] === 0 && v[1] === 0 ? null : v;
		});
		if (!keys || !values) continue;
		const scores = keys.map((k) => dot(q, k));
		const spread = Math.max(...scores) - Math.min(...scores);
		if (spread < 1 || spread > 4) continue;
		return { keys, values };
	}
	return null;
}

/** `n` different vectors from `draw` (null draws are skipped), or null after 100 draws. */
function distinct(n: number, draw: () => number[] | null): number[][] | null {
	const out: number[][] = [];
	const seen = new Set<string>();
	for (let tries = 0; tries < 100 && out.length < n; tries++) {
		const v = draw();
		if (!v || seen.has(v.join(','))) continue;
		seen.add(v.join(','));
		out.push(v);
	}
	return out.length === n ? out : null;
}

/** The causal-mask part for `rand`: a sentence and a token with earlier and later tokens. */
export function maskProblem(rand: Random): MaskProblem {
	const tokens = [...pickOne(rand, MASK_SENTENCES)];
	const row = between(rand, 1, tokens.length - 2);
	return { tokens, row, allowed: causalMask(tokens.length)[row] };
}

/** A drill for `seed`; `scale` divides the scores by √d_k. The vectors depend only on the seed. */
export function attentionDrill(seed: number, scale = false): AttentionDrill {
	const rand = seededRandom(seed * 104729 + 18);
	const theme = pickOne(rand, THEMES);
	const n = between(rand, 3, 4);
	const drop = n === 3 ? Math.floor(rand() * theme.words.length) : -1;
	const words = theme.words.filter((_, i) => i !== drop);
	let q = pickOne(rand, QUERIES);
	let vectors = randomVectors(rand, q, n);
	// Slide 18's vectors, should no draw fit (it does not happen for the queries above).
	if (!vectors) {
		q = [1, 1];
		vectors = {
			keys: [
				[2, 1],
				[0, 1],
				[1, 1],
				[1, 0]
			].slice(0, n),
			values: [
				[1, 0],
				[0, 1],
				[1, 1],
				[0, 0]
			].slice(0, n)
		};
	}
	const input: AttentionInput = {
		query: [...q],
		words: words.map((word, i) => ({ word, key: vectors.keys[i], value: vectors.values[i] }))
	};
	return {
		seed,
		scale,
		sentence: theme.sentence,
		query: theme.query,
		input,
		result: attend(input, { scale }),
		mask: maskProblem(rand)
	};
}

/** The drill's input as attention-tool text, with a comment naming the query. */
export function attentionText(drill: Pick<AttentionDrill, 'query' | 'input'>): string {
	return `# The query for "${drill.query}"\n${formatAttention(drill.input)}`;
}

/** "1×2 + 1×1": the products of a dot product, negative factors in parentheses. */
export function dotText(a: readonly number[], b: readonly number[]): string {
	const n = (x: number) => (x < 0 ? `(${trim(x)})` : trim(x));
	return a.map((x, i) => `${n(x)}×${n(b[i])}`).join(' + ');
}

/**
 * The output rounded to 2 decimals when it is computed from the weights
 * rounded to 3 decimals; null when that gives the same as the exact weights.
 */
export function roundedOutput(input: AttentionInput, result: AttentionResult): number[] | null {
	const w = result.weights.map((x) => roundHalfUp(x, 3));
	const out = result.output.map((_, j) =>
		input.words.reduce((s, word, i) => s + w[i] * word.value[j], 0)
	);
	const same = out.every((x, j) => roundHalfUp(x, 2) === roundHalfUp(result.output[j], 2));
	return same ? null : out;
}

/** `x` rounded to `dp` decimals, halves away from zero, as by hand (0.335 → 0.34). */
export function roundHalfUp(x: number, dp: number): number {
	const f = 10 ** dp;
	return (Math.sign(x) * Math.round(Math.abs(x) * f + 1e-7)) / f;
}

export interface AttentionAnswer {
	/** One per word: q·key, or q·key ÷ √d_k when scaling. */
	scores: readonly string[];
	weights: readonly string[];
	/** The two components of the output. */
	output: readonly string[];
	/** Tokens of the mask sentence marked as allowed. */
	allowed: readonly boolean[];
}

export interface AttentionGrade {
	scores: FieldsGrade;
	weights: FieldsGrade;
	output: FieldsGrade;
	mask: SelectionGrade;
}

/** A blank answer for the drill. */
export function blankAttentionAnswer(drill: AttentionDrill): AttentionAnswer {
	const n = drill.input.words.length;
	return {
		scores: new Array(n).fill(''),
		weights: new Array(n).fill(''),
		output: new Array(drill.result.output.length).fill(''),
		allowed: new Array(drill.mask.tokens.length).fill(false)
	};
}

/** Grades every part of an answer. */
export function gradeAttention(drill: AttentionDrill, answer: AttentionAnswer): AttentionGrade {
	return {
		scores: gradeFields(answer.scores, drill.result.scores, SCORE_TOLERANCE),
		weights: gradeFields(answer.weights, drill.result.weights, WEIGHT_TOLERANCE),
		output: gradeFields(answer.output, drill.result.output, OUTPUT_TOLERANCE),
		mask: gradeSelection(answer.allowed, drill.mask.allowed)
	};
}

/** One line per part, saying right, wrong or not answered without giving the answer away. */
export function attentionFeedback(drill: AttentionDrill, g: AttentionGrade): FeedbackLine[] {
	const n = drill.input.words.length;
	return [
		fieldsText(drill.scale ? 'Scores ÷ √d_k' : 'Scores', g.scores, n),
		fieldsText('Softmax weights', g.weights, n, { sumsToOne: true }),
		fieldsText('Output vector', g.output, drill.result.output.length),
		{ status: g.mask.status, text: `Causal mask: ${verdict(g.mask.status)}` }
	];
}
