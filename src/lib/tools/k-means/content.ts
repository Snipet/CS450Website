/**
 * Statements and questions from the Clustering deck (and the Machine
 * Learning deck's unsupervised-learning slides) shown under the k-means tool,
 * each with the slide it comes from.
 */
import type { Citation } from '$lib/lectures';

export interface NoteSection {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
	/** A preset that shows the section on data. */
	preset?: { id: string; label: string };
}

export const CONCEPTS: readonly NoteSection[] = [
	{
		id: 'analysis',
		title: 'Cluster analysis',
		cite: { deck: 'clustering', slide: [3, 4] },
		points: [
			'Dividing data into groups (clusters) in some meaningful or useful way; clustering should capture the “natural structure of the data”.',
			'Objects within a group are similar to one another and different from the objects in other groups: intra-cluster distances are minimized, inter-cluster distances are maximized.'
		]
	},
	{
		id: 'unsupervised',
		title: 'Unsupervised classification',
		cite: { deck: 'clustering', slide: 9 },
		points: [
			'Clustering creates a labeling of objects with cluster (class) labels, but the labels are derived exclusively from the data.',
			'It is sometimes called unsupervised classification: there is no model from training data with class labels.'
		]
	},
	{
		id: 'unsupervised-learning',
		title: 'Unsupervised learning',
		cite: { deck: 'ml-intro', slide: [34, 37] },
		points: [
			'Given only unlabeled data as input, learn some sort of structure. The objective is often more vague or subjective than in supervised learning.',
			'Clustering: discover groups of “similar” data points.',
			'Quantization: map a continuous input to a discrete (more compact) output, such as the number of a point’s group.'
		],
		preset: { id: 'ml-intro', label: 'Three groups of points' }
	},
	{
		id: 'clusterings',
		title: 'Types of clusterings',
		cite: { deck: 'clustering', slide: [10, 12] },
		points: [
			'Partitional: a division of the data into non-overlapping clusters, each object in exactly one subset. Hierarchical: nested clusters organized as a tree; each node is the union of its children, the root holds all objects, the leaves are single objects.',
			'Complete: every object is assigned to a cluster. Partial: not every object needs to be assigned (noise, outliers, “uninteresting background” data).',
			'Exclusive: each object is assigned to one cluster. Non-exclusive: objects may belong to several clusters (a “student employee”).',
			'K-means gives a partitional, complete, exclusive clustering.'
		]
	},
	{
		id: 'clusters',
		title: 'Types of clusters',
		cite: { deck: 'clustering', slide: [13, 15] },
		points: [
			'Well-separated: any point in a cluster is closer to every other point in the cluster than to any point not in the cluster.',
			'Center-based: an object in a cluster is closer to the center of its cluster than to the center of any other cluster.',
			'Contiguous: a point in a cluster is closer to one or more other points in the cluster than to any point not in the cluster.'
		]
	},
	{
		id: 'center',
		title: 'Centroid and medoid',
		cite: { deck: 'clustering', slide: 14 },
		points: [
			'Centroid: the mean of all the points in the cluster (usually for continuous attributes).',
			'Medoid: the most “representative” point of a cluster (usually for categorical attributes). The cluster table lists each cluster’s medoid: the point with the smallest total distance to the other points of its cluster.'
		]
	}
];

