/**
 * Presets for the k-means tool: the data sets of the Clustering deck (slide
 * 18's 150 points, slides 7–8's 20 points, slide 51's silhouette figure) and
 * of the Machine Learning deck (slides 35, 37), with the settings that
 * reproduce a slide, plus illustrative data (labelled so) for slides 24, 29
 * and 50, whose figures carry no data.
 */
import type { Preset } from '$lib/components/ui/types';
import {
	SILHOUETTE_FARTHER,
	SILHOUETTE_I,
	SILHOUETTE_NEAREST,
	SILHOUETTE_OWN,
	SLIDE_18_INITIAL,
	SLIDE_18_POINTS,
	TWENTY_GROUPINGS,
	TWENTY_NAMES,
	TWENTY_POINTS,
	formatPointsText,
	type Vector
} from '$lib/theory/clustering';
import type { KMeansScenario } from './state';

const unnamed = (n: number) => Array.from({ length: n }, () => null);

/** Slide 18: the 150 points and the slide's initial centroids (panel 1's crosses). */
export const SLIDE_18_TEXT = formatPointsText(
	{ points: SLIDE_18_POINTS, names: unnamed(150), centroids: SLIDE_18_INITIAL },
	{
		comment:
			'Clustering, slide 18: 150 points read from the figure.\ncentroid: lines are the initial centroids of the first panel (red, green, blue).'
	}
);

/** Slide 21's poor start on the slide 18 data: two centroids in the top group, one between the bottom groups. */
export const POOR_START: readonly Vector[] = [
	[0, 2.6],
	[0, 1.4],
	[0, 0]
];

export const POOR_TEXT = formatPointsText(
	{ points: SLIDE_18_POINTS, names: unnamed(150), centroids: POOR_START },
	{
		comment:
			'Clustering, slide 18 data with a poor start (slide 21): two initial centroids in the\ntop group and one between the two bottom groups.'
	}
);

/** Slides 7–8 with initial centroids at the first point of each of the slide's k groups. */
export function twentyText(k: 2 | 4 | 6): string {
	const groups = TWENTY_GROUPINGS[k];
	const letters = [...new Set(groups)];
	return formatPointsText(
		{
			points: TWENTY_POINTS,
			names: [...TWENTY_NAMES],
			centroids: letters.map((l) => TWENTY_POINTS[groups.indexOf(l)])
		},
		{
			comment: `Clustering, slides 7–8: 20 points read from the figure.\nInitial centroids: the first point of each of the slide’s ${k} clusters.`
		}
	);
}

/** A third initial centroid far from every point (slide 28). */
export const EMPTY_TEXT = formatPointsText(
	{
		points: TWENTY_POINTS,
		names: [...TWENTY_NAMES],
		centroids: [TWENTY_POINTS[0], TWENTY_POINTS[10], [12, 15]]
	},
	{
		comment:
			'Clustering, slides 7–8 points. Initial centroids: L1, R1, and (12, 15), which no\npoint is closest to.'
	}
);

/** The 20 points plus an added outlier at (40, 20) (illustrative, slide 29). */
export const OUTLIER_TEXT = formatPointsText(
	{
		points: [...TWENTY_POINTS, [40, 20]],
		names: [...TWENTY_NAMES, 'Out'],
		centroids: [TWENTY_POINTS[0], TWENTY_POINTS[10]]
	},
	{
		comment:
			'Clustering, slides 7–8 points plus one added point, Out (illustrative).\nInitial centroids: L1 and R1.'
	}
);

/** Made-up ages (years) and incomes (dollars) in two age groups (illustrative, slide 24). */
export const AGE_INCOME: readonly Vector[] = [
	[31, 68000],
	[29, 43000],
	[22, 44000],
	[30, 105000],
	[31, 115000],
	[22, 121000],
	[24, 111000],
	[20, 75000],
	[31, 143000],
	[21, 24000],
	[22, 140000],
	[31, 126000],
	[30, 58000],
	[21, 106000],
	[24, 125000],
	[22, 105000],
	[24, 29000],
	[30, 66000],
	[56, 136000],
	[61, 62000],
	[67, 29000],
	[57, 51000],
	[65, 120000],
	[63, 127000],
	[60, 90000],
	[60, 136000],
	[57, 92000],
	[68, 39000],
	[58, 61000],
	[59, 104000],
	[68, 36000],
	[64, 52000],
	[64, 116000],
	[64, 120000],
	[57, 99000],
	[60, 59000]
];

