/**
 * Point sets drawn for the three types of clusters of Clustering slides
 * 13–15 (well-separated, center-based, contiguous). The data are made up
 * (seeded, reproducible); each point carries the cluster it belongs to.
 */
import { seededRandom } from '$lib/theory/clustering';

export interface TypePoint {
	x: number;
	y: number;
	cluster: number;
}

export interface ClusterTypeFigure {
	id: 'well-separated' | 'center-based' | 'contiguous';
	title: string;
	/** The caption printed under the slide's figure. */
	caption: string;
	slide: number;
	points: TypePoint[];
	/** Centers drawn with a "+" (center-based). */
	centers: { x: number; y: number }[];
}

function disc(
	rand: () => number,
	cx: number,
	cy: number,
	r: number,
	n: number,
	cluster: number
): TypePoint[] {
	return Array.from({ length: n }, () => {
		const a = rand() * 2 * Math.PI;
		const d = r * Math.sqrt(rand());
		return { x: cx + d * Math.cos(a), y: cy + d * Math.sin(a), cluster };
	});
}

/** The three figures, in slide order. */
export function clusterTypeFigures(seed = 13): ClusterTypeFigure[] {
	const rand = seededRandom(seed);
	const ring: TypePoint[] = Array.from({ length: 26 }, (_, i) => {
		const a = (i / 26) * 2 * Math.PI * 0.82 + 0.55;
		return { x: 7.2 + 1.7 * Math.cos(a), y: 2.2 + 1.7 * Math.sin(a), cluster: 1 };
	});
	const curve: TypePoint[] = Array.from({ length: 22 }, (_, i) => {
		const t = i / 21;
		return { x: 0.4 + 3.6 * t, y: 2.2 + 1.3 * Math.sin(t * 2 * Math.PI), cluster: 0 };
	});
	return [
		{
			id: 'well-separated',
			title: 'Well-separated',
			caption:
				'Each point is closer to all of the points in its cluster than to any point in another cluster.',
			slide: 13,
			points: [...disc(rand, 2, 2.2, 1.1, 16, 0), ...disc(rand, 7.5, 2.2, 1.1, 16, 1)],
			centers: []
		},
		{
			id: 'center-based',
			title: 'Center-based',
			caption:
				'Each point is closer to the center of its cluster than to the center of any other cluster.',
			slide: 14,
			points: [...disc(rand, 3.3, 2.2, 1.5, 22, 0), ...disc(rand, 6.3, 2.2, 1.5, 22, 1)],
			centers: [
				{ x: 3.3, y: 2.2 },
				{ x: 6.3, y: 2.2 }
			]
		},
		{
			id: 'contiguous',
			title: 'Contiguous',
			caption:
				'Each point is closer to at least one point in its cluster than to any point in another cluster.',
			slide: 15,
			points: [...curve, ...ring, ...disc(rand, 7.2, 2.2, 0.5, 8, 2)],
			centers: []
		}
	];
}
