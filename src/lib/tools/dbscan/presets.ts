/**
 * Presets for the DBSCAN tool: the eleven points of Clustering slide 46
 * (read from the figure, MinPts = 4) and illustrative data for slide 47's
 * strengths and weaknesses (two moons; clusters of different densities).
 */
import type { Preset } from '$lib/components/ui/types';
import {
	DBSCAN_EPS,
	DBSCAN_MIN_PTS,
	DBSCAN_NAMES,
	DBSCAN_POINTS,
	formatPointsText,
	type Vector
} from '$lib/theory/clustering';
import type { DbscanScenario } from './state';

export const SLIDE_46_TEXT = formatPointsText(
	{ points: DBSCAN_POINTS, names: [...DBSCAN_NAMES] },
	{
		comment:
			'Clustering, slide 46: eleven points read from the figure, in units of Eps\n(Eps = 1, origin at the core point C).'
	}
);

/** Two half-moons of 50 points each plus six scattered points (illustrative, slide 47). */
export const MOONS: readonly Vector[] = [
	[0.97, -0.05],
	[0.92, 0.07],
	[0.98, 0.09],
	[0.96, 0.15],
	[0.93, 0.3],
	[1.03, 0.44],
	[0.92, 0.41],
	[0.92, 0.39],
	[0.92, 0.52],
	[0.83, 0.54],
	[0.78, 0.6],
	[0.87, 0.68],
	[0.73, 0.68],
	[0.7, 0.75],
	[0.59, 0.73],
	[0.56, 0.8],
	[0.54, 0.91],
	[0.63, 0.82],
	[0.37, 1],
	[0.35, 0.94],
	[0.33, 0.91],
	[0.24, 0.97],
	[0.17, 0.97],
	[0.12, 0.97],
	[0.06, 0.97],
	[0, 0.95],
	[-0.12, 1.01],
	[-0.23, 1.06],
	[-0.24, 1.01],
	[-0.31, 0.88],
	[-0.28, 1.01],
	[-0.44, 0.92],
	[-0.41, 0.89],
	[-0.53, 0.92],
	[-0.47, 1.01],
	[-0.61, 0.86],
	[-0.6, 0.88],
	[-0.75, 0.75],
	[-0.71, 0.63],
	[-0.79, 0.67],
	[-0.8, 0.62],
	[-0.77, 0.47],
	[-0.93, 0.58],
	[-0.97, 0.52],
	[-0.95, 0.33],
	[-0.96, 0.28],
	[-0.95, 0.32],
	[-0.89, 0.21],
	[-1.02, 0.13],
	[-1.06, 0.1],
	[0.01, 0.34],
	[-0.12, 0.4],
	[-0.1, 0.32],
	[0.08, 0.18],
	[0.03, 0.27],
	[0.05, 0.12],
	[0.06, 0.19],
	[0.03, -0.05],
	[0.2, -0.02],
	[0.14, -0.09],
	[0.21, -0.21],
	[0.25, -0.15],
	[0.29, -0.18],
	[0.44, -0.24],
	[0.42, -0.26],
	[0.52, -0.36],
	[0.6, -0.35],
	[0.61, -0.46],
	[0.61, -0.37],
	[0.71, -0.58],
	[0.68, -0.53],
	[0.82, -0.55],
	[0.74, -0.46],
	[0.85, -0.43],
	[1.02, -0.63],
	[1.07, -0.55],
	[1.08, -0.51],
	[1.11, -0.52],
	[1.11, -0.51],
	[1.31, -0.49],
	[1.35, -0.49],
	[1.34, -0.56],
	[1.45, -0.48],
	[1.55, -0.51],
	[1.54, -0.41],
	[1.62, -0.26],
	[1.64, -0.35],
	[1.61, -0.34],
	[1.7, -0.23],
	[1.8, -0.13],
	[1.85, -0.05],
	[1.8, -0.09],
	[1.88, 0.02],
	[1.85, 0.17],
	[1.9, 0.11],
	[1.99, 0.16],
	[1.91, 0.24],
	[1.96, 0.24],
	[1.99, 0.4],
	[1.98, 0.47],
	[-0.9, -0.6],
	[2.1, 1.1],
	[0.5, 1.35],
	[1.4, -0.75],
	[-1.1, 0.7],
	[2.3, -0.2]
];

export const MOONS_TEXT = formatPointsText(
	{ points: MOONS, names: MOONS.map(() => null) },
	{ comment: 'Illustrative data: two half-moons of 50 points and 6 scattered points.' }
);