export const AGE_INCOME_TEXT = formatPointsText(
	{
		points: AGE_INCOME,
		names: unnamed(AGE_INCOME.length),
		xLabel: 'Age (years)',
		yLabel: 'Income ($)'
	},
	{ comment: 'Illustrative data for slide 24: 36 people in two age groups.' }
);

/** The silhouette figure of slide 51, with initial centroids near the three groups. */
export const SILHOUETTE_TEXT = formatPointsText(
	{
		points: [SILHOUETTE_I, ...SILHOUETTE_OWN, ...SILHOUETTE_NEAREST, ...SILHOUETTE_FARTHER],
		names: ['i', ...unnamed(22)],
		centroids: [
			[-0.9, 0],
			[2.5, 0.1],
			[0.3, 3.2]
		]
	},
	{
		comment:
			'Clustering, slide 51: point i, its own cluster (7 points), the nearest other cluster (7)\nand a farther cluster (8), read from the figure.'
	}
);

/** Machine Learning deck, slides 35 and 37: 14 points in pt from the figure's origin, y up. */
export const ML_INTRO_POINTS: readonly Vector[] = [
	[66, 131],
	[55, 107],
	[82, 108],
	[121, 107],
	[94, 95],
	[60, 83],
	[79, 77],
	[163, 191],
	[138, 167],
	[163, 167],
	[157, 143],
	[217, 53],
	[199, 35],
	[229, 35]
];

export const ML_INTRO_TEXT = formatPointsText(
	{ points: ML_INTRO_POINTS, names: unnamed(14) },
	{ comment: 'Machine Learning, slides 35 and 37: 14 points read from the figure (pt).' }
);

/** 60 points drawn around (2, 2), (8, 3), (3, 8) and (9, 9) (illustrative, slide 50). */
export const FOUR_GROUPS: readonly Vector[] = [
	[0.98, 2.55],
	[1.34, 2.36],
	[1.54, 0.95],
	[3.04, 1.95],
	[1.06, 3.33],
	[-0.47, 2.2],
	[2.01, 1.39],
	[2.99, 1],
	[3.26, 0.65],
	[1.23, 1.77],
	[1.32, 2.49],
	[3.55, 2.33],
	[0.68, 2.04],
	[4.25, 2.85],
	[0.71, 1.38],
	[7.01, 2.7],
	[8.01, 3.25],
	[9.59, 2.35],
	[6.11, 2.81],
	[7.45, 3.32],
	[8.57, 3.88],
	[5.98, 3.4],
	[8.09, 3.99],
	[9.79, 2.19],
	[7.57, 3.03],
	[7.84, 3.8],
	[7.5, 2.77],
	[9.02, 2.94],
	[8.87, 4.97],
	[6.73, 1.07],
	[2.9, 8.23],
	[1.86, 8.19],
	[2.82, 10.17],
	[3.7, 9.35],
	[2.33, 7.28],
	[3.33, 8.73],
	[3.45, 6.9],
	[2.03, 6.92],
	[2.17, 7.12],
	[3.97, 9.36],
	[3.42, 7.67],
	[2.54, 8.84],
	[2.36, 8.42],
	[2.61, 9.71],
	[3.24, 7.47],
	[7.97, 9.76],
	[7.98, 9.13],
	[10.11, 10.16],
	[9.48, 10.03],
	[10.4, 10.26],
	[9.28, 11.31],
	[10.88, 9.15],
	[9.9, 8.89],
	[8.32, 9.58],
	[8.48, 8.63],
	[9.95, 7.12],
	[9.59, 7.76],
	[9.74, 8.43],
	[9.42, 10.47],
	[8.61, 8.26]
];

