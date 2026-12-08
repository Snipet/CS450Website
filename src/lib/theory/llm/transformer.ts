/**
 * Sizes of a GPT (Large Language Models slides 26–28, 66): parameter counts
 * per part, from the published configuration.
 *
 *   token embeddings V × d, position embeddings context × d,
 *   attention 4d² per block (Q, K, V and output matrices),
 *   feed-forward 8d² per block (d × 4d and 4d × d).
 *
 * Biases and normalization weights are left out, as on slide 66.
 */

export interface GptConfig {
	name: string;
	/** Vocabulary size V. */
	vocabulary: number;
	/** Vector size d. */
	width: number;
	/** Context length (tokens), one learned position vector each. */
	context: number;
	/** Transformer blocks (layers). */
	blocks: number;
}

/** GPT-2 small (slides 27, 28, 66). */
export const GPT2_SMALL: GptConfig = {
	name: 'GPT-2 small',
	vocabulary: 50_257,
	width: 768,
	context: 1_024,
	blocks: 12
};

/** The GPT family table of slide 28. */
export const GPT_FAMILY: readonly {
	model: string;
	year: number;
	parameters: string;
	layers: number;
	width: number;
	context: number;
}[] = [
	{ model: 'GPT-1', year: 2018, parameters: '117 million', layers: 12, width: 768, context: 512 },
	{
		model: 'GPT-2 small',
		year: 2019,
		parameters: '124 million',
		layers: 12,
		width: 768,
		context: 1_024
	},
	{
		model: 'GPT-2 (largest)',
		year: 2019,
		parameters: '1.5 billion',
		layers: 48,
		width: 1_600,
		context: 1_024
	},
	{
		model: 'GPT-3',
		year: 2020,
		parameters: '175 billion',
		layers: 96,
		width: 12_288,
		context: 2_048
	}
];

export interface ParameterCounts {
	tokenEmbeddings: number;
	positionEmbeddings: number;
	attentionPerBlock: number;
	feedForwardPerBlock: number;
	attention: number;
	feedForward: number;
	total: number;
	/** Feed-forward share of a block's weights (⅔). */
	feedForwardShare: number;
}

/** Parameter counts of a configuration (slide 66). */
export function parameterCounts(c: GptConfig): ParameterCounts {
	const d = c.width;
	const tokenEmbeddings = c.vocabulary * d;
	const positionEmbeddings = c.context * d;
	const attentionPerBlock = 4 * d * d;
	const feedForwardPerBlock = 8 * d * d;
	const attention = attentionPerBlock * c.blocks;
	const feedForward = feedForwardPerBlock * c.blocks;
	return {
		tokenEmbeddings,
		positionEmbeddings,
		attentionPerBlock,
		feedForwardPerBlock,
		attention,
		feedForward,
		total: tokenEmbeddings + positionEmbeddings + attention + feedForward,
		feedForwardShare: feedForwardPerBlock / (attentionPerBlock + feedForwardPerBlock)
	};
}

/** The feed-forward layer's widths for vector size d: d → 4d → d (slide 26: 768 → 3,072 → 768). */
export function feedForwardWidths(d: number): [number, number, number] {
	return [d, 4 * d, d];
}