/** A dense group of 25 points and a sparse group of 20 (illustrative, slide 47). */
export const DENSITIES: readonly Vector[] = [
	[0.07, 0.04],
	[-0.11, 0.12],
	[-0.06, -0.24],
	[0.14, -0.02],
	[-0.17, 0.18],
	[-0.35, 0.14],
	[-0.14, 0.04],
	[-0.12, 0.19],
	[-0.1, 0.11],
	[-0.08, -0.07],
	[0.22, 0.12],
	[-0.1, 0.07],
	[-0.18, -0.12],
	[0.09, -0.34],
	[-0.24, 0.26],
	[0.4, 0.24],
	[-0.17, -0.05],
	[0.11, -0.05],
	[0.32, -0.17],
	[-0.18, -0.14],
	[0.18, -0.06],
	[-0.1, -0.05],
	[0.08, -0.12],
	[0.22, 0.34],
	[-0.1, 0.09],
	[2.83, 1],
	[3.05, 0.35],
	[2.56, 0.27],
	[2.64, 0.53],
	[3.05, 0.82],
	[1.09, 0.47],
	[3.85, -0.37],
	[1.01, 0.3],
	[1.32, 1.18],
	[2.47, 1.23],
	[3.38, 0.83],
	[1.76, 0.66],
	[1.75, 0.66],
	[2.2, -0.06],
	[2.04, 0.37],
	[2.1, 0.48],
	[2.08, 1.07],
	[2.58, 0.78],
	[2.73, 0.02],
	[3.55, 0.66]
];

export const DENSITIES_TEXT = formatPointsText(
	{ points: DENSITIES, names: DENSITIES.map(() => null) },
	{ comment: 'Illustrative data: a dense group of 25 points and a sparse group of 20.' }
);

const SLIDE = 'DBSCAN (slide 46)';
const PROS = 'Pros and cons (slide 47)';

export const DBSCAN_PRESETS: readonly Preset<DbscanScenario>[] = [
	{
		id: 'slide-46',
		group: SLIDE,
		label: 'Core, border and noise',
		description:
			'The eleven points of slide 46 (read from the figure) with Eps = 1 and MinPts = 4: A–H are core points (A, B, E and H have exactly 4 points within Eps, themselves included), Bd is a border point within Eps of H, and N1 and N2 are noise. The core points form one cluster.',
		cite: { deck: 'clustering', slide: 46 },
		value: { points: SLIDE_46_TEXT, eps: DBSCAN_EPS, minPts: DBSCAN_MIN_PTS, metric: 'euclidean' }
	},
	{
		id: 'slide-46-minpts-5',
		group: SLIDE,
		label: 'MinPts = 5',
		description:
			'The same points with MinPts = 5, as if a point did not count itself: A, B, E and H drop to border points; C, D, F and G stay core, and Bd becomes noise.',
		cite: { deck: 'clustering', slide: 46 },
		value: { points: SLIDE_46_TEXT, eps: DBSCAN_EPS, minPts: 5, metric: 'euclidean' }
	},
	{
		id: 'slide-46-eps-08',
		group: SLIDE,
		label: 'A smaller Eps',
		description:
			'Eps = 0.8: only C and F still have at least 4 points within Eps (5 each). The six other points of the group become border points, Bd becomes noise, and the cluster is two core points with their border points.',
		cite: { deck: 'clustering', slide: 46 },
		value: { points: SLIDE_46_TEXT, eps: 0.8, minPts: DBSCAN_MIN_PTS, metric: 'euclidean' }
	},
	{
		id: 'moons',
		group: PROS,
		label: 'Two moons (illustrative)',
		description:
			'Two half-moons and six scattered points. With Eps = 0.22 and MinPts = 4, DBSCAN finds one cluster per moon and marks 4 points as noise; k-means with k = 2 cuts both moons. With Eps = 0.2 the moons break into four clusters.',
		cite: { deck: 'clustering', slide: 47 },
		value: { points: MOONS_TEXT, eps: 0.22, minPts: 4, metric: 'euclidean' }
	},
	{
		id: 'densities',
		group: PROS,
		label: 'Different densities (illustrative)',
		description:
			'A dense group of 25 points and a sparse group of 20. With Eps = 0.3 the dense group is a cluster and all 20 sparse points are noise; Eps = 0.5 splits the sparse group into two clusters and 5 noise points; 0.7 finds both groups (one sparse point stays noise); 0.8 merges them into one cluster.',
		cite: { deck: 'clustering', slide: 47 },
		value: { points: DENSITIES_TEXT, eps: 0.3, minPts: 4, metric: 'euclidean' }
	}
];

export function presetById(id: string): Preset<DbscanScenario> | undefined {
	return DBSCAN_PRESETS.find((p) => p.id === id);
}

export function matchPreset(s: DbscanScenario): Preset<DbscanScenario> | undefined {
	return DBSCAN_PRESETS.find(
		(p) =>
			p.value.points === s.points &&
			p.value.eps === s.eps &&
			p.value.minPts === s.minPts &&
			p.value.metric === s.metric
	);
}

export function presetWithText(text: string): Preset<DbscanScenario> | undefined {
	return DBSCAN_PRESETS.find((p) => p.value.points === text);
}
