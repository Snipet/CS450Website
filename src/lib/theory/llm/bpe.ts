/**
 * Byte-pair encoding (Large Language Models slide 10):
 *
 * - Start with single characters
 * - Find the most frequent adjacent pair and merge it into a new token
 * - Repeat until the vocabulary is the size you want
 *
 * Conventions (fixed by the slide's example aaabdaaabac → ZabdZabac →
 * ZYdZYac → XdXac and its notes, "'aa' appears 4 times"):
 * - Pairs are counted with overlaps ("aaa" holds two "aa").
 * - A merge replaces the pair left to right without overlaps ("aaab" → "Zab").
 * - New tokens are named Z, Y, X, … (skipping letters that occur in the
 *   text), or, with `naming: 'joined'`, written as the text they stand for.
 *
 * Defaults where the slide is silent:
 * - Ties (the slide's step 2: "Za" and "ab" both occur twice and the slide
 *   merges "ab"): `'older'` (default) prefers the pair whose newer token was
 *   created first (single characters before merged tokens), then the leftmost
 *   pair in the text; this reproduces the slide. `'first'` takes the leftmost
 *   pair and `'alphabetical'` the pair whose merged text comes first in
 *   code-point order; both merge "Za" at step 2 (YbdYbac, then XdXac).
 * - Learning stops early when no pair occurs more than once.
 * - Words: text is split at spaces and line breaks; a word that follows a
 *   space starts with the space, written "·" (as on slide 9), and pairs are
 *   never counted across words. Text without spaces is one word.
 * - Token ids: the single characters in code-point order, then the merged
 *   tokens in the order they were learned.
 */
import type { Diagnostic } from '../diagnostics';

export type TieRule = 'older' | 'first' | 'alphabetical';
export const TIE_RULES: readonly TieRule[] = ['older', 'first', 'alphabetical'];

export type Naming = 'letters' | 'joined';
export const NAMINGS: readonly Naming[] = ['letters', 'joined'];

/** How a leading space is written in a token (slide 9). */
export const SPACE_MARK = '·';
/** Longest training text, in characters. */
export const MAX_BPE_CHARS = 400;
/** Longest text to tokenize, in characters. */
export const MAX_TOKENIZE_CHARS = 400;
/** Most merges in one run. */
export const MAX_MERGES = 30;

export interface VocabEntry {
	id: number;
	/** How the token is written in the traces: the character, or Z, Y, X, … (letters naming). */
	name: string;
	/** The text the token stands for ("·" for a space). */
	text: string;
	/** The two tokens merged into this one (null for single characters). */
	parts: readonly [number, number] | null;
	/** The merge step that created it (1-based; null for single characters). */
	step: number | null;
}

export interface PairCount {
	left: number;
	right: number;
	count: number;
	/** Position of the first occurrence, counting symbols over the whole text. */
	first: number;
	/** The text a merged token would stand for. */
	text: string;
}

export interface BpeStep {
	/** Merge number, 1-based. */
	step: number;
	/** Symbols (token ids) per word before the merge. */
	before: number[][];
	/** Every adjacent pair with its count: most frequent first, ties in tie-rule order. */
	counts: PairCount[];
	/** The pair merged (counts[0]). */
	best: PairCount;
	/** Pairs with the best count (more than one: a tie, broken by the tie rule). */
	tied: PairCount[];
	/** The new token. */
	token: VocabEntry;
	/** Whether the token is new to the vocabulary (joined naming can rebuild an existing text). */
	added: boolean;
	/** Symbols per word after the merge. */
	after: number[][];
	/** How many times the pair was replaced. */
	replaced: number;
}

export type BpeStop = 'merges' | 'no-repeats' | 'names' | 'empty';

