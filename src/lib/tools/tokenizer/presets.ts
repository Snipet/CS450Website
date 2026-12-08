/**
 * Presets for the tokenizer tool: the slide 10 byte-pair encoding example
 * under each tie rule, and a small corpus of words.
 */
import type { Preset } from '$lib/components/ui/types';
import {
	SLIDE_10_TEXT,
	completeTokenizerState,
	defaultScenario,
	isSavedTokenizerState,
	type SavedTokenizerState,
	type TokenizerScenario,
	type TokenizerToolState
} from './state';

/** A small corpus whose first merges are "at", "th", "the" (slide 10 notes: t + h → th, then th + e → the). */
export const CORPUS_TEXT = 'the cat sat on the mat the cat ate the rat that rat sat on the hat';

const scenario = (patch: Partial<TokenizerScenario>): TokenizerScenario => ({
	...defaultScenario(),
	...patch
});

const SLIDE = 'Byte-pair encoding';
const WORDS = 'A small corpus';

export const TOKENIZER_PRESETS: readonly Preset<TokenizerScenario>[] = [
	{
		id: 'slide-10',
		group: SLIDE,
		label: 'aaabdaaabac, 3 merges',
		description:
			'aa → Z (4 times), ab → Y, ZY → X: ZabdZabac, ZYdZYac, XdXac. At step 2, Za and ab both occur twice; the slide merges ab.',
		cite: { deck: 'llm', slide: 10 },
		value: scenario({})
	},
	{
		id: 'slide-10-first',
		group: SLIDE,
		label: 'The same text, tie to the first pair',
		description:
			'Breaking the step-2 tie by the first pair in the text merges Za instead: YbdYbac, then Yb → X gives the same final XdXac with different tokens.',
		cite: { deck: 'llm', slide: 10 },
		value: scenario({ tie: 'first' })
	},
	{
		id: 'corpus',
		group: WORDS,
		label: 'Words: the cat sat on the mat …',
		description:
			'Pairs are counted inside words only; a leading space is part of the word (·). The first merges are a + t, t + h, th + e, then · + the.',
		cite: { deck: 'llm', slide: [9, 10] },
		value: scenario({
			text: CORPUS_TEXT,
			merges: 4,
			naming: 'joined',
			input: 'the rat sat on that cat'
		})
	},
	{
		id: 'corpus-unknown',
		group: WORDS,
		label: 'Tokenizing a word with new letters',
		description:
			'“bath” has a b the corpus never used: it stays a token without an id, while a + t is merged as learned (the t is then taken, so t + h is not).',
		cite: { deck: 'llm', slide: 10 },
		value: scenario({ text: CORPUS_TEXT, merges: 4, naming: 'joined', input: 'the bath' })
	}
];

export const presetById = (id: string) => TOKENIZER_PRESETS.find((p) => p.id === id);

/** The URL-hash validator: saved state whose `preset`, if any, is a known preset. */
export function isSavedTokenizerLink(value: unknown): value is SavedTokenizerState {
	return isSavedTokenizerState(value, (id) => presetById(id) !== undefined);
}

export function completeTokenizerLink(saved: SavedTokenizerState): TokenizerToolState {
	return completeTokenizerState(saved, (id) => presetById(id)?.value);
}

/** The preset whose scenario equals `s`. */
export function matchPreset(s: TokenizerScenario): Preset<TokenizerScenario> | undefined {
	const keys: (keyof TokenizerScenario)[] = ['text', 'merges', 'tie', 'naming', 'input'];
	return TOKENIZER_PRESETS.find((p) => keys.every((k) => p.value[k] === s[k]));
}

/** Whether `text` is the slide 10 example (the describe sentences then name the slide's choice). */
export const isSlideText = (text: string) => text === SLIDE_10_TEXT;
