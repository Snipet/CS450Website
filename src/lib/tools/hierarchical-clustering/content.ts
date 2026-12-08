/**
 * Statements and questions from the Clustering deck's hierarchical
 * clustering slides (31–44), each with the slide it comes from.
 */
import type { Citation } from '$lib/lectures';
import type { Linkage } from '$lib/theory/clustering';

export interface NoteSection {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
	preset?: { id: string; label: string };
}

/** Each cluster proximity as the slides define it, with its view and pros and cons (slides 35–40). */
export const LINKAGE_NOTES: Record<
	Linkage,
	{
		definition: string;
		/** The view the slide names (slides 35–38; slide 40 names none for Ward). */
		view: string | null;
		pros: string[];
		cons: string[];
		cite: Citation;
	}
> = {
	min: {
		definition:
			'MIN (single link): the distance between the closest pair of points, one in each cluster.',
		view: 'Graph-based view',
		pros: ['Can handle non-elliptical shapes.'],
		cons: ['Sensitive to noise and outliers.'],
		cite: { deck: 'clustering', slide: 35 }
	},
	max: {
		definition:
			'MAX (complete link): the distance between the farthest pair of points, one in each cluster.',
		view: 'Graph-based view',
		pros: ['Less susceptible to noise and outliers.'],
		cons: ['Tends to break large clusters.', 'Biased towards globular clusters.'],
		cite: { deck: 'clustering', slide: 36 }
	},
	average: {
		definition:
			'Group average: the average of the distances between every point of one cluster and every point of the other.',
		view: 'Graph-based view',
		pros: ['A compromise between MIN and MAX.'],
		cons: [],
		cite: { deck: 'clustering', slide: 37 }
	},
	centroid: {
		definition: 'Distance between centroids: the distance between the two clusters’ centroids.',
		view: 'Prototype-based view',
		pros: [],
		cons: [],
		cite: { deck: 'clustering', slide: 38 }
	},
	ward: {
		definition:
			'Ward’s linkage: merge the two clusters whose union increases the total SSE the least; the same objective as k-means, applied hierarchically.',
		view: null,
		pros: [
			'Less susceptible to noise and outliers than MIN.',
			'Can be used to initialize k-means.'
		],
		cons: ['Biased toward globular clusters, like MAX.'],
		cite: { deck: 'clustering', slide: 40 }
	}
};

export const NOTES: readonly NoteSection[] = [
	{
		id: 'overview',
		title: 'Hierarchical clustering',
		cite: { deck: 'clustering', slide: 31 },
		points: [
			'Produces a set of nested clusters organized as a hierarchical tree.',
			'Can be visualized as a dendrogram: a tree-like diagram that records the sequence of merges or splits.'
		]
	},
	{
		id: 'approaches',
		title: 'Agglomerative and divisive',
		cite: { deck: 'clustering', slide: 32 },
		points: [
			'Agglomerative: start with the data points as individual clusters (bottom-up); at each step merge the closest pair of clusters. A definition of “cluster proximity” is needed.',
			'Divisive: start with one all-inclusive cluster (top-down); at each step split a cluster until only singleton clusters remain. Which cluster to split, and how, must be decided.'
		]
	},
	{
		id: 'why',
		title: 'Why hierarchical clustering?',
		cite: { deck: 'clustering', slide: 33 },
		points: [
			'No particular number of clusters has to be assumed: any desired number of clusters can be obtained by cutting the dendrogram at the proper level.',
			'The clusters may correspond to meaningful taxonomies (biological sciences: the animal kingdom, phylogeny reconstruction).'
		],
		preset: { id: 'twenty-min', label: 'MIN, cut into four clusters' }
	},
	{
		id: 'algorithm',
		title: 'The agglomerative algorithm',
		cite: { deck: 'clustering', slide: 34 },
		points: [
			'Originally, the proximity matrix holds the distance between two points.',
			'After each merge, update it with the distance between two clusters, which needs a definition (slides 35–40).'
		],
		preset: { id: 'slide-41-min', label: 'MIN (single link)' }
	},
	{
		id: 'complexity',
		title: 'Time and space',
		cite: { deck: 'clustering', slide: [41, 43] },
		points: [
			'Space complexity O(n²): the proximity matrix.',
			'Time complexity O(n³): n steps (the number of merges; strictly n − 1), and at each step the n² proximity matrix must be searched.'
		]
	},
	{
		id: 'limits',
		title: 'Limitations',
		cite: { deck: 'clustering', slide: 44 },
		points: [
			'No backtracking: once a decision is made to combine two clusters, it cannot be undone.'
		]
	}
];

export interface Question {
	id: string;
	question: string;
	answer: string;
	cite: Citation;
	presets?: readonly { id: string; label: string }[];
}

export const QUESTIONS: readonly Question[] = [
	{
		id: 'first',
		question: 'What’s the first merge?',
		answer:
			'{3,6}: 0.11 is the smallest entry of the proximity matrix. The next merge is {2,5} at 0.14, which leaves the clusters {3,6}, {2,5}, {4} and {1} of slide 42.',
		cite: { deck: 'clustering', slide: 41 },
		presets: [{ id: 'slide-41-min', label: 'MIN (single link)' }]
	},
	{
		id: 'next',
		question:
			'With clusters {3,6}, {2,5}, {4} and {1} and MIN as the cluster proximity, what’s the next merge?',
		answer:
			'MIN({3,6},{2,5}) = 0.15 is the next smallest value, so {3,6} and {2,5} merge. MIN({3,6},{4}) is 0.15 too (a tie the slide does not mention); {4} joins at 0.15 in the next merge and {1} at 0.22.',
		cite: { deck: 'clustering', slide: 42 },
		presets: [{ id: 'slide-41-min', label: 'MIN (single link)' }]
	},
	{
		id: 'define',
		question: 'How should the distance between two clusters be defined when the matrix is updated?',
		answer:
			'MIN (closest pair), MAX (farthest pair), group average (all pairs), distance between centroids, or Ward’s linkage (the smallest increase in SSE). The choice affects the result.',
		cite: { deck: 'clustering', slide: 34 },
		presets: [
			{ id: 'slide-41-max', label: 'MAX' },
			{ id: 'slide-41-average', label: 'Group average' },
			{ id: 'slide-41-ward', label: 'Ward' }
		]
	}
];