export const NOTES: readonly NoteSection[] = [
	{
		id: 'kmeans',
		title: 'K-means',
		cite: { deck: 'clustering', slide: 17 },
		points: [
			'Prototype-based clustering: each cluster is represented by its centroid.',
			'k, the number of clusters, is chosen by the data analyst.',
			'Repeat the two steps, assign every point to its closest centroid and recompute the centroids, until the centroids don’t change.'
		],
		preset: { id: 'slide-18', label: 'Three clusters, first six iterations' }
	},
	{
		id: 'initial',
		title: 'Initial centroids',
		cite: { deck: 'clustering', slide: [20, 21] },
		points: [
			'One strategy: choose the k centroids at random.',
			'Different runs on the same data produce different iterations (the starting clusters differ) and may produce different final clusters.',
			'Other solutions: multiple runs; select more than k initial centroids and keep the k most widely separated (slide 26).'
		],
		preset: { id: 'poor-start', label: 'Poor initial centroids' }
	},
	{
		id: 'kmeanspp',
		title: 'k-means++ seeding',
		cite: { deck: 'clustering', slide: 27 },
		points: [
			'Choose the first centroid uniformly at random.',
			'D(x) is the distance from x to the nearest chosen centroid; pick the next centroid with probability ∝ D(x)², repeat until k, then run k-means.',
			'It spreads the centroids out but rarely picks outliers; the expected SSE is within O(log k) of optimal.'
		],
		preset: { id: 'kmeans-pp', label: 'k-means++ seeding' }
	},
	{
		id: 'stop',
		title: 'When to stop',
		cite: { deck: 'clustering', slide: 22 },
		points: [
			'Most convergence happens in the first few iterations.',
			'Sometimes the termination condition is “repeat until only 1% of the points change clusters”.'
		]
	},
	{
		id: 'distance',
		title: 'Distance and feature scaling',
		cite: { deck: 'clustering', slide: [23, 24] },
		points: [
			'The analyst decides how points are assigned to the closest centroid: Euclidean or Manhattan distance.',
			'Distance measures treat every unit as equal: income in dollars (0–200,000) swamps age in years (0–100), and the clusters reflect the units, not the structure.',
			'Standardize each attribute first: z-score (x − mean) / standard deviation, or min–max scaling to [0, 1]. Scaling is a modeling choice.'
		],
		preset: { id: 'scaling-raw', label: 'Raw units (illustrative)' }
	},
	{
		id: 'sse',
		title: 'Sum of the squared error',
		cite: { deck: 'clustering', slide: 25 },
		points: [
			'SSE is the objective function: the “error” of each point is its distance to its centroid, and SSE is the total of the squared errors.',
			'Given two clusterings from two runs of k-means, prefer the one with the smaller SSE: it is a better representation.',
			'Written out (the standard formula; the slide gives it in words): SSE is the sum of dist(cᵢ, x)² over every cluster Cᵢ and every point x in Cᵢ, cᵢ being the centroid of Cᵢ.'
		],
		preset: { id: 'random', label: 'Random initial centroids' }
	},
	{
		id: 'issues',
		title: 'Empty clusters and outliers',
		cite: { deck: 'clustering', slide: [28, 29] },
		points: [
			'Basic k-means may yield empty clusters. One strategy: give the empty cluster the point that is farthest away from any current centroid. Another: choose a point from the cluster with the highest SSE, which splits that cluster and reduces the overall SSE.',
			'Outliers can unduly influence the clusters found: the centroids may be less representative. It is often useful to eliminate outliers beforehand.'
		],
		preset: { id: 'empty', label: 'An empty cluster' }
	},
	{
		id: 'choose',
		title: 'Choosing k',
		cite: { deck: 'clustering', slide: [49, 51] },
		points: [
			'Try different numbers of clusters and compare a statistical measure: SSE or the silhouette coefficient.',
			'Elbow method: run k-means for k = 1, 2, 3, … and plot SSE against k. SSE always decreases as k grows (k = n gives SSE = 0), so a smaller SSE is only “better” when k is fixed. Look for the elbow, where adding clusters stops helping much; it is often ambiguous.',
			'Silhouette: s(i) = (b(i) − a(i)) / max(a(i), b(i)) ranges from −1 to 1: near 1 well clustered, near 0 on a boundary, negative likely misassigned. Prefer the k with the highest average s(i).'
		],
		preset: { id: 'four-groups', label: 'Four groups (illustrative)' }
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
		id: 'how-many',
		question: 'How many clusters?',
		answer:
			'To the human visual system the 20 points look like two clusters, but it really depends on the characteristics of the data: two, four or six clusters may not be unreasonable. The notion of a cluster can be ambiguous.',
		cite: { deck: 'clustering', slide: [7, 8] },
		presets: [
			{ id: 'twenty-2', label: 'Two clusters' },
			{ id: 'twenty-4', label: 'Four clusters' },
			{ id: 'twenty-6', label: 'Six clusters' }
		]
	},
	{
		id: 'equal',
		question: 'Should every attribute count equally?',
		answer:
			'The slide leaves it open: scaling is a modeling choice. Without scaling, the attribute with the largest units dominates the distances; after standardizing, each attribute has the same spread.',
		cite: { deck: 'clustering', slide: 24 },
		presets: [
			{ id: 'scaling-raw', label: 'Raw units' },
			{ id: 'scaling-z', label: 'After z-scores' }
		]
	}
];
