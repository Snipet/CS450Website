/**
 * What the random forest tool's views compute from its state: the forest's
 * options, the build trace (a bootstrap sample step, then one step per node,
 * for each tree), and what the tree drawing shows at a step.
 */
import {
	type Dataset,
	type Forest,
	type ForestOptions,
	type SubsetRule,
	subsetSize
} from '$lib/theory/trees';
import type { RandomForestScenario, SubsetChoice } from './state';

/** m for a subset choice and d features. */
export function chosenM(subset: SubsetChoice, m: number, d: number): number {
	if (subset === 'custom') return Math.max(1, Math.min(d, m));
	return subsetSize(d, subset as SubsetRule);
}

/** The settings that grow the forest of the build and vote views. */
export type ForestSettingsValue = Pick<
	RandomForestScenario,
	'trees' | 'randomize' | 'subset' | 'm' | 'topK' | 'bootstrap' | 'seed' | 'measure' | 'algorithm'
>;

/** The forest options of the build and vote views. */
export function forestOptions(
	s: ForestSettingsValue,
	data: Pick<Dataset, 'attributes'>
): ForestOptions {
	const d = data.attributes.length;
	return {
		trees: s.trees,
		m: s.randomize === 'features' ? chosenM(s.subset, s.m, d) : null,
		topK: s.randomize === 'top-k' ? s.topK : null,
		bootstrap: s.bootstrap,
		seed: s.seed,
		measure: s.measure,
		algorithm: s.algorithm
	};
}

export type TraceStep =
	{ tree: number; kind: 'sample' } | { tree: number; kind: 'node'; node: number };

/** For each tree: its bootstrap sample, then each node in the order it is decided. */
export function buildTrace(forest: Forest): TraceStep[] {
	return forest.trees.flatMap((t): TraceStep[] => [
		{ tree: t.index, kind: 'sample' },
		...t.result.steps.map((s) => ({ tree: t.index, kind: 'node' as const, node: s.node }))
	]);
}

/** The step where tree t starts (its sample). */
export function treeStart(trace: readonly TraceStep[], t: number): number {
	const i = trace.findIndex((s) => s.tree === t);
	return i < 0 ? 0 : i;
}

/** Nodes drawn at a step: decided ones and pending ones ("?"), with the current node. */
export function treeAtStep(
	forest: Forest,
	step: TraceStep | undefined
): { visible: Set<number>; pending: Set<number>; current: number | null } {
	if (!step) return { visible: new Set(), pending: new Set(), current: null };
	const tree = forest.trees[step.tree].result.tree;
	if (step.kind === 'sample')
		return { visible: new Set([0]), pending: new Set([0]), current: null };
	const visible = new Set<number>();
	const pending = new Set<number>();
	for (const n of tree.nodes) {
		if (n.id <= step.node) visible.add(n.id);
		else if (n.parent !== null && n.parent <= step.node) {
			visible.add(n.id);
			pending.add(n.id);
		}
	}
	return { visible, pending, current: step.node };
}

/** A record's name: its id, else its row number. */
export const recordName = (data: Pick<Dataset, 'training'>, i: number): string =>
	data.training[i]?.id ?? String(i + 1);
