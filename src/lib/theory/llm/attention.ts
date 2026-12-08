/**
 * Attention (Large Language Models slides 16–20, 64).
 *
 * One query (slides 17–18): 1 Score — query · each key; 2 Softmax — scores →
 * weights; 3 Mix — weighted sum of values; 4 Output — context-aware vector.
 * The matrix form (slide 64): Attention(Q, K, V) = softmax(Q Kᵀ / √d_k) V,
 * with the scores above the diagonal set to −∞ first in a GPT (the causal
 * mask, slide 20: row = token looking, column = token looked at).
 *
 * Slide 18 leaves out the division by √d_k ("for simple arithmetic", notes);
 * `scale` switches it on. A masked score is −∞, so its weight is 0.
 */
import { softmaxDetail } from './softmax';
import { seededRandom } from './random';

export interface AttentionWord {
	word: string;
	key: readonly number[];
	value: readonly number[];
	/** Blocked by the causal mask (the word comes after the query's token). */
	masked?: boolean;
}

export interface AttentionInput {
	query: readonly number[];
	words: readonly AttentionWord[];
}

export interface AttentionResult {
	/** Length of each key vector. */
	dk: number;
	scale: boolean;
	/** √d_k when scaling, else 1. */
	divisor: number;
	/** q · key for each word (computed for masked words too). */
	dots: number[];
	/** The scores the softmax uses: dot / divisor, −∞ for masked words. */
	scores: number[];
	/** e^score (0 for masked words). */
	exps: number[];
	/** Σ e^score. */
	total: number;
	/** Softmax weights (they sum to 1; 0 for masked words). */
	weights: number[];
	/** weight × value for each word. */
	contributions: number[][];
	/** Σ weight × value: the context-aware vector. */
	output: number[];
}

/** Dot product of two vectors of the same length. */
export function dot(a: readonly number[], b: readonly number[]): number {
	if (a.length !== b.length) throw new RangeError('vectors of different lengths');
	return a.reduce((s, x, i) => s + x * b[i], 0);
}

/** Σ wᵢ vᵢ. */
export function weightedSum(weights: readonly number[], vectors: readonly (readonly number[])[]) {
	const d = vectors[0]?.length ?? 0;
	const out = new Array<number>(d).fill(0);
	vectors.forEach((v, i) => v.forEach((x, j) => (out[j] += weights[i] * x)));
	return out;
}

/** Attention for one query over the words' keys and values. */
export function attend(input: AttentionInput, options: { scale?: boolean } = {}): AttentionResult {
	const scale = options.scale ?? false;
	const dk = input.query.length;
	const divisor = scale ? Math.sqrt(dk) : 1;
	const dots = input.words.map((w) => dot(input.query, w.key));
	const scores = dots.map((s, i) => (input.words[i].masked ? -Infinity : s / divisor));
	const { exps, total, probs } = softmaxDetail(scores);
	const contributions = input.words.map((w, i) => w.value.map((x) => probs[i] * x));
	const dv = input.words[0]?.value.length ?? 0;
	const output = new Array<number>(dv).fill(0);
	contributions.forEach((c) => c.forEach((x, j) => (output[j] += x)));
	return { dk, scale, divisor, dots, scores, exps, total, weights: probs, contributions, output };
}

export type AttentionStep =
	| { kind: 'start' }
	| { kind: 'score'; word: number }
	| { kind: 'scale' }
	| { kind: 'mask'; words: number[] }
	| { kind: 'exp' }
	| { kind: 'weights' }
	| { kind: 'mix'; word: number }
	| { kind: 'output' };

/**
 * The steps of one attention computation, in the slide 17 order: a score per
 * word, the division by √d_k (when scaling), the causal mask (when a word is
 * masked), the softmax in two steps (exponentiate, then divide by the total),
 * one mix step per word, and the output.
 */
export function attentionSteps(input: AttentionInput, result: AttentionResult): AttentionStep[] {
	const steps: AttentionStep[] = [{ kind: 'start' }];
	input.words.forEach((_, i) => steps.push({ kind: 'score', word: i }));
	if (result.scale) steps.push({ kind: 'scale' });
	const masked = input.words.flatMap((w, i) => (w.masked ? [i] : []));
	if (masked.length) steps.push({ kind: 'mask', words: masked });
	steps.push({ kind: 'exp' }, { kind: 'weights' });
	input.words.forEach((_, i) => steps.push({ kind: 'mix', word: i }));
	steps.push({ kind: 'output' });
	return steps;
}