export interface BpeResult {
	text: string;
	naming: Naming;
	tie: TieRule;
	/** The words as single characters. */
	initial: number[][];
	steps: BpeStep[];
	/** Counts after the last merge (for showing why learning stopped). */
	finalCounts: PairCount[];
	/** Single characters (code-point order), then merged tokens in order. */
	vocabulary: VocabEntry[];
	/** Why learning stopped: the requested merges were made, no pair repeats, names ran out, or no text. */
	stop: BpeStop;
	diagnostics: Diagnostic[];
}

export interface BpeOptions {
	/** Merges to make (clamped to 0…MAX_MERGES). */
	merges: number;
	tie?: TieRule;
	naming?: Naming;
}

interface Symbol {
	/** Token id, or a negative number for a character outside the vocabulary. */
	id: number;
	start: number;
	end: number;
}

/** Splits text into words of single characters, with "·" for a leading space (spans into `text`). */
export function splitWordsForBpe(text: string): { char: string; start: number; end: number }[][] {
	const words: { char: string; start: number; end: number }[][] = [];
	let current: { char: string; start: number; end: number }[] | null = null;
	let space: { start: number; end: number } | null = null;
	for (let i = 0; i < text.length;) {
		const cp = text.codePointAt(i)!;
		const ch = String.fromCodePoint(cp);
		const next = i + ch.length;
		if (/\s/.test(ch)) {
			current = null;
			space = { start: i, end: next };
		} else {
			if (!current) {
				current = [];
				words.push(current);
				if (space) current.push({ char: SPACE_MARK, start: space.start, end: space.end });
				space = null;
			}
			current.push({ char: ch, start: i, end: next });
		}
		i = next;
	}
	return words;
}

/** The names Z, Y, X, … A that do not occur in the text. */
function letterNames(text: string): string[] {
	const out: string[] = [];
	for (let c = 90; c >= 65; c--) {
		const ch = String.fromCharCode(c);
		if (!text.includes(ch)) out.push(ch);
	}
	return out;
}

function comparePairs(rule: TieRule, rank: (id: number) => number) {
	return (a: PairCount, b: PairCount): number => {
		if (a.count !== b.count) return b.count - a.count;
		if (rule === 'older') {
			const ra = Math.max(rank(a.left), rank(a.right));
			const rb = Math.max(rank(b.left), rank(b.right));
			if (ra !== rb) return ra - rb;
		} else if (rule === 'alphabetical' && a.text !== b.text) {
			return a.text < b.text ? -1 : 1;
		}
		return a.first - b.first;
	};
}

/** Adjacent pairs with overlapping counts, in order of first occurrence. */
export function countPairs(words: readonly (readonly number[])[], textOf: (id: number) => string) {
	const map = new Map<string, PairCount>();
	let offset = 0;
	for (const w of words) {
		for (let i = 0; i + 1 < w.length; i++) {
			const key = `${w[i]},${w[i + 1]}`;
			const found = map.get(key);
			if (found) found.count++;
			else
				map.set(key, {
					left: w[i],
					right: w[i + 1],
					count: 1,
					first: offset + i,
					text: textOf(w[i]) + textOf(w[i + 1])
				});
		}
		offset += w.length;
	}
	return [...map.values()];
}

/** Replaces `left right` with `id`, left to right without overlaps; returns the new words and the number replaced. */
export function applyMerge(
	words: readonly (readonly number[])[],
	left: number,
	right: number,
	id: number
): { words: number[][]; replaced: number } {
	let replaced = 0;
	const out = words.map((w) => {
		const next: number[] = [];
		for (let i = 0; i < w.length; i++) {
			if (i + 1 < w.length && w[i] === left && w[i + 1] === right) {
				next.push(id);
				replaced++;
				i++;
			} else next.push(w[i]);
		}
		return next;
	});
	return { words: out, replaced };
}

