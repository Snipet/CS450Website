/**
 * A toy next-token model and the generation loop "predict, pick, append"
 * (Large Language Models slides 4–6, 33, 36, 53).
 *
 * The toy model is a lookup table from the whole text so far to a next-token
 * distribution. Where the slides give numbers they are used exactly (slide 4:
 * "The cat sat on the" → mat 0.40, floor 0.25, sofa 0.15, roof 0.10, bed
 * 0.05, other 0.05); everything else is invented for the tool, with the
 * slides' picks on top (slide 5: on, the, mat; slide 6: Paris, full, 19,
 * a + b; slide 36: the translation prompts).
 *
 * Generation defaults where the slides are silent:
 * - Tokens are words; a word is appended after a space, punctuation without.
 * - Pass i of a run uses the i-th number of the seed's stream (greedy ignores
 *   it), so runs with the same seed and different methods use the same draws.
 * - A run stops after `maxTokens` passes, after appending ".", when the drawn
 *   token is the "other" bucket (every other token of the vocabulary: the
 *   table has no entry after it), or when the table has no entry for the text.
 * - The model's scores are ln p, so temperature T gives p^(1/T) renormalized.
 */
import { decide, pick, type Decision, type DecodingSettings } from './decoding';
import { seededRandom } from './random';

export interface NextToken {
	token: string;
	p: number;
}

export interface ToyEntry {
	/** The whole text so far. */
	context: string;
	next: readonly NextToken[];
	/** Slide whose numbers or pick the entry reproduces (deck: Large Language Models). */
	slide?: number;
	/** Whether the probabilities are printed on the slide (otherwise invented). */
	fromSlide?: boolean;
}

/** The token that stands for the rest of the vocabulary (slide 4's "other" bar). */
export const OTHER = 'other';
/** Appending this token ends a sentence and the run. */
export const END = '.';

const NOUNS_THE = ['mat', 'floor', 'sofa', 'roof', 'bed'];
const NOUNS_A = ['mat', 'chair', 'box'];
const NOUNS_MY = ['lap', 'bed', 'keyboard'];

export const ICL_ZERO = 'Translate English to French:\ncheese =>';
export const ICL_ONE = 'Translate English to French:\nsea otter => loutre de mer\ncheese =>';
export const ICL_FEW =
	'Translate English to French:\nsea otter => loutre de mer\npeppermint => menthe poivrée\nplush giraffe => girafe peluche\ncheese =>';

const end = (context: string): ToyEntry => ({ context, next: [{ token: END, p: 1 }] });

/** The toy model's table. */
export const TOY_MODEL: readonly ToyEntry[] = [
	{
		context: 'The cat sat',
		next: [
			{ token: 'on', p: 0.7 },
			{ token: 'down', p: 0.2 },
			{ token: 'still', p: 0.1 }
		],
		slide: 5
	},
	{
		context: 'The cat sat on',
		next: [
			{ token: 'the', p: 0.8 },
			{ token: 'a', p: 0.15 },
			{ token: 'my', p: 0.05 }
		],
		slide: 5
	},
	{
		context: 'The cat sat on the',
		next: [
			{ token: 'mat', p: 0.4 },
			{ token: 'floor', p: 0.25 },
			{ token: 'sofa', p: 0.15 },
			{ token: 'roof', p: 0.1 },
			{ token: 'bed', p: 0.05 },
			{ token: OTHER, p: 0.05 }
		],
		slide: 4,
		fromSlide: true
	},
	{
		context: 'The cat sat on a',
		next: [
			{ token: 'mat', p: 0.5 },
			{ token: 'chair', p: 0.3 },
			{ token: 'box', p: 0.2 }
		]
	},
	{
		context: 'The cat sat on my',
		next: [
			{ token: 'lap', p: 0.6 },
			{ token: 'bed', p: 0.25 },
			{ token: 'keyboard', p: 0.15 }
		]
	},
	end('The cat sat down'),
	end('The cat sat still'),
	...NOUNS_THE.map((n) => end(`The cat sat on the ${n}`)),
	...NOUNS_A.map((n) => end(`The cat sat on a ${n}`)),
	...NOUNS_MY.map((n) => end(`The cat sat on my ${n}`)),
	{
		context: 'The capital of France is',
		next: [
			{ token: 'Paris', p: 0.85 },
			{ token: 'a', p: 0.05 },
			{ token: 'the', p: 0.05 },
			{ token: 'Lyon', p: 0.05 }
		],
		slide: 6
	},
	end('The capital of France is Paris'),
	end('The capital of France is Lyon'),
	{
		context: 'She poured the water, so the glass was',
		next: [
			{ token: 'full', p: 0.8 },
			{ token: 'wet', p: 0.1 },
			{ token: 'empty', p: 0.05 },
			{ token: 'cold', p: 0.05 }
		],
		slide: 6
	},
	...['full', 'wet', 'empty', 'cold'].map((w) =>
		end(`She poured the water, so the glass was ${w}`)
	),
	{
		context: '12 + 7 =',
		next: [
			{ token: '19', p: 0.9 },
			{ token: '20', p: 0.05 },
			{ token: '18', p: 0.05 }
		],
		slide: 6
	},
	{
		context: 'def add(a, b): return',
		next: [
			{ token: 'a', p: 0.9 },
			{ token: 'b', p: 0.05 },
			{ token: 'None', p: 0.05 }
		],
		slide: 6
	},
	{
		context: 'def add(a, b): return a',
		next: [
			{ token: '+', p: 0.95 },
			{ token: '-', p: 0.05 }
		],
		slide: 6
	},
	{
		context: 'def add(a, b): return a +',
		next: [
			{ token: 'b', p: 0.95 },
			{ token: '1', p: 0.05 }
		],
		slide: 6
	},
	{
		context: 'The capital of Atlantis is',
		next: [
			{ token: 'Poseidonia', p: 0.3 },
			{ token: 'Atlantis', p: 0.25 },
			{ token: 'Athens', p: 0.2 },
			{ token: 'Paris', p: 0.15 },
			{ token: 'unknown', p: 0.1 }
		],
		slide: 53
	},
	...['Poseidonia', 'Atlantis', 'Athens', 'Paris', 'unknown'].map((w) =>
		end(`The capital of Atlantis is ${w}`)
	),
	{
		context: ICL_ZERO,
		next: [
			{ token: 'fromage', p: 0.35 },
			{ token: 'cheese', p: 0.3 },
			{ token: 'Translate', p: 0.2 },
			{ token: 'le', p: 0.15 }
		],
		slide: 36
	},
	{
		context: ICL_ONE,
		next: [
			{ token: 'fromage', p: 0.65 },
			{ token: 'le', p: 0.15 },
			{ token: 'cheese', p: 0.12 },
			{ token: 'Translate', p: 0.08 }
		],
		slide: 36
	},
	{
		context: ICL_FEW,
		next: [
			{ token: 'fromage', p: 0.85 },
			{ token: 'le', p: 0.08 },
			{ token: 'cheese', p: 0.05 },
			{ token: 'Translate', p: 0.02 }
		],
		slide: 36
	}
];

