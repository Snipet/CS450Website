/**
 * The Prune view's steps: the grown tree, one step per internal node
 * reduced-error pruning considers (slide 85), and the result.
 */
import type { PruneResult, PruneStep } from '$lib/theory/trees';

export interface PruneViewStep {
	kind: 'start' | 'consider' | 'end';
	/** The node considered ('consider'). */
	step: PruneStep | null;
	/** Nodes pruned after this step (original tree ids). */
	pruned: number[];
	/** Validation examples correct after this step. */
	correct: number;
}

export function pruneViewSteps(result: PruneResult): PruneViewStep[] {
	const out: PruneViewStep[] = [{ kind: 'start', step: null, pruned: [], correct: result.initial }];
	let correct = result.initial;
	for (const s of result.steps) {
		if (s.kept) correct = s.after;
		out.push({ kind: 'consider', step: s, pruned: s.pruned, correct });
	}
	const last = out[out.length - 1];
	out.push({ kind: 'end', step: null, pruned: last.pruned, correct });
	return out;
}
