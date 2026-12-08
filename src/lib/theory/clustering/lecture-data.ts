/**
 * Data from the Clustering deck. Figure-derived values (read from the slide
 * figures, as noted on each) are rounded as given in the lecture map; the
 * tables of slide 41 and the chart of slide 50 are exact.
 */
import type { Vector } from './vector';

/**
 * Slide 18 ("Using K-means to find three clusters in sample data: first 6
 * iterations are shown"): the 150 points, read from the vector figure
 * (precision about ±0.005). 100 points form a group around (0, 2), 25 around
 * (−1, 0) and 25 around (1, 0).
 */
export const SLIDE_18_POINTS: readonly Vector[] = [
	[-1.363, 0.093],
	[-1.248, -0.107],
	[-1.214, -0.141],
	[-1.214, 0.008],
	[-1.147, -0.123],
	[-1.138, -0.081],
	[-1.116, 0.331],
	[-1.082, -0.072],
	[-1.065, -0.017],
	[-1.065, 0.212],
	[-1.056, -0.034],
	[-1.048, 0.174],
	[-1.01, 0],
	[-0.993, -0.459],
	[-0.968, 0.008],
	[-0.951, 0.212],
	[-0.916, 0.394],
	[-0.875, -0.034],
	[-0.836, -0.195],
	[-0.836, -0.178],
	[-0.836, 0.085],
	[-0.819, 0.051],
	[-0.794, -0.178],
	[-0.696, 0.611],
	[-0.573, 0.034],
	[-0.981, 1.935],
	[-0.701, 2.182],
	[-0.675, 1.689],
	[-0.667, 1.872],
	[-0.649, 1.452],
	[-0.624, 2.518],
	[-0.577, 2.109],
	[-0.552, 2.411],
	[-0.496, 1.516],
	[-0.496, 1.689],
	[-0.479, 2.509],
	[-0.462, 2.42],
	[-0.437, 1.935],
	[-0.412, 1.796],
	[-0.403, 2.118],
	[-0.395, 2.157],
	[-0.386, 1.872],
	[-0.386, 2.551],
	[-0.378, 1.987],
	[-0.356, 1.779],
	[-0.347, 1.689],
	[-0.347, 2.008],
	[-0.339, 1.681],
	[-0.339, 1.978],
	[-0.339, 2.313],
	[-0.33, 1.477],
	[-0.322, 1.698],
	[-0.313, 1.927],
	[-0.305, 2.109],
	[-0.305, 2.233],
	[-0.296, 2.658],
	[-0.28, 2.488],
	[-0.267, 3.019],
	[-0.258, 1.353],
	[-0.25, 1.244],
	[-0.25, 1.999],
	[-0.241, 0.997],
	[-0.241, 1.829],
	[-0.216, 1.838],
	[-0.207, 1.656],
	[-0.207, 2.042],
	[-0.182, 2.206],
	[-0.131, 1.468],
	[-0.131, 2.165],
	[-0.131, 2.173],
	[-0.101, 1.698],
	[-0.093, 2.453],
	[-0.076, 2.075],
	[-0.076, 2.741],
	[-0.067, 1.626],
	[-0.05, 2.233],
	[-0.042, 2.148],
	[-0.042, 2.75],
	[-0.033, 1.911],
	[-0.024, 1.638],
	[-0.024, 2.135],
	[-0.024, 2.526],
	[0.005, 1.863],
	[0.056, 1.706],
	[0.065, 1.919],
	[0.081, 1.541],
	[0.099, 2.279],
	[0.107, 2.127],
	[0.116, 1.647],
	[0.124, 1.714],
	[0.133, 2.254],
	[0.133, 2.428],
	[0.162, 1.222],
	[0.179, 1.665],
	[0.188, 3.005],
	[0.196, 2.008],
	[0.196, 2.381],
	[0.205, 1.787],
	[0.213, 2.488],
	[0.251, 1.927],
	[0.259, 1.443],
	[0.259, 2.215],
	[0.268, 2.436],
	[0.277, 2.075],
	[0.311, 1.468],
	[0.328, 0.637],
	[0.336, 1.881],
	[0.345, 2.635],
	[0.388, 1.647],
	[0.396, 2.691],
	[0.451, 1.656],
	[0.506, 1.698],
	[0.548, 2.551],
	[0.582, 1.732],
	[0.582, 1.944],
	[0.582, 2.526],
	[0.6, 1.401],
	[0.616, 1.911],
	[0.663, 1.566],
	[0.663, 1.902],
	[0.812, 1.189],
	[0.812, 1.617],
	[0.863, 1.812],
	[0.897, 1.723],
	[0.905, 1.854],
	[0.714, 0.225],
	[0.745, 0.047],
	[0.77, 0.039],
	[0.828, -0.038],
	[0.862, 0.106],
	[0.88, -0.25],
	[0.889, -0.25],
	[0.889, 0.021],
	[0.943, 0.021],
	[0.952, 0.179],
	[0.961, 0.081],
	[0.968, -0.128],
	[0.968, -0.004],
	[1, 0.17],
	[1.007, 0.021],
	[1.041, -0.331],
	[1.041, 0.208],
	[1.109, -0.047],
	[1.109, 0.145],
	[1.169, 0.089],
	[1.182, 0.097],
	[1.182, 0.136],
	[1.224, 0.179],
	[1.253, 0.081],
	[1.271, -0.34]
];