/** What a view shows after a step: which columns of the table are filled in. */
export interface AttentionProgress {
	/** Scores computed for words 0…scored − 1. */
	scored: number;
	scaled: boolean;
	masked: boolean;
	exps: boolean;
	weights: boolean;
	/** Weighted values added for words 0…mixed − 1. */
	mixed: number;
	/** The running weighted sum. */
	partial: number[];
	done: boolean;
}

export function progressAt(
	input: AttentionInput,
	result: AttentionResult,
	steps: readonly AttentionStep[],
	index: number
): AttentionProgress {
	const p: AttentionProgress = {
		scored: 0,
		scaled: false,
		masked: false,
		exps: false,
		weights: false,
		mixed: 0,
		partial: result.output.map(() => 0),
		done: false
	};
	for (const s of steps.slice(0, Math.max(0, index) + 1)) {
		if (s.kind === 'score') p.scored = s.word + 1;
		else if (s.kind === 'scale') p.scaled = true;
		else if (s.kind === 'mask') p.masked = true;
		else if (s.kind === 'exp') p.exps = true;
		else if (s.kind === 'weights') p.weights = true;
		else if (s.kind === 'mix') p.mixed = s.word + 1;
		else if (s.kind === 'output') p.done = true;
	}
	p.partial = weightedSum(
		result.weights.slice(0, p.mixed),
		input.words.slice(0, p.mixed).map((w) => w.value)
	);
	if (p.mixed === 0) p.partial = result.output.map(() => 0);
	return p;
}

/** The causal mask for n tokens: allowed[i][j] is true when token i may attend to token j (j ≤ i). */
export function causalMask(n: number): boolean[][] {
	return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => j <= i));
}

export interface MatrixOptions {
	scale?: boolean;
	/** Apply the causal mask (default true, as in a GPT). */
	causal?: boolean;
}

export interface MatrixResult {
	n: number;
	divisor: number;
	/** Q Kᵀ / divisor, −∞ above the diagonal with the causal mask. */
	scores: number[][];
	/** Softmax of each row. */
	weights: number[][];
	/** Each row's weighted sum of the values. */
	outputs: number[][];
}

/** Attention(Q, K, V) = softmax(Q Kᵀ / √d_k) V for all tokens at once (slide 64). */
export function attentionMatrix(
	Q: readonly (readonly number[])[],
	K: readonly (readonly number[])[],
	V: readonly (readonly number[])[],
	options: MatrixOptions = {}
): MatrixResult {
	const n = Q.length;
	const causal = options.causal ?? true;
	const divisor = options.scale && n > 0 ? Math.sqrt(K[0].length) : 1;
	const scores = Q.map((q, i) =>
		K.map((k, j) => (causal && j > i ? -Infinity : dot(q, k) / divisor))
	);
	const weights = scores.map((row) => softmaxDetail(row).probs);
	const outputs = weights.map((w) => weightedSum(w, V));
	return { n, divisor, scores, weights, outputs };
}

/** FNV-1a hash of a string (32 bits). */
function hash(text: string): number {
	let h = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) {
		h ^= text.charCodeAt(i);
		h = Math.imul(h, 0x01000193) >>> 0;
	}
	return h;
}

export interface ToyVectors {
	q: number[];
	k: number[];
	v: number[];
}

const STEPS = [-1, -0.5, 0, 0.5, 1];

/**
 * Invented 2-D query, key and value vectors for a token, made from its text
 * (entries −1, −0.5, 0, 0.5, 1). The same text always gets the same vectors;
 * "The" and "the" are different tokens.
 */
export function toyVectors(token: string): ToyVectors {
	const next = seededRandom(hash(token));
	const draw = () => STEPS[Math.floor(next() * STEPS.length)];
	return { q: [draw(), draw()], k: [draw(), draw()], v: [draw(), draw()] };
}
