/**
 * What the attention tool computes for its views: the single-query run and
 * its steps, the causal-mask sentence's tokens, and the masked attention
 * matrix with its invented vectors.
 */
import {
	attend,
	attentionMatrix,
	attentionSteps,
	causalMask,
	parseAttention,
	readWords,
	toyVectors,
	type AttentionInput,
	type AttentionResult,
	type AttentionStep,
	type MatrixResult,
	type ToyVectors
} from '$lib/theory/llm';
import type { Diagnostic } from '$lib/theory/diagnostics';
import { MAX_SENTENCE_TOKENS, type ScoreSource } from './state';

export interface AttentionRun {
	input: AttentionInput;
	result: AttentionResult;
	steps: AttentionStep[];
}

/** The run for attention text that parses (null when it has errors). */
export function runAttention(text: string, scale: boolean): AttentionRun | null {
	const input = parseAttention(text).input;
	if (!input) return null;
	const result = attend(input, { scale });
	return { input, result, steps: attentionSteps(input, result) };
}

/** The sentence's word tokens, at most MAX_SENTENCE_TOKENS. */
export function sentenceTokens(text: string): { tokens: string[]; diagnostics: Diagnostic[] } {
	const words = readWords(text);
	const diagnostics = [...words.diagnostics];
	let tokens = words.tokens.map((t) => t.text);
	if (tokens.length > MAX_SENTENCE_TOKENS) {
		diagnostics.push({
			severity: 'warning',
			message: `Only the first ${MAX_SENTENCE_TOKENS} tokens are used.`
		});
		tokens = tokens.slice(0, MAX_SENTENCE_TOKENS);
	}
	return { tokens, diagnostics };
}

export interface MatrixRun {
	tokens: string[];
	/** The vectors each token uses (equal scores: q and k are zero vectors). */
	vectors: ToyVectors[];
	mask: boolean[][];
	result: MatrixResult;
}

/** The masked attention matrix for the tokens: invented vectors, or all scores equal (0). */
export function matrixFor(
	tokens: readonly string[],
	source: ScoreSource,
	scale: boolean
): MatrixRun {
	const vectors = tokens.map((t) => {
		const v = toyVectors(t);
		return source === 'equal' ? { q: [0, 0], k: [0, 0], v: v.v } : v;
	});
	const result = attentionMatrix(
		vectors.map((v) => v.q),
		vectors.map((v) => v.k),
		vectors.map((v) => v.v),
		{ scale, causal: true }
	);
	return { tokens: [...tokens], vectors, mask: causalMask(tokens.length), result };
}

/** Counts of allowed and blocked cells. */
export function maskCounts(mask: readonly (readonly boolean[])[]) {
	const allowed = mask.flat().filter(Boolean).length;
	return { allowed, total: mask.length * mask.length, blocked: mask.length ** 2 - allowed };
}