/**
 * The centroid crosses of the six panels of slide 18, in the order red,
 * green, blue. Panel 1's crosses are the initial centroids.
 */
export const SLIDE_18_CROSSES: readonly (readonly Vector[])[] = [
	[
		[-0.08, 2.747],
		[-0.412, 1.795],
		[0.277, 2.076]
	],
	[
		[-0.165, 2.593],
		[-0.59, 1.066],
		[0.557, 1.244]
	],
	[
		[-0.123, 2.271],
		[-0.751, 0.684],
		[0.684, 0.869]
	],
	[
		[-0.105, 2.076],
		[-0.913, 0.199],
		[0.855, 0.522]
	],
	[
		[-0.03, 2.009],
		[-0.972, 0.064],
		[0.948, 0.131]
	],
	[
		[-0.03, 1.991],
		[-0.997, 0.03],
		[0.973, 0.081]
	]
];

/** The initial centroids of slide 18 (panel 1's crosses: red, green, blue). */
export const SLIDE_18_INITIAL: readonly Vector[] = SLIDE_18_CROSSES[0];

/**
 * The cluster each point is drawn in on the six panels of slide 18: one
 * letter per point, r (red, cluster 1), g (green, 2), b (blue, 3).
 */
export const SLIDE_18_PANELS: readonly string[] = [
	'ggggggggggggggggggggggggggggggrgrggrrgggggrggggggrgggggrrrggggggggbgbbgrbrgbbrbgbrbbbgbbbbbbgbrbbbrbbbbbbgbrbrbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
	'ggggggggggggggggggggggggggrgggrrrggrrrgrrrrrggrgrrggrrrrrrggrgrrgrrgrrgrrrbrrrrbrrrbrbrrbbrrbbrrrbrbbrrrbbbrbrbbrbbrbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
	'gggggggggggggggggggggggggrrrrgrrrrrrrrrrrrrrrrrrrrrrrrrrrrggrgrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrbrrrrrrrbrrrbbrrrrbrrbrrbrbrbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
	'gggggggggggggggggggggggggrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrgrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrbrrrrrrrrrrbrrrbrrrrbbbbbbbbbbbbbbbbbbbbbbbbb',
	'gggggggggggggggggggggggggrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrbrrrrrrrrrrrrrrbrrrrbbbbbbbbbbbbbbbbbbbbbbbbb',
	'gggggggggggggggggggggggggrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrbrrrrrrrrrrrrrrbrrrrbbbbbbbbbbbbbbbbbbbbbbbbb'
];

/** The cluster sizes (red / green / blue) drawn on the six panels of slide 18. */
export const SLIDE_18_SIZES: readonly (readonly number[])[] = [
	[17, 64, 69],
	[54, 43, 53],
	[83, 29, 38],
	[96, 26, 28],
	[98, 25, 27],
	[98, 25, 27]
];

/**
 * Slides 7–8 ("How many clusters?"): the 20 points read from the figure
 * (image pixels / 10, y up), named L1–L10 (left group) and R1–R10 (right).
 */
export const TWENTY_NAMES: readonly string[] = [
	'L1',
	'L2',
	'L3',
	'L4',
	'L5',
	'L6',
	'L7',
	'L8',
	'L9',
	'L10',
	'R1',
	'R2',
	'R3',
	'R4',
	'R5',
	'R6',
	'R7',
	'R8',
	'R9',
	'R10'
];

