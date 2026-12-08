/**
 * One sentence per step of the BPE trace, in slide 10's words ("find the
 * most frequent adjacent pair and merge it into a new token").
 *
 * | Step   | Sentence                                                                                    |
 * | ------ | ------------------------------------------------------------------------------------------- |
 * | 0      | Start with single characters: aaabdaaabac (11 tokens; vocabulary a, b, c, d).                |
 * | merge  | Merge 1: aa is the most frequent adjacent pair (4 times); merge it into Z: ZabdZabac (9 tokens). |
 * | tie    | Merge 2: ab and Za both occur 2 times, a tie; … so ab → Y: ZYdZYac (7 tokens). The slide also merges ab. |
 */
import {
	pairLabel,
	wordsAfter,
	wordsText,
	type BpeResult,
	type BpeStep,
	type TieRule
} from '$lib/theory/llm';
import { isSlideText } from './presets';

export const TIE_TEXT: Record<TieRule, { label: string; rule: string }> = {
	older: {
		label: 'Older tokens first',
		rule: 'the pair of older tokens goes first (single characters before merged tokens), then the pair that occurs first in the text'
	},
	first: {
		label: 'First in the text',
		rule: 'the pair that occurs first in the text goes first'
	},
	alphabetical: {
		label: 'Alphabetical',
		rule: 'the pair whose merged text comes first alphabetically (code-point order) goes first'
	}
};

/** Longest text written out in a sentence, and most tied pairs named. */
const MAX_TEXT = 60;
const MAX_TIED = 4;

const tokens = (n: number) => `${n} token${n === 1 ? '' : 's'}`;
const times = (n: number) => `${n} time${n === 1 ? '' : 's'}`;

/** The text as the trace writes it: names run together for letters, tokens separated by spaces for joined text. */
export function traceText(result: BpeResult, words: readonly (readonly number[])[]): string {
	if (result.naming === 'letters') return wordsText(result, words);
	return words.flatMap((w) => w.map((id) => result.vocabulary[id].name)).join(' ');
}

const count = (words: readonly (readonly number[])[]) => words.reduce((a, w) => a + w.length, 0);

function andList(items: readonly string[]): string {
	if (items.length <= 2) return items.join(' and ');
	return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

export function describeMerge(result: BpeResult, step: BpeStep): string {
	const label = pairLabel(result, step.best);
	const name = step.token.name;
	const written = traceText(result, step.after);
	// Long texts are left out of the sentence (the tiles show them).
	const after =
		written.length <= MAX_TEXT
			? `: ${written} (${tokens(count(step.after))})`
			: ` (${tokens(count(step.after))} now)`;
	const newToken = step.added
		? `merge it into ${name}`
		: `merge it into ${name}, already in the vocabulary`;
	let sentence: string;
	if (step.tied.length > 1) {
		const all = step.tied.map((c) => pairLabel(result, c));
		const others =
			all.length <= MAX_TIED
				? all
				: [...all.slice(0, MAX_TIED - 1), `${all.length - MAX_TIED + 1} more`];
		sentence = `Merge ${step.step}: ${andList(others)} all occur ${times(step.best.count)}, a tie; ${TIE_TEXT[result.tie].rule}, so ${label} → ${name}${after}.`;
		if (step.tied.length === 2) sentence = sentence.replace(' all occur ', ' both occur ');
	} else {
		sentence = `Merge ${step.step}: ${label} is the most frequent adjacent pair (${times(step.best.count)}); ${newToken}${after}.`;
	}
	if (isSlideText(result.text) && step.step === 2 && step.tied.length > 1) {
		sentence +=
			label === 'ab' || label === 'a + b'
				? ' The slide also merges ab.'
				: ' The slide merges ab here instead.';
	}
	return sentence;
}

/** The sentence for trace step `index` (0 = single characters, i = merge i). */
export function describeStep(result: BpeResult, index: number): string {
	if (index <= 0 || result.steps.length === 0) {
		const words = result.initial;
		if (count(words) === 0) return 'The training text is empty.';
		const chars = result.vocabulary.filter((v) => v.parts === null).map((v) => v.name);
		return `Start with single characters: ${traceText(result, words)} (${tokens(count(words))}; vocabulary ${chars.join(', ')}).`;
	}
	return describeMerge(result, result.steps[Math.min(index, result.steps.length) - 1]);
}

/** Why learning stopped, and the sizes. */
export function describeResult(result: BpeResult): string {
	const words = wordsAfter(result, result.steps.length);
	const size = `${tokens(count(words))}, vocabulary of ${result.vocabulary.length}`;
	switch (result.stop) {
		case 'empty':
			return 'The training text is empty.';
		case 'no-repeats':
			return `No pair occurs more than once: stop after ${result.steps.length} merge${result.steps.length === 1 ? '' : 's'} with ${size}.`;
		case 'names':
			return `The letters for new tokens ran out after ${result.steps.length} merges (${size}).`;
		default:
			return `${result.steps.length} merge${result.steps.length === 1 ? '' : 's'} made, as asked: ${size}.`;
	}
}
