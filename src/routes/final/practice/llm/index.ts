/**
 * Practice drills for the final review's "Large language models" topics
 * (Large Language Models deck): decoding a next-token distribution, and
 * attention for one query with the causal mask. Each drill is a component
 * with no required props; the metadata says what it asks.
 */
import type { Component } from 'svelte';
import AttentionDrill from './AttentionDrill.svelte';
import DecodingDrill from './DecodingDrill.svelte';

export { AttentionDrill, DecodingDrill };

export interface DrillMeta {
	id: string;
	title: string;
	/** One line: what the drill asks. */
	description: string;
}

export const DECODING_DRILL: DrillMeta = {
	id: 'llm-decoding',
	title: 'Practice: greedy, top-k, top-p and temperature',
	description:
		'A next-token distribution: the token greedy decoding picks, the tokens top-k and top-p keep with their renormalized probabilities, and the probabilities of given scores at a temperature T.'
};

export const ATTENTION_DRILL: DrillMeta = {
	id: 'llm-attention',
	title: 'Practice: attention for one query',
	description:
		'One query against 3–4 keys: the scores q·key (optionally divided by √d_k), the softmax weights, the output vector from the values, and the tokens the causal mask lets a token attend to.'
};

/** The drills in topic order, each with its component. */
export const LLM_DRILLS: readonly (DrillMeta & { component: Component })[] = [
	{ ...DECODING_DRILL, component: DecodingDrill },
	{ ...ATTENTION_DRILL, component: AttentionDrill }
];