export const TWENTY_POINTS: readonly Vector[] = [
	[1.91, 5.99],
	[3.46, 6.12],
	[2.9, 5],
	[4.44, 4.86],
	[6.69, 4.71],
	[6.7, 2.9],
	[8.92, 3.74],
	[0.39, 1.8],
	[2.06, 2.35],
	[1.21, 0.51],
	[18.16, 6.12],
	[17.32, 4.86],
	[19, 4.3],
	[19.84, 1.65],
	[21.39, 1.8],
	[18.86, 0.68],
	[20.4, 0.51],
	[23.62, 3.74],
	[23.61, 1.91],
	[25.85, 2.91]
];

/**
 * The groupings of slide 8 ("Two Clusters", "Four Clusters", "Six
 * Clusters"): one letter per point, groups in order of first appearance.
 */
export const TWENTY_GROUPINGS: Readonly<Record<2 | 4 | 6, string>> = {
	2: 'AAAAAAAAAADDDDDDDDDD',
	4: 'AAAAAAACCCDDDEEEEEEE',
	6: 'AAAABBBCCCDDDEEEEFFF'
};

/** Slide 41: the six points p1–p6 and their coordinates as printed. */
export const SIX_NAMES: readonly string[] = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];

export const SIX_POINTS: readonly Vector[] = [
	[0.4, 0.53],
	[0.22, 0.38],
	[0.35, 0.32],
	[0.26, 0.19],
	[0.08, 0.41],
	[0.45, 0.3]
];

/**
 * Slide 41: the Euclidean distance matrix of the six points as printed. It
 * was computed from unrounded coordinates, so it differs slightly from
 * distances recomputed from SIX_POINTS (d(p3, p6) is 0.11 here, 0.1020 from
 * the printed coordinates).
 */
export const SIX_DISTANCES: readonly (readonly number[])[] = [
	[0, 0.24, 0.22, 0.37, 0.34, 0.23],
	[0.24, 0, 0.15, 0.2, 0.14, 0.25],
	[0.22, 0.15, 0, 0.15, 0.28, 0.11],
	[0.37, 0.2, 0.15, 0, 0.29, 0.22],
	[0.34, 0.14, 0.28, 0.29, 0, 0.39],
	[0.23, 0.25, 0.11, 0.22, 0.39, 0]
];

/**
 * Slide 46 (DBSCAN, "MinPts = 4"): the eleven points read from the figure,
 * in units of Eps (Eps = 1), origin at the core point C with the Eps arrow.
 * The figure labels A–H core, Bd border, N1 and N2 noise.
 */
export const DBSCAN_NAMES: readonly string[] = [
	'A',
	'B',
	'C',
	'D',
	'E',
	'F',
	'G',
	'H',
	'Bd',
	'N1',
	'N2'
];

export const DBSCAN_POINTS: readonly Vector[] = [
	[-0.56, -0.34],
	[-0.44, 0.49],
	[0, 0],
	[0.22, -0.62],
	[0.39, 0.71],
	[0.61, 0.16],
	[0.83, -0.45],
	[1.28, 0.22],
	[2.16, 0.49],
	[-1.67, 1.88],
	[2.88, -1.23]
];

export const DBSCAN_EPS = 1;
export const DBSCAN_MIN_PTS = 4;

/**
 * Slide 51 (silhouette coefficient): point i at the origin, its own cluster
 * (7 points), the nearest other cluster (7) and a farther cluster (8, "not
 * used"), read from the figure (about ±0.02). With these, a(i) ≈ 1.049,
 * b(i) ≈ 2.554 and s(i) ≈ 0.589; the slide prints
 * s(i) = (2.55 − 1.05) / 2.55 = 0.59.
 */
export const SILHOUETTE_I: Vector = [0, 0];

export const SILHOUETTE_OWN: readonly Vector[] = [
	[-1.43, -0.11],
	[-1.23, -0.55],
	[-1.21, 0.41],
	[-1.01, 0.02],
	[-0.86, -0.42],
	[-0.48, 0.84],
	[-0.02, 0.35]
];

export const SILHOUETTE_NEAREST: readonly Vector[] = [
	[1.72, 0.7],
	[2.37, 0.52],
	[2.4, 0.36],
	[2.57, 0.12],
	[2.44, -0.57],
	[2.61, -0.7],
	[3.34, 0.56]
];

export const SILHOUETTE_FARTHER: readonly Vector[] = [
	[-0.42, 2.97],
	[-0.14, 3.7],
	[-0.14, 3.2],
	[0.04, 2.57],
	[0.09, 3.47],
	[0.41, 3.06],
	[0.79, 3.08],
	[1.55, 3.25]
];

/** The values printed on slide 51. */
export const SLIDE_51 = { a: 1.05, b: 2.55, s: 0.59 } as const;
