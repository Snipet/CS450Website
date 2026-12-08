/**
 * Statements, tables and questions from Large Language Models shown under the
 * decoding tool, each with the slide it comes from.
 */
import type { Citation } from '$lib/lectures';

/** Slide 30: probability given to the true next token "mat" and the loss −ln(p). */
export const LOSS_TABLE: readonly { p: number; loss: string }[] = [
	{ p: 0.9, loss: '0.11' },
	{ p: 0.4, loss: '0.92' },
	{ p: 0.01, loss: '4.61' }
];

/** Slide 30's training loop. */
export const TRAINING_LOOP: readonly string[] = [
	'Batch of text',
	'Predict next token at every position',
	'Cross-entropy loss',
	'Backprop',
	'SGD update'
];

/** Slide 36's top cards. */
export const ICL_CARDS: readonly { title: string; text: string }[] = [
	{
		title: 'Before: fine-tune once per task',
		text: 'Sentiment, translation, summarization, question answering: each got its own model, trained on thousands of labeled examples'
	},
	{
		title: 'GPT-3: one model, many tasks',
		text: 'The same weights do all of them; the prompt says which task to do, with a few examples or none'
	}
];

export const HALLUCINATION = {
	cite: { deck: 'llm', slide: 53 } satisfies Citation,
	/** Slide 53 notes. */
	definition: 'A hallucination is a fluent, confident statement that is false.',
	why: [
		'Trained for plausible text, not verified truth',
		'Softmax always gives an answer: no built-in “I don’t know”',
		'Rare facts were seen few times',
		'Fluent text sounds authoritative'
	],
	helps: [
		'Retrieval with citations (RAG)',
		'Tools: search, calculators, code',
		'Training the model to say when it is unsure',
		'Human checking for anything important'
	],
	banner: 'Fluent is not the same as correct',
	/** Slide 37. */
	limits: [
		'Continues text instead of following instructions',
		'Makes things up (hallucination)',
		'Absorbs biases and toxic text from the web',
		'Remembers nothing beyond its context window'
	]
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
		id: 'top-k-1',
		question: 'Set top-k to 1: what happens?',
		cite: { deck: 'llm', slide: 35 },
		answer:
			'Only the likeliest token is kept, which is greedy decoding: the output is repeatable, the same for every seed.',
		preset: { id: 'top-k-1', label: 'Top-k with k = 1' }
	},
	{
		id: 'vary',
		question: 'Will the output vary?',
		cite: { deck: 'llm', slide: 35 },
		answer:
			'With greedy decoding or top-k = 1, never. With sampling it varies from run to run, more at a high temperature (T = 1.5) and little at a low one (T = 0.2), where nearly all the probability is on the top token.',
		preset: { id: 'hot', label: 'Sampling at T = 2' }
	},
	{
		id: 'code-poem',
		question: 'Which setting would you use for code? For a poem?',
		cite: { deck: 'llm', slide: [34, 35] },
		answer:
			'A low temperature for factual answers and code, where the likeliest token is usually right; a higher one for brainstorming and creative writing.'
	},
	{
		id: 'loss',
		question: 'What does the loss look like if the model gave probability 0.01 to the right word?',
		cite: { deck: 'llm', slide: 30 },
		answer: 'About 4.6 (−ln 0.01 = 4.61): very large. A probability of 0.90 costs only 0.11.'
	},
	{
		id: 'trained',
		question: 'What is a GPT trained to do, and what is the loss?',
		cite: { deck: 'llm', slide: 38 },
		answer:
			'To predict the next token at every position of its training text; the loss is the cross-entropy, −ln of the probability given to the true next token.'
	},
	{
		id: 'softmax',
		question: 'Where has softmax appeared so far?',
		cite: { deck: 'llm', slide: 38 },
		answer:
			'Inside attention (the weights), at the output (the next-token probabilities), and with temperature (how sharp those probabilities are).'
	},
	{
		id: 'dont-know',
		question: 'What should a good assistant do when it doesn’t know?',
		cite: { deck: 'llm', slide: 57 },
		answer:
			'The slides leave this as a discussion question. Its link is to hallucination: the softmax always gives an answer and has no built-in “I don’t know”, so saying when it is unsure has to be trained.',
		preset: { id: 'atlantis', label: 'A question with no true answer' }
	}
];
