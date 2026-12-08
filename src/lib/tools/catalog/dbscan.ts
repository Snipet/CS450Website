import type { ToolMeta } from '../types';

export const tool: ToolMeta = {
	slug: 'dbscan',
	title: 'DBSCAN',
	summary:
		'Labels 2-D points as core, border or noise for a radius Eps and a count MinPts, links core points into clusters step by step, shows any point’s Eps neighborhood, and plots the sorted k-distances for choosing Eps.',
	topic: 'ml',
	order: 60,
	cites: [{ deck: 'clustering', slide: [45, 48] }],
	keywords: [
		'DBSCAN',
		'density-based clustering',
		'Eps',
		'MinPts',
		'core point',
		'border point',
		'noise',
		'neighborhood',
		'k-NN distance',
		'knee',
		'arbitrary shapes',
		'partial clustering'
	]
};
