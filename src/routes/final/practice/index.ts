/**
 * Every practice drill of the final review page by id. Each topic group keeps
 * its drills (components with no required props) and their metadata in its
 * own folder; the sheet names drills by these ids. Components load when a
 * practice disclosure first opens, so the page itself carries only the
 * metadata.
 */
import type { Component } from 'svelte';
import { K_MEANS_DRILL, LINKAGE_DRILL } from './clustering';
import { ARC_CONSISTENCY_DRILL, ORDERING_DRILL } from './csp';
import { ATTENTION_DRILL, DECODING_DRILL } from './llm';
import { CONFUSION_MATRIX_DRILL, CROSS_VALIDATION_DRILL } from './ml';
import { NEURON_DRILL, SOFTMAX_DRILL } from './neural';
import { BAYES_RULE_DRILL, INDEPENDENCE_DRILL, PARAMETER_COUNT_DRILL } from './prob';
import { Q_LEARNING_DRILL, VALUE_ITERATION_DRILL } from './rl';
import { DECISION_TREE_DRILL, ENSEMBLE_VOTE_DRILL } from './trees';

export interface DrillEntry {
	id: string;
	/** "Practice: …", the summary of the item's practice disclosure. */
	title: string;
	/** One line: what the drill asks. */
	description: string;
	/** A few words for a label that names several drills ("k-means"). */
	short?: string;
	/** Loads the drill's component. */
	load: () => Promise<{ default: Component }>;
}

/** The drills in sheet order. */
export const DRILL_LIST: readonly DrillEntry[] = [
	{ ...ARC_CONSISTENCY_DRILL, load: () => import('./csp/ArcConsistencyDrill.svelte') },
	{ ...ORDERING_DRILL, load: () => import('./csp/OrderingDrill.svelte') },
	{ ...BAYES_RULE_DRILL, load: () => import('./prob/BayesRuleDrill.svelte') },
	{ ...INDEPENDENCE_DRILL, load: () => import('./prob/IndependenceDrill.svelte') },
	{ ...PARAMETER_COUNT_DRILL, load: () => import('./prob/ParameterCountDrill.svelte') },
	{ ...CONFUSION_MATRIX_DRILL, load: () => import('./ml/ConfusionMatrixDrill.svelte') },
	{ ...CROSS_VALIDATION_DRILL, load: () => import('./ml/CrossValidationDrill.svelte') },
	{
		...K_MEANS_DRILL,
		short: 'k-means',
		load: () => import('./clustering/KMeansDrill.svelte')
	},
	{
		...LINKAGE_DRILL,
		short: 'the next merge',
		load: () => import('./clustering/LinkageDrill.svelte')
	},
	{ ...DECISION_TREE_DRILL, load: () => import('./trees/DecisionTreeDrill.svelte') },
	{ ...ENSEMBLE_VOTE_DRILL, load: () => import('./trees/EnsembleVoteDrill.svelte') },
	{ ...NEURON_DRILL, load: () => import('./neural/NeuronDrill.svelte') },
	{ ...SOFTMAX_DRILL, load: () => import('./neural/SoftmaxDrill.svelte') },
	{ ...DECODING_DRILL, load: () => import('./llm/DecodingDrill.svelte') },
	{ ...ATTENTION_DRILL, load: () => import('./llm/AttentionDrill.svelte') },
	{ ...VALUE_ITERATION_DRILL, load: () => import('./rl/ValueIterationDrill.svelte') },
	{ ...Q_LEARNING_DRILL, load: () => import('./rl/QLearningDrill.svelte') }
];

/** The drill ids the sheet may name. */
export const DRILL_IDS = [
	'arc-consistency',
	'ordering-heuristics',
	'bayes-rule',
	'network-independence',
	'parameter-counts',
	'ml-confusion-matrix',
	'ml-cross-validation',
	'clustering-k-means',
	'clustering-linkage',
	'trees-id3',
	'trees-ensemble-vote',
	'neural-neuron',
	'neural-softmax',
	'llm-decoding',
	'llm-attention',
	'rl-value-iteration',
	'rl-q-learning'
] as const;

export type DrillId = (typeof DRILL_IDS)[number];

export const DRILLS = Object.fromEntries(DRILL_LIST.map((d) => [d.id, d])) as Record<
	DrillId,
	DrillEntry
>;

/** The practice disclosure's summary for an item's drills. */
export function practiceTitle(ids: readonly DrillId[]): string {
	if (ids.length === 1) return DRILLS[ids[0]].title;
	const names = ids.map((id) => DRILLS[id].short ?? DRILLS[id].title.replace(/^Practice: /, ''));
	return `Practice: ${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}