export const FOUR_GROUPS_TEXT = formatPointsText(
	{ points: FOUR_GROUPS, names: unnamed(FOUR_GROUPS.length) },
	{ comment: 'Illustrative data: 60 points around four centers.' }
);

function scenario(patch: Partial<KMeansScenario> & { points: string }): KMeansScenario {
	return {
		k: 3,
		init: 'manual',
		seed: 1,
		metric: 'euclidean',
		stop: 'unchanged',
		empty: 'keep',
		scaling: 'none',
		point: null,
		chart: 'data',
		...patch
	};
}

const KMEANS = 'K-means';
const START = 'Initial centroids';
const HOW_MANY = 'How many clusters?';
const ISSUES = 'Empty clusters and outliers';
const SCALING = 'Feature scaling';
const CHOOSE = 'Evaluating clusters and choosing k';

export const KMEANS_PRESETS: readonly Preset<KMeansScenario>[] = [
	{
		id: 'slide-18',
		group: KMEANS,
		label: 'Three clusters, first six iterations',
		description:
			'The 150 points of slide 18 (read from the figure) with the slide’s initial centroids. K-means stops after 6 iterations with clusters of 98, 25 and 27 points (SSE 36.59); each iteration’s cluster sizes are within two points of the slide’s panels.',
		cite: { deck: 'clustering', slide: [17, 18] },
		value: scenario({ points: SLIDE_18_TEXT })
	},
	{
		id: 'ml-intro',
		group: KMEANS,
		label: 'Three groups of points',
		description:
			'The 14 points of the clustering figure (positions in pt, read from the figure). K-means++ with k = 3 finds the slide’s groups of 7, 4 and 3 points.',
		cite: { deck: 'ml-intro', slide: [35, 37] },
		value: scenario({ points: ML_INTRO_TEXT, init: 'kmeans++' })
	},
	{
		id: 'random',
		group: START,
		label: 'Random initial centroids',
		description:
			'Three data points chosen at random (seed 1) as the initial centroids: k-means ends with the top group split in two and the bottom groups merged (SSE 73.84). Seed 2 reaches SSE 36.59; the runs table compares ten seeds.',
		cite: { deck: 'clustering', slide: 20 },
		value: scenario({ points: SLIDE_18_TEXT, init: 'random' })
	},
	{
		id: 'poor-start',
		group: START,
		label: 'Poor initial centroids',
		description:
			'Initial centroids (0, 2.6), (0, 1.4) and (0, 0): two in the top group, one between the bottom groups. K-means splits the top group and merges the bottom groups: SSE 73.84, against 36.59 from the slide 18 start.',
		cite: { deck: 'clustering', slide: 21 },
		value: scenario({ points: POOR_TEXT })
	},
	{
		id: 'kmeans-pp',
		group: START,
		label: 'k-means++ seeding',
		description:
			'The first centroid is chosen uniformly at random, each next one with probability ∝ D(x)²; the dot sizes show D(x)² at each pick. Seed 1 picks one point in each group and k-means stops after 3 iterations (SSE 36.59).',
		cite: { deck: 'clustering', slide: 27 },
		value: scenario({ points: SLIDE_18_TEXT, init: 'kmeans++' })
	},
	{
		id: 'twenty-2',
		group: HOW_MANY,
		label: 'Two clusters',
		description:
			'The 20 points of slides 7–8 with initial centroids at L1 and R1: k-means ends with the slide’s two clusters (SSE 200.62).',
		cite: { deck: 'clustering', slide: [7, 8] },
		value: scenario({ points: twentyText(2), k: 2 })
	},
	{
		id: 'twenty-4',
		group: HOW_MANY,
		label: 'Four clusters',
		description:
			'Initial centroids at L1, L8, R1 and R4: k-means ends with the slide’s four clusters (SSE 97.38).',
		cite: { deck: 'clustering', slide: 8 },
		value: scenario({ points: twentyText(4), k: 4 })
	},
	{
		id: 'twenty-6',
		group: HOW_MANY,
		label: 'Six clusters',
		description:
			'Initial centroids at L1, L5, L8, R1, R4 and R8: k-means ends with the slide’s six clusters (SSE 25.58).',
		cite: { deck: 'clustering', slide: 8 },
		value: scenario({ points: twentyText(6), k: 6 })
	},
	{
		id: 'empty',
		group: ISSUES,
		label: 'An empty cluster',
		description:
			'The 20 points with a third initial centroid at (12, 15): no point is closest to it, so C3 stays empty (basic k-means) and the run ends with two clusters (SSE 200.62).',
		cite: { deck: 'clustering', slide: 28 },
		value: scenario({ points: EMPTY_TEXT })
	},
	{
		id: 'empty-farthest',
		group: ISSUES,
		label: 'Empty cluster: farthest point',
		description:
			'The same start with the farthest-point rule: C3 gets L7, the point farthest from its closest centroid, and the run ends with three clusters (SSE 146.04).',
		cite: { deck: 'clustering', slide: 28 },
		value: scenario({ points: EMPTY_TEXT, empty: 'farthest' })
	},
	{
		id: 'outlier',
		group: ISSUES,
		label: 'An outlier (illustrative)',
		description:
			'The 20 points plus an added point, Out, at (40, 20). With k = 2 it joins the right cluster and pulls that centroid from (20.81, 2.85) to (22.55, 4.41); SSE 803.02 instead of 200.62.',
		cite: { deck: 'clustering', slide: 29 },
		value: scenario({ points: OUTLIER_TEXT, k: 2 })
	},
	{
		id: 'scaling-raw',
		group: SCALING,
		label: 'Raw units (illustrative)',
		description:
			'Made-up ages (years) and incomes (dollars) of 36 people in two age groups. On raw units the income differences swamp the age differences: k-means++ with k = 2 splits by income.',
		cite: { deck: 'clustering', slide: 24 },
		value: scenario({ points: AGE_INCOME_TEXT, k: 2, init: 'kmeans++', seed: 4 })
	},
	{
		id: 'scaling-z',
		group: SCALING,
		label: 'After z-scores (illustrative)',
		description:
			'The same data with each attribute standardized, (x − mean) / standard deviation: the same run now splits by age.',
		cite: { deck: 'clustering', slide: 24 },
		value: scenario({
			points: AGE_INCOME_TEXT,
			k: 2,
			init: 'kmeans++',
			seed: 4,
			scaling: 'z-score'
		})
	},
	{
		id: 'silhouette',
		group: CHOOSE,
		label: 'Silhouette of point i',
		description:
			'The points of the slide 51 figure (read from the figure) in three clusters. For point i: a(i) = 1.05, b(i) = 2.55 and s(i) = (2.55 − 1.05) / 2.55 = 0.59.',
		cite: { deck: 'clustering', slide: 51 },
		value: scenario({ points: SILHOUETTE_TEXT, point: 0 })
	},
	{
		id: 'four-groups',
		group: CHOOSE,
		label: 'Four groups (illustrative)',
		description:
			'60 points drawn around four centers. The SSE curve under “Choosing k” has its elbow at k = 4, where the average silhouette is highest too.',
		cite: { deck: 'clustering', slide: [49, 51] },
		value: scenario({ points: FOUR_GROUPS_TEXT, k: 4, init: 'kmeans++' })
	}
];

export function presetById(id: string): Preset<KMeansScenario> | undefined {
	return KMEANS_PRESETS.find((p) => p.id === id);
}

const KEYS = ['points', 'init', 'metric', 'stop', 'empty', 'scaling'] as const;

/**
 * The preset whose data and settings equal `s` (k and the seed only count
 * when they are used: k without manual initialization, the seed with random
 * or k-means++ initialization).
 */
export function matchPreset(s: KMeansScenario): Preset<KMeansScenario> | undefined {
	return KMEANS_PRESETS.find(
		(p) =>
			KEYS.every((key) => p.value[key] === s[key]) &&
			(s.init === 'manual' || p.value.k === s.k) &&
			(s.init === 'manual' || p.value.seed === s.seed)
	);
}

/** The first preset with this points text (the hash stores its id instead of the text). */
export function presetWithText(text: string): Preset<KMeansScenario> | undefined {
	return KMEANS_PRESETS.find((p) => p.value.points === text);
}
