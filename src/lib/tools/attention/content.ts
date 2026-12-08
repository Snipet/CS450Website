/**
 * Content from Large Language Models shown in the attention tool: why
 * context is needed (slides 15–16), the attention roles (slide 17), the
 * transformer block (slides 19, 25–27, 66–67), and the path from completer to
 * assistant (slides 37, 41–43), each with its slide.
 */
import type { Citation } from '$lib/lectures';
import { GPT2_SMALL, count, feedForwardWidths } from '$lib/theory/llm';
import type { BlockPart } from './state';

const [ffIn, ffWide, ffOut] = feedForwardWidths(GPT2_SMALL.width);

/** Slide 15's two cards. */
export const CONTEXT_CARDS: readonly {
	sentences: readonly string[];
	caption: string;
	mark: string;
}[] = [
	{
		sentences: ['She sat on the river bank', 'She deposited cash at the bank'],
		mark: 'bank',
		caption: 'Same token → same embedding vector in both sentences'
	},
	{
		sentences: [
			'The animal didn’t cross the street because it was too tired',
			'What does “it” refer to?'
		],
		mark: 'it',
		caption: 'Meaning depends on other words in the sentence'
	}
];

/** Slide 16's illustrative attention weights from "it". */
export const SLIDE_16_WEIGHTS: readonly { token: string; p: number }[] = [
	{ token: 'animal', p: 0.55 },
	{ token: 'tired', p: 0.2 },
	{ token: 'street', p: 0.15 },
	{ token: 'others', p: 0.1 }
];

/** Slide 17's roles. */
export const ROLES: readonly { role: string; what: string; library: string }[] = [
	{
		role: 'Query',
		what: 'what I’m looking for',
		library: 'your request, “books about volcanoes”'
	},
	{ role: 'Key', what: 'what I offer: used for matching', library: 'each book’s catalog label' },
	{
		role: 'Value',
		what: 'the information I pass along',
		library: 'the book’s contents, once you pick it'
	}
];

/** Slide 17's four steps. */
export const ATTENTION_STEPS: readonly { n: number; title: string; text: string }[] = [
	{ n: 1, title: 'Score', text: 'query · each key' },
	{ n: 2, title: 'Softmax', text: 'scores → weights' },
	{ n: 3, title: 'Mix', text: 'weighted sum of values' },
	{ n: 4, title: 'Output', text: 'context-aware vector' }
];

export interface PartInfo {
	id: BlockPart;
	label: string;
	points: readonly string[];
	cite: Citation;
}

/** The transformer block of slide 25, top to bottom, with what each part does. */
export const BLOCK_PARTS: readonly PartInfo[] = [
	{
		id: 'input',
		label: 'Input vectors',
		points: [
			'One vector per token. In the first block: token embedding + position vector; in later blocks, the previous block’s output.',
			'GPT-2 small: 768 numbers per vector.'
		],
		cite: { deck: 'llm', slide: 14 }
	},
	{
		id: 'attention',
		label: 'Attention',
		points: [
			'Words exchange information: each token’s query is scored against every key, the softmax turns the scores into weights, and the output is the weighted sum of the values.',
			'In a GPT the causal mask lets a token attend only to itself and earlier tokens.',
			'Multi-head: several attentions run in parallel, each with its own Q, K, V weights, and the results are combined. GPT-2 small has 12 heads per layer.'
		],
		cite: { deck: 'llm', slide: [17, 20] }
	},
	{
		id: 'add-norm-1',
		label: 'Add & normalize',
		points: [
			'Shortcut (residual): add the input back, output = x + layer(x); gradients get a direct path.',
			'Normalize: keep the numbers in a steady range.'
		],
		cite: { deck: 'llm', slide: 25 }
	},
	{
		id: 'feed-forward',
		label: 'Feed-forward network',
		points: [
			'A small neural net processes each word’s vector, separately: layer, activation, layer.',
			`It expands to 4× the width, then shrinks back: ${count(ffIn)} numbers → ${count(ffWide)} numbers + GELU → ${count(ffOut)} numbers (GPT-2 small).`,
			'About ⅔ of each block’s weights are here; researchers think much factual knowledge is stored in these layers.'
		],
		cite: { deck: 'llm', slide: [25, 26] }
	},
	{
		id: 'add-norm-2',
		label: 'Add & normalize',
		points: [
			'The second shortcut adds the feed-forward layer’s input back, then normalizes.',
			'The block’s output goes to the next block: GPT-2 small stacks 12 of these blocks.'
		],
		cite: { deck: 'llm', slide: 25 }
	}
];

/** Slide 27's stack, top to bottom. */
export const GPT_STACK: readonly { label: string; tone: 'input' | 'block' | 'output' }[] = [
	{ label: 'Text: “The cat sat on the”', tone: 'input' },
	{ label: 'Tokens → embeddings + position', tone: 'input' },
	{ label: 'Transformer block × 12', tone: 'block' },
	{ label: 'Final linear layer: 50,257 scores', tone: 'output' },
	{ label: 'Softmax → probabilities', tone: 'output' },
	{ label: 'Next token: “mat”', tone: 'output' }
];