/** Learns BPE merges from `text`. Problems (too long, names run out) are diagnostics. */
export function learnBpe(text: string, options: BpeOptions): BpeResult {
	const tie = options.tie ?? 'older';
	const naming = options.naming ?? 'letters';
	const diagnostics: Diagnostic[] = [];
	let source = text;
	if (text.length > MAX_BPE_CHARS) {
		source = text.slice(0, MAX_BPE_CHARS);
		diagnostics.push({
			severity: 'warning',
			message: `Only the first ${MAX_BPE_CHARS} characters are used.`,
			span: { start: MAX_BPE_CHARS, end: text.length, source: null }
		});
	}
	const split = splitWordsForBpe(source);
	const chars = [...new Set(split.flat().map((s) => s.char))].sort((a, b) =>
		a < b ? -1 : a > b ? 1 : 0
	);
	const vocabulary: VocabEntry[] = chars.map((c, id) => ({
		id,
		name: c,
		text: c,
		parts: null,
		step: null
	}));
	const idOf = new Map(chars.map((c, i) => [c, i]));
	const initial = split.map((w) => w.map((s) => idOf.get(s.char)!));
	const want = Math.max(0, Math.min(MAX_MERGES, Math.trunc(options.merges) || 0));
	if (Math.trunc(options.merges) > MAX_MERGES)
		diagnostics.push({ severity: 'info', message: `At most ${MAX_MERGES} merges.` });

	const names = letterNames(source);
	const textOf = (id: number) => vocabulary[id].text;
	const rank = (id: number) => vocabulary[id].step ?? 0;
	const steps: BpeStep[] = [];
	let words = initial;
	let stop: BpeStop = initial.length === 0 ? 'empty' : 'merges';
	let counts = countPairs(words, textOf).sort(comparePairs(tie, rank));
	for (let step = 1; step <= want && stop === 'merges'; step++) {
		if (counts.length === 0 || counts[0].count < 2) {
			stop = initial.length === 0 ? 'empty' : 'no-repeats';
			break;
		}
		const best = counts[0];
		let token: VocabEntry;
		let added = true;
		const existing = naming === 'joined' ? vocabulary.find((v) => v.text === best.text) : undefined;
		if (existing) {
			token = existing;
			added = false;
		} else {
			const name = naming === 'letters' ? names[steps.filter((s) => s.added).length] : best.text;
			if (name === undefined) {
				stop = 'names';
				diagnostics.push({
					severity: 'info',
					message: `The letters for new tokens ran out after ${steps.length} merges; write merged tokens as text for more.`
				});
				break;
			}
			token = {
				id: vocabulary.length,
				name,
				text: best.text,
				parts: [best.left, best.right],
				step
			};
			vocabulary.push(token);
		}
		const { words: after, replaced } = applyMerge(words, best.left, best.right, token.id);
		steps.push({
			step,
			before: words,
			counts,
			best,
			tied: counts.filter((c) => c.count === best.count),
			token,
			added,
			after,
			replaced
		});
		words = after;
		counts = countPairs(words, textOf).sort(comparePairs(tie, rank));
	}
	if (stop === 'merges' && steps.length < want && initial.length > 0) stop = 'no-repeats';
	return {
		text: source,
		naming,
		tie,
		initial,
		steps,
		finalCounts: counts,
		vocabulary,
		stop,
		diagnostics
	};
}

/** The words after `n` merges (n = 0: single characters). */
export function wordsAfter(result: BpeResult, n: number): number[][] {
	if (n <= 0 || result.steps.length === 0) return result.initial;
	return result.steps[Math.min(n, result.steps.length) - 1].after;
}

/** The symbols of the words written out by name: "ZabdZabac" (words separated by nothing, "·" marks spaces). */
export function wordsText(result: BpeResult, words: readonly (readonly number[])[]): string {
	return words.map((w) => w.map((id) => result.vocabulary[id].name).join('')).join('');
}

/** A pair as the slide writes it: "aa", "Za", "ZY" (letters naming) or "a + b" (joined). */
export function pairLabel(result: BpeResult, pair: { left: number; right: number }): string {
	const l = result.vocabulary[pair.left].name;
	const r = result.vocabulary[pair.right].name;
	return result.naming === 'letters' ? `${l}${r}` : `${l} + ${r}`;
}

