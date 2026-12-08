/**
 * Pseudocode listings as printed on the slides: basic K-means (Clustering,
 * slide 17) and agglomerative clustering (slide 34).
 */
import type { StopRule } from '$lib/theory/clustering';

export interface CodeLineSpec {
	/** The number printed on the slide. */
	n: number;
	text: string;
	indent: number;
	/** A note under the line (e.g. the stop rule in use). */
	note?: string;
}

/** Slide 17; with the slide 22 stop rule, line 5 carries a note. */
export function kMeansCode(stop: StopRule): CodeLineSpec[] {
	return [
		{ n: 1, text: 'Select K points as the initial centroids.', indent: 0 },
		{ n: 2, text: 'repeat', indent: 0 },
		{
			n: 3,
			text: 'Form K clusters by assigning all points to the closest centroid.',
			indent: 1
		},
		{ n: 4, text: 'Recompute the centroid of each cluster.', indent: 1 },
		{
			n: 5,
			text: 'until The centroids don’t change',
			indent: 0,
			note:
				stop === 'one-percent'
					? 'In use instead: “repeat until only 1% of the points change clusters” (slide 22).'
					: undefined
		}
	];
}

/** Slide 34. */
export const AGGLOMERATIVE_CODE: readonly CodeLineSpec[] = [
	{ n: 1, text: 'Compute the proximity matrix', indent: 0 },
	{ n: 2, text: 'Let each data point be a cluster', indent: 0 },
	{ n: 3, text: 'Repeat', indent: 0 },
	{ n: 4, text: 'Merge the two closest clusters', indent: 1 },
	{ n: 5, text: 'Update the proximity matrix', indent: 1 },
	{ n: 6, text: 'Until only a single cluster remains', indent: 0 }
];
