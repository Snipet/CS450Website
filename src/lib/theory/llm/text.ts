/**
 * Words as tokens, the training pairs a text gives (Large Language Models
 * slide 8: "The text labels itself"), and the token rules of thumb of slide 11.
 *
 * Defaults where the slides are silent: tokens here are words, split at
 * spaces, with punctuation marks as tokens of their own ("glass," → "glass",
 * ","); the slides' examples ("The cat sat on the") use one word per token.
 */
import type { Diagnostic } from '../diagnostics';

/** Longest text the word tools take, in characters. */
export const MAX_WORDS_CHARS = 300;
/** Most tokens the word tools show. */
export const MAX_WORDS = 40;

export interface WordToken {
	text: string;
	/** Offsets into the text, [start, end). */
	start: number;
	end: number;
}

/** Splits text into word tokens: runs of letters/digits/'/-/_, and each other non-space character. */
export function splitWords(text: string): WordToken[] {
	const out: WordToken[] = [];
	const re = /[\p{L}\p{N}_'’-]+|[^\s\p{L}\p{N}_'’-]/gu;
	for (const m of text.matchAll(re)) {
		out.push({ text: m[0], start: m.index, end: m.index + m[0].length });
	}
	return out;
}

/** Joins word tokens with spaces, without a space before punctuation. */
export function joinWords(tokens: readonly string[]): string {
	return tokens.reduce(
		(acc, t) => (!acc ? t : /^[.,!?;:)]$/.test(t) || acc.endsWith('(') ? acc + t : `${acc} ${t}`),
		''
	);
}

export interface TrainingPair {
	/** The context so far (tokens 1…i). */
	context: string[];
	/** The next token: the answer the text itself gives. */
	target: string;
}

/** The (context so far → target) pairs of a token sequence: n tokens give n − 1 pairs. */
export function trainingPairs(tokens: readonly string[]): TrainingPair[] {
	return tokens.slice(1).map((target, i) => ({ context: tokens.slice(0, i + 1), target }));
}

export interface WordsResult {
	tokens: WordToken[];
	diagnostics: Diagnostic[];
}

/** Word tokens of user text, capped at MAX_WORDS_CHARS characters and MAX_WORDS tokens. */
export function readWords(text: string): WordsResult {
	const diagnostics: Diagnostic[] = [];
	let source = text;
	if (text.length > MAX_WORDS_CHARS) {
		source = text.slice(0, MAX_WORDS_CHARS);
		diagnostics.push({
			severity: 'warning',
			message: `Only the first ${MAX_WORDS_CHARS} characters are used.`,
			span: { start: MAX_WORDS_CHARS, end: text.length, source: null }
		});
	}
	let tokens = splitWords(source);
	if (tokens.length > MAX_WORDS) {
		diagnostics.push({
			severity: 'warning',
			message: `Only the first ${MAX_WORDS} tokens are used.`,
			span: { start: tokens[MAX_WORDS].start, end: source.length, source: null }
		});
		tokens = tokens.slice(0, MAX_WORDS);
	}
	return { tokens, diagnostics };
}

/** Slide 11: about 4 characters per token (English). */
export const CHARS_PER_TOKEN = 4;
/** Slide 11: about 75 words ≈ 100 tokens. */
export const WORDS_PER_100_TOKENS = 75;
export interface TokenEstimate {
	characters: number;
	words: number;
	/** characters / 4, rounded. */
	byCharacters: number;
	/** words × 100 / 75, rounded. */
	byWords: number;
}

/** The slide 11 rules of thumb applied to a text (words: runs separated by spaces). */
export function estimateTokens(text: string): TokenEstimate {
	const characters = [...text].length;
	const words = text.split(/\s+/).filter(Boolean).length;
	return {
		characters,
		words,
		byCharacters: Math.round(characters / CHARS_PER_TOKEN),
		byWords: Math.round((words * 100) / WORDS_PER_100_TOKENS)
	};
}