/** A merge as the slide writes it: "aa → Z" (letters) or "a + a → aa" (joined). */
export function mergeLabel(result: BpeResult, step: BpeStep): string {
	return `${pairLabel(result, step.best)} → ${step.token.name}`;
}

export interface TokenPiece {
	/** Token id, or null for a character outside the vocabulary. */
	id: number | null;
	/** The token as written in the trace (name). */
	name: string;
	/** The text it stands for ("·" for a leading space). */
	text: string;
	/** Offsets into the tokenized text, [start, end). */
	start: number;
	end: number;
}

export interface Tokenization {
	tokens: TokenPiece[];
	/** Tokens per word. */
	words: TokenPiece[][];
	diagnostics: Diagnostic[];
}

/**
 * Tokenizes new text with the learned merges (the first `merges` of them;
 * default all): single characters first, then every merge in the order it
 * was learned. Characters the training text did not contain stay single
 * unknown tokens (id null) with a warning; GPT-2 works on bytes so it never
 * meets one (slide 10 notes).
 */
export function tokenizeBpe(text: string, result: BpeResult, merges?: number): Tokenization {
	const diagnostics: Diagnostic[] = [];
	let source = text;
	if (text.length > MAX_TOKENIZE_CHARS) {
		source = text.slice(0, MAX_TOKENIZE_CHARS);
		diagnostics.push({
			severity: 'warning',
			message: `Only the first ${MAX_TOKENIZE_CHARS} characters are tokenized.`,
			span: { start: MAX_TOKENIZE_CHARS, end: text.length, source: null }
		});
	}
	const idOf = new Map(
		result.vocabulary.filter((v) => v.parts === null).map((v) => [v.text, v.id])
	);
	const unknownText = new Map<number, string>();
	let unknownId = -1;
	const unknownIds = new Map<string, number>();
	let words: Symbol[][] = splitWordsForBpe(source).map((w) =>
		w.map((s) => {
			const id = idOf.get(s.char);
			if (id !== undefined) return { id, start: s.start, end: s.end };
			let u = unknownIds.get(s.char);
			if (u === undefined) {
				u = unknownId--;
				unknownIds.set(s.char, u);
				unknownText.set(u, s.char);
			}
			return { id: u, start: s.start, end: s.end };
		})
	);
	const missing = [...unknownIds.keys()];
	if (missing.length) {
		const list = missing
			.slice(0, 8)
			.map((c) => `“${c}”`)
			.join(', ');
		diagnostics.push({
			severity: 'warning',
			message: `${missing.length === 1 ? 'This character is' : 'These characters are'} not in the vocabulary (the training text never used ${missing.length === 1 ? 'it' : 'them'}): ${list}${missing.length > 8 ? ', …' : ''}. ${missing.length === 1 ? 'It stays an unknown token' : 'They stay unknown tokens'}.`,
			span: (() => {
				const first = words.flat().find((s) => s.id < 0)!;
				return { start: first.start, end: first.end, source: null };
			})()
		});
	}
	const steps = merges === undefined ? result.steps : result.steps.slice(0, Math.max(0, merges));
	for (const step of steps) {
		const { left, right } = step.best;
		const id = step.token.id;
		words = words.map((w) => {
			const next: Symbol[] = [];
			for (let i = 0; i < w.length; i++) {
				if (i + 1 < w.length && w[i].id === left && w[i + 1].id === right) {
					next.push({ id, start: w[i].start, end: w[i + 1].end });
					i++;
				} else next.push(w[i]);
			}
			return next;
		});
	}
	const piece = (s: Symbol): TokenPiece => {
		if (s.id < 0) {
			const t = unknownText.get(s.id)!;
			return { id: null, name: t, text: t, start: s.start, end: s.end };
		}
		const v = result.vocabulary[s.id];
		return { id: v.id, name: v.name, text: v.text, start: s.start, end: s.end };
	};
	const pieces = words.map((w) => w.map(piece));
	return { tokens: pieces.flat(), words: pieces, diagnostics };
}