/** Slide 67's three designs. */
export const DESIGNS: readonly { name: string; examples: string; text: string }[] = [
	{
		name: 'Encoder-only',
		examples: 'BERT',
		text: 'Reads the whole text, both directions. Good for understanding: classification, search.'
	},
	{
		name: 'Decoder-only',
		examples: 'GPT, Llama, most LLMs',
		text: 'Reads left to right and writes one token at a time. The standard design for LLMs.'
	},
	{
		name: 'Encoder–decoder',
		examples: 'Original transformer, T5',
		text: 'Encoder reads the input; decoder writes the output. Translation, summarization.'
	}
];

/** Slide 41's three stages. */
export const STAGES: readonly { n: number; title: string; text: string; cite: Citation }[] = [
	{
		n: 1,
		title: 'Pretraining',
		text: 'next-token prediction on huge text',
		cite: { deck: 'llm', slide: 41 }
	},
	{
		n: 2,
		title: 'Supervised fine-tuning',
		text: 'human-written good answers',
		cite: { deck: 'llm', slide: 42 }
	},
	{
		n: 3,
		title: 'Preference tuning',
		text: 'humans rank answers (RLHF, DPO)',
		cite: { deck: 'llm', slide: 43 }
	}
];

/** Slide 43's flow for stage 3. */
export const PREFERENCE_FLOW: readonly string[] = [
	'Model writes several answers',
	'Humans rank the answers',
	'Train a reward model on rankings',
	'Tune the LLM to earn higher reward'
];

export const ASSISTANT = {
	/** Slide 37. */
	rawLimits: [
		'Continues text instead of following instructions',
		'Makes things up (hallucination)',
		'Absorbs biases and toxic text from the web',
		'Remembers nothing beyond its context window'
	],
	rawPrompt: 'Explain the moon landing to a 6 year old in a few sentences.',
	rawContinuation:
		'Explain the theory of gravity to a 6 year old. Explain the theory of relativity to a 6 year old...',
	/** Slide 41. */
	knowledge: 'Pretraining: knowledge and language ability (most of the compute)',
	behavior: 'Stages 2 and 3: behavior (follow instructions, be helpful, avoid harm)',
	banner: 'Pretraining gives knowledge; the later stages shape behavior',
	/** Slide 42. */
	sft: [
		'Same loss, same training loop',
		'Far less data: InstructGPT used about 13,000 human-written demonstrations',
		'Teaches the format: answer the question'
	],
	sftPrompt: 'Explain the moon landing to a 6 year old.',
	sftResponse:
		'In 1969, three astronauts rode a rocket to the Moon and two of them walked on it...',
	/** Slide 43. */
	preference: [
		'Ranking is easier for people than writing perfect answers',
		'DPO: a simpler method that learns directly from ranked pairs',
		'Pitfalls: flattery (sycophancy) and gaming the reward model'
	],
	preferenceBanner: 'People preferred the 1.3B InstructGPT over the 175B GPT-3'
} as const;

export interface Question {
	id: string;
	question: string;
	cite: Citation;
	answer: string;
	preset?: { id: string; label: string };
}

export const QUESTIONS: readonly Question[] = [
	{
		id: 'it',
		question: 'What does “it” refer to?',
		cite: { deck: 'llm', slide: [15, 16] },
		answer:
			'The animal. Attention lets “it” draw on the other words: its new vector is a blend, mostly “animal”, because the key of “animal” matches its query best.',
		preset: { id: 'slide-18', label: 'A tiny worked example' }
	},
	{
		id: 'equal',
		question: 'What would attention output if all scores were equal?',
		cite: { deck: 'llm', slide: 22 },
		answer:
			'Equal scores give equal weights, so the output is the plain average of the value vectors: [0.67, 0.67] for the slide 18 values.',
		preset: { id: 'equal', label: 'All scores equal' }
	},
	{
		id: 'mask',
		question: 'Why does the model need the causal mask during training?',
		cite: { deck: 'llm', slide: 38 },
		answer:
			'Training predicts the next token at every position in one pass. Without the mask, position t could see token t + 1 and simply copy the answer.',
		preset: { id: 'causal', label: 'The cat sat on the, equal scores' }
	},
	{
		id: 'softmax',
		question: 'Where in a GPT would softmax appear?',
		cite: { deck: 'llm', slide: 3 },
		answer:
			'Twice: inside attention (the scores become weights that add up to 1) and at the output (the final layer’s 50,257 scores become next-token probabilities).'
	},
	{
		id: 'scale',
		question: 'Why divide the scores by √d_k?',
		cite: { deck: 'llm', slide: 64 },
		answer:
			'So the scores do not grow with the vector length. Large scores make the softmax saturate into nearly one-hot weights, which slows learning.',
		preset: { id: 'scaled', label: 'Divided by √d_k' }
	}
];
