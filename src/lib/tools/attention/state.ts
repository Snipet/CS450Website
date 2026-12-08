/**
 * The attention tool's URL state: the attention input text (a query and each
 * word's key and value), the √d_k toggle, the causal-mask sentence, where
 * the matrix's scores come from, what the matrix shows, the selected row, the
 * selected part of the transformer block, and the current step. A link
 * carrying LinkStates['attention'] is accepted; `preset` opens that preset and
 * the other fields override it.
 */
import { hasErrors } from '$lib/theory/diagnostics';
import { MAX_ATTENTION_CHARS, MAX_WORDS_CHARS, parseAttention } from '$lib/theory/llm';
import type { LinkStates } from '$lib/tools/links';

/** Slide 18's worked example. */
export const SLIDE_18_INPUT = `# The query for "it" (slide 18)
q = [1, 1]
animal: key [2, 1], value [1, 0]
street: key [0, 1], value [0, 1]
tired: key [1, 1], value [1, 1]`;

/** Slide 20's sentence. */
export const SLIDE_20_SENTENCE = 'The cat sat on the';

/** Most tokens in the causal-mask sentence. */
export const MAX_SENTENCE_TOKENS = 10;

export type ScoreSource = 'toy' | 'equal';
export const SCORE_SOURCES: readonly ScoreSource[] = ['toy', 'equal'];
export type MatrixView = 'mask' | 'scores' | 'weights';
export const MATRIX_VIEWS: readonly MatrixView[] = ['mask', 'scores', 'weights'];
export type BlockPart = 'input' | 'attention' | 'add-norm-1' | 'feed-forward' | 'add-norm-2';
export const BLOCK_PART_IDS: readonly BlockPart[] = [
	'input',
	'attention',
	'add-norm-1',
	'feed-forward',
	'add-norm-2'
];

export interface AttentionScenario {
	/** Attention text (parseAttention). */
	input: string;
	/** Divide the scores by √d_k. */
	scale: boolean;
	/** The causal-mask sentence. */
	sentence: string;
	/** Where the matrix's scores come from: invented vectors or all equal. */
	scores: ScoreSource;
}

export interface AttentionToolState extends AttentionScenario {
	view: MatrixView;
	/** Selected row of the matrix (0-based). */
	row: number;
	part: BlockPart;
	step: number;
}

export type SavedAttentionState = LinkStates['attention'] & Partial<AttentionToolState>;

export function defaultScenario(): AttentionScenario {
	return { input: SLIDE_18_INPUT, scale: false, sentence: SLIDE_20_SENTENCE, scores: 'toy' };
}

export function defaultAttentionState(): AttentionToolState {
	return { ...defaultScenario(), view: 'mask', row: 2, part: 'attention', step: 0 };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const isIntIn = (v: unknown, min: number, max: number): v is number =>
	typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const oneOf =
	<T>(list: readonly T[]) =>
	(v: unknown): v is T =>
		(list as readonly unknown[]).includes(v);

/** Whether attention text parses without errors. */
export function isValidInput(text: string): boolean {
	return text.length <= MAX_ATTENTION_CHARS && !hasErrors(parseAttention(text).diagnostics);
}

/** Accepts saved state whose fields, when present, have the right type and range. */
export function isSavedAttentionState(
	value: unknown,
	isPresetId: (id: string) => boolean = () => true
): value is SavedAttentionState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && isPresetId(x)],
		['input', (x) => typeof x === 'string' && isValidInput(x)],
		['scale', (x) => typeof x === 'boolean'],
		['sentence', (x) => typeof x === 'string' && x.length <= MAX_WORDS_CHARS],
		['scores', oneOf(SCORE_SOURCES)],
		['view', oneOf(MATRIX_VIEWS)],
		['row', (x) => isIntIn(x, 0, MAX_SENTENCE_TOKENS - 1)],
		['part', oneOf(BLOCK_PART_IDS)],
		['step', (x) => isIntIn(x, 0, Number.MAX_SAFE_INTEGER)]
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

/** Saved state with defaults; a `preset` supplies the scenario first and explicit fields override it. */
export function completeAttentionState(
	saved: SavedAttentionState,
	presetValue: (id: string) => AttentionScenario | undefined = () => undefined
): AttentionToolState {
	const d = defaultAttentionState();
	const base = (saved.preset && presetValue(saved.preset)) || defaultScenario();
	const out: AttentionToolState = { ...d, ...base };
	for (const key of Object.keys(d) as (keyof AttentionToolState)[]) {
		const v = saved[key];
		if (v !== undefined) (out as unknown as Record<string, unknown>)[key] = v;
	}
	return out;
}
