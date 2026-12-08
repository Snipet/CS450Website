import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'hierarchical-clustering',
	title: 'Hierarchical clustering',
	summary:
		'Runs agglomerative clustering step by step on a proximity matrix or 2-D points with MIN, MAX, group average, centroid or Ward linkage, showing each merge, the updated matrix, the growing dendrogram, and the clusters of a cut.',
	topic: 'ml',
	order: 50,
	cites: [
		{ deck: 'clustering', slide: [30, 34] },
		{ deck: 'clustering', slide: [35, 40] },
		{ deck: 'clustering', slide: [41, 44] }
	],
	keywords: [
		'hierarchical clustering',
		'agglomerative',
		'divisive',
		'dendrogram',
		'proximity matrix',
		'single link',
		'complete link',
		'MIN',
		'MAX',
		'group average',
		'centroid distance',
		'Ward',
		'cut the dendrogram',
		'nested clusters',
		'O(n³)'
	]
};
