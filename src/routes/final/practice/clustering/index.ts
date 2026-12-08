/**
 * Practice drills for the final review's "Clustering" topics (Clustering
 * deck): one iteration of k-means by hand, and the next merge of
 * agglomerative clustering under MIN, MAX and group average. Each drill is a
 * component with no required props; the metadata says what it asks.
 */

export interface DrillMeta {
	id: string;
	title: string;
	/** One line: what the drill asks. */
	description: string;
}

export const K_MEANS_DRILL: DrillMeta = {
	id: 'clustering-k-means',
	title: 'Practice: one iteration of k-means',
	description:
		'Six to eight points with whole-number coordinates and two or three initial centroids: assign each point to its closest centroid (Euclidean distance), compute the new centroids and the SSE of the new clusters, and say whether a point changes cluster in the next assignment step; the answer tabulates every distance and writes the means and squared errors as exact fractions.'
};

export const LINKAGE_DRILL: DrillMeta = {
	id: 'clustering-linkage',
	title: 'Practice: the next merge under MIN, MAX and group average',
	description:
		'A distance matrix of four to six points and the clusters after the first merges: the next merge and the merge distance under MIN (single link), MAX (complete link) and group average; the answer shows each proximity matrix of the current clusters and writes every entry out from the point-to-point distances.'
};
