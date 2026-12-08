/**
 * Presets for the hierarchical clustering tool: the six points of Clustering
 * slide 41 (coordinates and the printed distance matrix) with each cluster
 * proximity of slides 35–40, and the 20 points of slides 7–8 cut into the
 * slide's clusterings.
 */
import type { Preset } from '$lib/components/ui/types';
import {
	SIX_DISTANCES,
	SIX_NAMES,
	SIX_POINTS,
	TWENTY_NAMES,
	TWENTY_POINTS,
	formatPointsText
} from '$lib/theory/clustering';
import type { HierScenario } from './state';

/** Slide 41: the coordinates and the distance matrix as printed. */
export const SIX_TEXT = formatPointsText(
	{ points: SIX_POINTS, names: SIX_NAMES, matrix: SIX_DISTANCES },
	{
		comment:
			'Clustering, slide 41: six points (x, y) and their Euclidean distance matrix as printed.\nMIN, MAX and group average use the matrix; centroid and Ward use the coordinates.'
	}
);

/** Slides 7–8: the 20 points (distances computed from the coordinates). */
export const TWENTY_TEXT = formatPointsText(
	{ points: TWENTY_POINTS, names: [...TWENTY_NAMES] },
	{ comment: 'Clustering, slides 7–8: 20 points read from the figure.' }
);

const SIX = 'Six points (slide 41)';
const TWENTY = 'How many clusters? (slides 7–8)';

export const HIER_PRESETS: readonly Preset<HierScenario>[] = [
	{
		id: 'slide-41-min',
		group: SIX,
		label: 'MIN (single link)',
		description:
			'The six points and distance matrix of slide 41. MIN merges {3,6} at 0.11 and {2,5} at 0.14; then MIN({3,6},{2,5}) = 0.15 ties with MIN({3,6},{4}) = 0.15 and, as on slide 42, {3,6} and {2,5} merge first; {4} joins at 0.15 and {1} at 0.22. The dendrogram’s leaves read 3 6 2 5 4 1.',
		cite: { deck: 'clustering', slide: [41, 42] },
		value: { points: SIX_TEXT, linkage: 'min', k: 4 }
	},
	{
		id: 'slide-41-max',
		group: SIX,
		label: 'MAX (complete link)',
		description:
			'The same matrix with MAX: {3,6} at 0.11, {2,5} at 0.14, {3,6} and {4} at 0.22, {2,5} and {1} at 0.34, and the last merge at 0.39.',
		cite: { deck: 'clustering', slide: 36 },
		value: { points: SIX_TEXT, linkage: 'max', k: 2 }
	},
	{
		id: 'slide-41-average',
		group: SIX,
		label: 'Group average',
		description:
			'The same matrix with the average of all pairwise distances: {3,6} at 0.11, {2,5} at 0.14, {3,6} and {4} at (0.15 + 0.22) / 2 = 0.185, {2,5} and {3,4,6} at 1.56 / 6 = 0.26, and {1} at 0.28.',
		cite: { deck: 'clustering', slide: 37 },
		value: { points: SIX_TEXT, linkage: 'average', k: 2 }
	},
	{
		id: 'slide-41-centroid',
		group: SIX,
		label: 'Distance between centroids',
		description:
			'Centroid distances need the coordinates: they come from the printed coordinates, so the first merge is {3,6} at 0.102 (the printed matrix, computed from unrounded coordinates, says 0.11). Merges at 0.102, 0.143, 0.184, 0.239 and 0.246.',
		cite: { deck: 'clustering', slide: 38 },
		value: { points: SIX_TEXT, linkage: 'centroid', k: 2 }
	},
	{
		id: 'slide-41-ward',
		group: SIX,
		label: 'Ward’s linkage',
		description:
			'Merge the two clusters whose union increases the total SSE the least (from the coordinates): {3,6} (+0.0052), {2,5} (+0.0103), {3,6} and {4} (+0.0227), {1} and {3,4,6} (+0.0523), then all (+0.0664). The increases add up to the SSE of one cluster of all six points, 0.1569.',
		cite: { deck: 'clustering', slide: 40 },
		value: { points: SIX_TEXT, linkage: 'ward', k: 2 }
	},
	{
		id: 'twenty-min',
		group: TWENTY,
		label: 'MIN, cut into four clusters',
		description:
			'The 20 points of slides 7–8 with MIN. Cutting the dendrogram into two clusters gives the slide’s two clusters, into four the slide’s four.',
		cite: { deck: 'clustering', slide: [7, 8] },
		value: { points: TWENTY_TEXT, linkage: 'min', k: 4 }
	},
	{
		id: 'twenty-ward',
		group: TWENTY,
		label: 'Ward, cut into six clusters',
		description:
			'The same points with Ward’s linkage: cut into six clusters, the dendrogram gives the slide’s six clusters (MAX, group average and centroid distance do too).',
		cite: { deck: 'clustering', slide: 33 },
		value: { points: TWENTY_TEXT, linkage: 'ward', k: 6 }
	}
];

export function presetById(id: string): Preset<HierScenario> | undefined {
	return HIER_PRESETS.find((p) => p.id === id);
}

/** The preset with this text and linkage (the cut does not count). */
export function matchPreset(s: HierScenario): Preset<HierScenario> | undefined {
	return HIER_PRESETS.find((p) => p.value.points === s.points && p.value.linkage === s.linkage);
}

export function presetWithText(text: string): Preset<HierScenario> | undefined {
	return HIER_PRESETS.find((p) => p.value.points === text);
}
