import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'decoding',
	title: 'Next-token prediction and decoding',
	summary:
		'Generates text on a toy next-token model by predict, pick, append, and picks the next token by greedy decoding, sampling, temperature, top-k and top-p, with the training pairs of a text, the cross-entropy loss, and zero-shot and few-shot prompts.',
	topic: 'llm',
	order: 10,
	cites: [
		{ deck: 'llm', slide: [4, 8] },
		{ deck: 'llm', slide: 30 },
		{ deck: 'llm', slide: [33, 37] },
		{ deck: 'llm', slide: 53 },
		{ deck: 'llm', slide: 65 }
	],
	keywords: [
		'next token',
		'next-token prediction',
		'autoregressive',
		'predict pick append',
		'decoding',
		'greedy',
		'sampling',
		'temperature',
		'top-k',
		'top-p',
		'nucleus sampling',
		'softmax',
		'cross-entropy',
		'loss',
		'self-supervised',
		'training pairs',
		'in-context learning',
		'zero-shot',
		'one-shot',
		'few-shot',
		'hallucination',
		'LLM',
		'GPT'
	]
};
