/**
 * The tokenizer tool's URL state: the BPE training text, the number of
 * merges, the tie rule, how new tokens are written, the text to tokenize,
 * the token-count text, the word picked in the embedding plot, and the
 * current merge step. A link carrying LinkStates['tokenizer'] is accepted;
 * `preset` opens that preset and the other fields override it.
 */
import {
	MAX_BPE_CHARS,
	MAX_MERGES,
	MAX_TOKENIZE_CHARS,
	NAMINGS,
	SLIDE_13_POINTS,
	TIE_RULES,
	type Naming,
	type TieRule
} from '$lib/theory/llm';
import type { LinkStates } from '$lib/tools/links';

/** Slide 10's example. */
export const SLIDE_10_TEXT = 'aaabdaaabac';
/** Slide 9's sentence. */
export const SLIDE_9_TEXT = 'Tokenization is unbelievably useful';
/** Longest text for the token-count rules of thumb. */
export const MAX_COUNT_CHARS = 2000;

export interface TokenizerScenario {
	/** The training text the merges are learned from. */
	text: string;
	merges: number;
	tie: TieRule;
	naming: Naming;
	/** New text tokenized with the learned merges. */
	input: string;
}

export interface TokenizerToolState extends TokenizerScenario {
	/** Text for the slide 11 rules of thumb. */
	count: string;
	/** Word selected in the slide 13 plot. */
	word: string;
	step: number;
}

export type SavedTokenizerState = LinkStates['tokenizer'] & Partial<TokenizerToolState>;

export function defaultScenario(): TokenizerScenario {
	return { text: SLIDE_10_TEXT, merges: 3, tie: 'older', naming: 'letters', input: 'abaaabd' };
}

export function defaultTokenizerState(): TokenizerToolState {
	return { ...defaultScenario(), count: SLIDE_9_TEXT, word: 'cat', step: 0 };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const isIntIn = (v: unknown, min: number, max: number): v is number =>
	typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const isText = (max: number) => (v: unknown) => typeof v === 'string' && v.length <= max;

export const isTieRule = (v: unknown): v is TieRule =>
	(TIE_RULES as readonly unknown[]).includes(v);
export const isNaming = (v: unknown): v is Naming => (NAMINGS as readonly unknown[]).includes(v);

/** Accepts saved state whose fields, when present, have the right type and range. */
export function isSavedTokenizerState(
	value: unknown,
	isPresetId: (id: string) => boolean = () => true
): value is SavedTokenizerState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && isPresetId(x)],
		['text', isText(MAX_BPE_CHARS)],
		['merges', (x) => isIntIn(x, 0, MAX_MERGES)],
		['tie', isTieRule],
		['naming', isNaming],
		['input', isText(MAX_TOKENIZE_CHARS)],
		['count', isText(MAX_COUNT_CHARS)],
		['word', (x) => SLIDE_13_POINTS.some((p) => p.word === x)],
		['step', (x) => isIntIn(x, 0, Number.MAX_SAFE_INTEGER)]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

/** Saved state with defaults; a `preset` supplies the scenario first and explicit fields override it. */
export function completeTokenizerState(
	saved: SavedTokenizerState,
	presetValue: (id: string) => TokenizerScenario | undefined = () => undefined
): TokenizerToolState {
	const d = defaultTokenizerState();
	const base = (saved.preset && presetValue(saved.preset)) || defaultScenario();
	const out: TokenizerToolState = { ...d, ...base };
	for (const key of Object.keys(d) as (keyof TokenizerToolState)[]) {
		const v = saved[key];
		if (v !== undefined) (out as unknown as Record<string, unknown>)[key] = v;
	}
	return out;
}
