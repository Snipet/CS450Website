/**
 * Presets for the decoding tool: the slides' generation trace, distributions
 * and prompts with the decoding settings that show them.
 */
import type { Preset } from '$lib/components/ui/types';
import {
	SLIDE_34_TEXT,
	SLIDE_4_TEXT,
	completeDecodingState,
	defaultScenario,
	isSavedDecodingState,
	type DecodingScenario,
	type DecodingToolState,
	type SavedDecodingState
} from './state';

function scenario(patch: Partial<DecodingScenario>): DecodingScenario {
	return { ...defaultScenario(), ...patch };
}

const GENERATE = 'Predict, pick, append';
const DECODE = 'Decoding';
const PROMPTS = 'In-context learning and hallucination';

export const DECODING_PRESETS: readonly Preset<DecodingScenario>[] = [
	{
		id: 'slide-5',
		group: GENERATE,
		label: 'Predict, pick, append',
		description:
			'Greedy decoding on the toy model from “The cat sat”: three passes pick on, the, mat. Each new token needs another pass through the model.',
		cite: { deck: 'llm', slide: [4, 5] },
		value: scenario({})
	},
	{
		id: 'sampling-run',
		group: GENERATE,
		label: 'Sampling with a seed',
		description:
			'Random draws by probability: seed 10 gives “The cat sat on a chair.” where greedy gives “on the mat”. The same seed always gives the same sentence; another seed may not.',
		cite: { deck: 'llm', slide: 33 },
		value: scenario({ method: 'sampling', seed: 10, maxTokens: 8 })
	},
	{
		id: 'hot',
		group: GENERATE,
		label: 'Sampling at T = 2',
		description:
			'Dividing the scores by T = 2 flattens every distribution, so less likely tokens are picked more often: seed 10 now gives “The cat sat on my bed.”',
		cite: { deck: 'llm', slide: 34 },
		value: scenario({ method: 'sampling', temperature: 2, seed: 10, maxTokens: 8 })
	},
	{
		id: 'slide-33',
		group: DECODE,
		label: 'Top-p with p = 0.9',
		description:
			'The slide 33 distribution: the smallest set adding to 0.9 is mat, floor, sofa, roof (0.40 + 0.25 + 0.15 + 0.10 = 0.90), renormalized before sampling.',
		cite: { deck: 'llm', slide: 33 },
		value: scenario({ method: 'top-p', p: 0.9, maxTokens: 8 })
	},
	{
		id: 'top-k',
		group: DECODE,
		label: 'Top-k with k = 2',
		description:
			'Only mat and floor are kept; renormalized they get 0.40 / 0.65 = 0.615 and 0.25 / 0.65 = 0.385.',
		cite: { deck: 'llm', slide: 33 },
		value: scenario({ method: 'top-k', k: 2, maxTokens: 8 })
	},
	{
		id: 'top-k-1',
		group: DECODE,
		label: 'Top-k with k = 1',
		description: 'Keeping one token is greedy decoding: the output is the same for every seed.',
		cite: { deck: 'llm', slide: 35 },
		value: scenario({ method: 'top-k', k: 1, maxTokens: 8 })
	},
	{
		id: 'temperature',
		group: DECODE,
		label: 'Temperature on the scores 2, 1, 0, −1',
		description:
			'Divide the scores by T before the softmax: T = 0.5 gives mat 0.865, T = 1 gives 0.644, T = 2 gives 0.455.',
		cite: { deck: 'llm', slide: 65 },
		value: scenario({
			dist: SLIDE_34_TEXT,
			kind: 'scores',
			method: 'sampling',
			temperature: 0.5,
			maxTokens: 8
		})
	},
	{
		id: 'slide-4',
		group: DECODE,
		label: 'Next-word probabilities',
		description:
			'“The cat sat on the ___”: a probability for every possible next token (illustrative). Greedy picks mat.',
		cite: { deck: 'llm', slide: 4 },
		value: scenario({ prompt: 'cat-on-the', maxTokens: 1, dist: SLIDE_4_TEXT })
	},
	{
		id: 'zero-shot',
		group: PROMPTS,
		label: 'Zero-shot prompt',
		description:
			'The task description only. The toy model’s numbers are invented: fromage is likely but far from certain.',
		cite: { deck: 'llm', slide: 36 },
		value: scenario({ prompt: 'zero-shot', method: 'sampling', seed: 2, maxTokens: 1 })
	},
	{
		id: 'few-shot',
		group: PROMPTS,
		label: 'Few-shot prompt',
		description:
			'Three examples in the prompt make fromage much more likely; the model’s weights are the same as for the zero-shot prompt.',
		cite: { deck: 'llm', slide: 36 },
		value: scenario({ prompt: 'few-shot', method: 'sampling', seed: 2, maxTokens: 1 })
	},
	{
		id: 'atlantis',
		group: PROMPTS,
		label: 'A question with no true answer',
		description:
			'“The capital of Atlantis is”: the softmax still gives a distribution and decoding still picks a fluent answer; “unknown” is just one unlikely token.',
		cite: { deck: 'llm', slide: 53 },
		value: scenario({ prompt: 'atlantis', maxTokens: 2 })
	}
];

export const presetById = (id: string): Preset<DecodingScenario> | undefined =>
	DECODING_PRESETS.find((p) => p.id === id);

/** The URL-hash validator: saved state whose `preset`, if any, is a known preset. */
export function isSavedDecodingLink(value: unknown): value is SavedDecodingState {
	return isSavedDecodingState(value, (id) => presetById(id) !== undefined);
}

/** Saved state with its preset (if any) applied first. */
export function completeDecodingLink(saved: SavedDecodingState): DecodingToolState {
	return completeDecodingState(saved, (id) => presetById(id)?.value);
}

const KEYS: readonly (keyof DecodingScenario)[] = [
	'prompt',
	'maxTokens',
	'method',
	'temperature',
	'k',
	'p',
	'seed',
	'dist',
	'kind'
];

/**
 * The preset whose settings equal `s`. Settings that do not matter are
 * ignored: k outside top-k, p outside top-p, the seed for greedy.
 */
export function matchPreset(s: DecodingScenario): Preset<DecodingScenario> | undefined {
	const ignored = (k: keyof DecodingScenario, method: DecodingScenario['method']) =>
		(k === 'k' && method !== 'top-k') ||
		(k === 'p' && method !== 'top-p') ||
		(k === 'seed' && method === 'greedy');
	return DECODING_PRESETS.find(
		(p) =>
			p.value.method === s.method && KEYS.every((k) => ignored(k, s.method) || p.value[k] === s[k])
	);
}
