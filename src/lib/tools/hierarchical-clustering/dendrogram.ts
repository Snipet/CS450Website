/**
 * Dendrogram geometry (Clustering, slides 31, 42): leaves in the run's leaf
 * order, each merge drawn at its height, and the merges done by a step.
 */
import type { HierResult, HierStep } from '$lib/theory/clustering';

export interface DendrogramLink {
	/** Index into result.merges. */
	merge: number;
	/** Cluster ids. */
	left: number;
	right: number;
	cluster: number;
	/** Positions (leaf slots, 0 … n − 1) and heights of the two children and of the merge. */
	xl: number;
	xr: number;
	hl: number;
	hr: number;
	x: number;
	h: number;
}

export interface DendrogramLayout {
	/** Leaf slot of each point. */
	slot: number[];
	/** Horizontal position of each cluster id. */
	x: number[];
	links: DendrogramLink[];
	/** Largest merge height (0 without merges). */
	top: number;
}

export function dendrogramLayout(result: HierResult): DendrogramLayout {
	const slot = new Array<number>(result.n).fill(0);
	result.order.forEach((p, i) => (slot[p] = i));
	const x = new Array<number>(result.clusters.length).fill(0);
	for (let i = 0; i < result.n; i++) x[i] = slot[i];
	const links: DendrogramLink[] = result.merges.map((m, i) => {
		const xl = x[m.left];
		const xr = x[m.right];
		x[m.cluster] = (xl + xr) / 2;
		return {
			merge: i,
			left: m.left,
			right: m.right,
			cluster: m.cluster,
			xl,
			xr,
			hl: result.clusters[m.left].height,
			hr: result.clusters[m.right].height,
			x: x[m.cluster],
			h: m.height
		};
	});
	return { slot, x, links, top: Math.max(0, ...result.merges.map((m) => m.height)) };
}

/** Merges completed after a step: none at init, merge m − 1 … at update steps, all when done. */
export function mergesDone(result: HierResult, step: HierStep | undefined): number {
	if (!step) return 0;
	if (step.kind === 'init') return 0;
	if (step.kind === 'done') return result.merges.length;
	return step.kind === 'update' ? step.merge! + 1 : step.merge!;
}

/** The merge a step is about (merge and update steps), else null. */
export function currentMerge(step: HierStep | undefined): number | null {
	return step && (step.kind === 'merge' || step.kind === 'update') ? step.merge : null;
}

/** Where the cut line goes for k clusters: between the two merge heights, or null. */
export function cutHeight(range: [number, number] | null, top: number): number | null {
	if (!range) return null;
	const [lo, hi] = range;
	if (!Number.isFinite(hi)) return top > 0 ? top * 1.06 : 1;
	return (lo + hi) / 2;
}
