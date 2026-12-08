/**
 * Presets for the attention tool: the slide 18 worked example and its
 * variants (√d_k, equal scores, the causal mask), and causal-mask sentences.
 */
import type { Preset } from '$lib/components/ui/types';
import {
	completeAttentionState,
	defaultScenario,
	isSavedAttentionState,
	type AttentionScenario,
	type AttentionToolState,
	type SavedAttentionState
} from './state';

/** Slide 18 with every key [1, 1]: equal scores (slides 18 and 22 notes). */
export const EQUAL_INPUT = `# Every key the same: all scores equal
q = [1, 1]
animal: key [1, 1], value [1, 0]
street: key [1, 1], value [0, 1]
tired: key [1, 1], value [1, 1]`;

/** Slide 18 with "tired" masked: it comes after "it" in the sentence. */
export const MASKED_INPUT = `# "tired" comes after "it": the causal mask blocks it
q = [1, 1]
animal: key [2, 1], value [1, 0]
street: key [0, 1], value [0, 1]
tired: key [1, 1], value [1, 1], masked`;

/** The "it" sentence of slide 16. */
export const IT_SENTENCE = "The animal didn't cross the street because it was tired";

const scenario = (patch: Partial<AttentionScenario>): AttentionScenario => ({
	...defaultScenario(),
	...patch
});

const ONE = 'One query';
const MASK = 'The causal mask';

export const ATTENTION_PRESETS: readonly Preset<AttentionScenario>[] = [
	{
		id: 'slide-18',
		group: ONE,
		label: 'A tiny worked example',
		description:
			'q = [1, 1] against animal, street, tired: scores 3, 1, 2; weights 0.665, 0.090, 0.245; output [0.91, 0.33], mostly animal.',
		cite: { deck: 'llm', slide: [17, 18] },
		value: scenario({})
	},
	{
		id: 'scaled',
		group: ONE,
		label: 'Divided by √d_k',
		description:
			'The same example with the scaling of the full formula: scores divided by √2 = 1.41 give weights 0.576, 0.140, 0.284 and output [0.86, 0.42]. Slide 18 leaves it out.',
		cite: { deck: 'llm', slide: 64 },
		value: scenario({ scale: true })
	},
	{
		id: 'equal',
		group: ONE,
		label: 'All scores equal',
		description:
			'Every key matches the query equally (score 2): the weights are all 1/3 and the output is the plain average of the values, [0.67, 0.67].',
		cite: { deck: 'llm', slide: 22 },
		value: scenario({ input: EQUAL_INPUT })
	},
	{
		id: 'masked',
		group: ONE,
		label: 'With the causal mask',
		description:
			'In the sentence, tired comes after it, so a GPT’s causal mask blocks it: score −∞, weight 0. Animal and street share the weight: 0.881 and 0.119, output [0.88, 0.12] (computed here).',
		cite: { deck: 'llm', slide: [18, 20] },
		value: scenario({ input: MASKED_INPUT })
	},
	{
		id: 'causal',
		group: MASK,
		label: 'The cat sat on the, equal scores',
		description:
			'Row = token looking, column = token looked at; 15 of 25 cells allowed. With all scores equal, row i spreads its weight evenly over its i allowed tokens: 1, ½, ⅓, ¼, ⅕.',
		cite: { deck: 'llm', slide: 20 },
		value: scenario({ scores: 'equal' })
	},
	{
		id: 'it-sentence',
		group: MASK,
		label: 'The “it” sentence',
		description:
			'The row for “it” may attend to itself and the seven tokens before it, not to “was” or “tired”. Scores from invented vectors.',
		cite: { deck: 'llm', slide: [15, 20] },
		value: scenario({ sentence: IT_SENTENCE })
	}
];

export const presetById = (id: string) => ATTENTION_PRESETS.find((p) => p.id === id);

export function isSavedAttentionLink(value: unknown): value is SavedAttentionState {
	return isSavedAttentionState(value, (id) => presetById(id) !== undefined);
}

export function completeAttentionLink(saved: SavedAttentionState): AttentionToolState {
	return completeAttentionState(saved, (id) => presetById(id)?.value);
}

/** The preset whose scenario equals `s`. */
export function matchPreset(s: AttentionScenario): Preset<AttentionScenario> | undefined {
	const keys: (keyof AttentionScenario)[] = ['input', 'scale', 'sentence', 'scores'];
	return ATTENTION_PRESETS.find((p) => keys.every((k) => p.value[k] === s[k]));
}
