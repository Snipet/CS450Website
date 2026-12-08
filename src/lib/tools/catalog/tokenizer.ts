import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'tokenizer',
	title: 'Tokens and byte-pair encoding',
	summary:
		'Traces byte-pair encoding merge by merge with the pair counts and ties, tokenizes new text with the learned merges and token ids, and shows letters, words and subwords, token embeddings, and position vectors.',
	topic: 'llm',
	order: 20,
	cites: [
		{ deck: 'llm', slide: [9, 11] },
		{ deck: 'llm', slide: [12, 14] }
	],
	keywords: [
		'token',
		'tokenizer',
		'tokenization',
		'byte-pair encoding',
		'BPE',
		'merge',
		'subword',
		'vocabulary',
		'token id',
		'embedding',
		'word vector',
		'position vector',
		'positional embedding',
		'GPT-2',
		'50,257'
	]
};