const TABLE = new Map(TOY_MODEL.map((e) => [e.context, e]));

/** The toy model's entry for `context`, or null when the table has none. */
export function predict(context: string): ToyEntry | null {
	return TABLE.get(context) ?? null;
}

/** The text after appending `token`: a space before words, none before punctuation. */
export function appendToken(text: string, token: string): string {
	if (!text) return token;
	return /^[.,!?;:]$/.test(token) ? text + token : `${text} ${token}`;
}

/** Most passes in one run. */
export const MAX_GENERATED = 8;

export interface GenerationOptions extends DecodingSettings {
	seed: number;
	/** Passes (new tokens) at most, clamped to 1…MAX_GENERATED. */
	maxTokens: number;
}

export type StopReason = 'limit' | 'end' | 'other' | 'no-entry';

export type GenerationStep =
	| { kind: 'start'; text: string }
	| {
			kind: 'predict';
			pass: number;
			text: string;
			entry: ToyEntry;
			decision: Decision;
			/** The draw for this pass (used by every method but greedy). */
			u: number;
	  }
	| {
			kind: 'pick';
			pass: number;
			text: string;
			entry: ToyEntry;
			decision: Decision;
			u: number;
			picked: number;
	  }
	| {
			kind: 'append';
			pass: number;
			/** The text after appending. */
			text: string;
			entry: ToyEntry;
			decision: Decision;
			u: number;
			picked: number;
	  }
	| { kind: 'stop'; text: string; reason: StopReason; passes: number };

export interface GenerationResult {
	prompt: string;
	steps: GenerationStep[];
	/** The picked token of each pass. */
	tokens: string[];
	text: string;
	reason: StopReason;
}

/**
 * Runs predict, pick, append on the toy model from `prompt`: three steps per
 * model pass (the distribution, the pick, the new text), a start step, and a
 * stop step with the reason.
 */
export function generate(prompt: string, options: GenerationOptions): GenerationResult {
	const steps: GenerationStep[] = [{ kind: 'start', text: prompt }];
	const tokens: string[] = [];
	const next = seededRandom(options.seed);
	const max = Math.max(1, Math.min(MAX_GENERATED, Math.trunc(options.maxTokens) || 1));
	let text = prompt;
	let reason: StopReason;
	for (let pass = 1; ; pass++) {
		const entry = predict(text);
		if (!entry) {
			reason = 'no-entry';
			break;
		}
		const decision = decide(
			entry.next.map((n) => n.p),
			options
		);
		const u = next();
		steps.push({ kind: 'predict', pass, text, entry, decision, u });
		const picked = pick(decision, u);
		steps.push({ kind: 'pick', pass, text, entry, decision, u, picked });
		const token = entry.next[picked].token;
		tokens.push(token);
		if (token === OTHER) {
			reason = 'other';
			break;
		}
		text = appendToken(text, token);
		steps.push({ kind: 'append', pass, text, entry, decision, u, picked });
		if (token === END) {
			reason = 'end';
			break;
		}
		if (pass >= max) {
			reason = 'limit';
			break;
		}
	}
	steps.push({ kind: 'stop', text, reason, passes: tokens.length });
	return { prompt, steps, tokens, text, reason };
}

export interface ToyPrompt {
	id: string;
	text: string;
	/** Slide the prompt comes from (Large Language Models). */
	slide: number;
}

/** The prompts a generation can start from, in menu order. */
export const TOY_PROMPTS: readonly ToyPrompt[] = [
	{ id: 'cat', text: 'The cat sat', slide: 5 },
	{ id: 'cat-on-the', text: 'The cat sat on the', slide: 4 },
	{ id: 'france', text: 'The capital of France is', slide: 6 },
	{ id: 'glass', text: 'She poured the water, so the glass was', slide: 6 },
	{ id: 'sum', text: '12 + 7 =', slide: 6 },
	{ id: 'code', text: 'def add(a, b): return', slide: 6 },
	{ id: 'atlantis', text: 'The capital of Atlantis is', slide: 53 },
	{ id: 'zero-shot', text: ICL_ZERO, slide: 36 },
	{ id: 'one-shot', text: ICL_ONE, slide: 36 },
	{ id: 'few-shot', text: ICL_FEW, slide: 36 }
];

export const toyPrompt = (id: string): ToyPrompt | undefined =>
	TOY_PROMPTS.find((p) => p.id === id);
