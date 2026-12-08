import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'attention',
	title: 'Attention and the transformer block',
	summary:
		'Computes attention for one query step by step (scores, softmax, weighted sum, with or without √d_k), draws the causal mask and the masked attention matrix of a sentence, and lays out the transformer block, the full GPT stack, and the stages from completer to assistant.',
	topic: 'llm',
	order: 30,
	cites: [
		{ deck: 'llm', slide: [15, 20] },
		{ deck: 'llm', slide: [25, 28] },
		{ deck: 'llm', slide: [41, 43] },
		{ deck: 'llm', slide: 64 }
	],
	keywords: [
		'attention',
		'self-attention',
		'query',
		'key',
		'value',
		'Q K V',
		'softmax',
		'scaled dot-product',
		'√d_k',
		'causal mask',
		'masked attention',
		'decoder-only',
		'multi-head',
		'transformer',
		'transformer block',
		'residual',
		'shortcut',
		'layer norm',
		'feed-forward',
		'GPT',
		'pretraining',
		'supervised fine-tuning',
		'RLHF',
		'preference tuning',
		'InstructGPT'
	]
};
