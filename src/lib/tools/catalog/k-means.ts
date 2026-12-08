import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'k-means',
	title: 'k-means clustering',
	summary:
		'Runs k-means step by step on 2-D points (assign, update, SSE, stop rule) with manual, random or k-means++ initial centroids, Euclidean or Manhattan distance, feature scaling and empty-cluster handling, and compares k with the elbow of the SSE curve and the silhouette coefficient.',
	topic: 'ml',
	order: 40,
	cites: [
		{ deck: 'clustering', slide: [3, 15] },
		{ deck: 'clustering', slide: [16, 29] },
		{ deck: 'clustering', slide: [49, 51] },
		{ deck: 'ml-intro', slide: [34, 35] }
	],
	keywords: [
		'k-means',
		'kmeans',
		'clustering',
		'cluster analysis',
		'unsupervised learning',
		'centroid',
		'medoid',
		'SSE',
		'sum of squared error',
		'k-means++',
		'initial centroids',
		'Euclidean distance',
		'Manhattan distance',
		'z-score',
		'min-max scaling',
		'empty cluster',
		'outliers',
		'elbow method',
		'silhouette coefficient',
		'partitional',
		'hierarchical',
		'exclusive',
		'well-separated',
		'center-based',
		'contiguous'
	]
};
