/**
 * The next merge of agglomerative clustering under three cluster proximities
 * (Clustering, slides 34–37, 41–42): a distance matrix of four to six points
 * p1 … pn and the clusters after the first one or two merges, written as
 * slide 42 writes them ("Let's say we now have: Cluster {3,6}, Cluster {2,5},
 * Cluster {4}, Cluster {1}. What's the next merge?"). For each of MIN (single
 * link, slide 35), MAX (complete link, slide 36) and group average (slide 37)
 * the answers are the pair of clusters merged next and the merge distance
 * (the smallest proximity between two current clusters).
 *
 * Everything is computed with the clustering engine (`agglomerate`,
 * `crossDistances`). Conventions (stated on the page):
 * - The distances are Euclidean distances of random points in [0, 0.6]²,
 *   printed with two decimals like slide 41's matrix; the problem uses the
 *   printed values.
 * - The merges already made join two single points each, are the same under
 *   all three proximities, and each was the smallest entry by at least
 *   MARGIN (no ties).
 * - The asked merge has no ties either: under each proximity the smallest
 *   entry is smaller than the next one by at least MARGIN, so a merge distance
 *   within DISTANCE_TOLERANCE names one pair. MIN and MAX merge different
 *   pairs (group average may agree with either).
 */
import {
	agglomerate,
	clusterLabel,
	crossDistances,
	euclideanMatrix,
	formatPointsText,
	seededRandom,
	shortNames,
	type HierResult,
	type PointsText,
	type Vector
} from '$lib/theory/clustering';
import { proximityText } from '$lib/tools/hierarchical-clustering/describe';
import { runHier, type HierRun } from '$lib/tools/hierarchical-clustering/view';
import {
	gradeChoice,
	gradeNumber,
	line,
	numberLine,
	type FeedbackLine,
	type NumberGrade,
	type PartStatus
} from './answers';

export type DrillLinkage = 'min' | 'max' | 'average';

export const DRILL_LINKAGES: readonly DrillLinkage[] = ['min', 'max', 'average'];

/** The proximities as named on slides 35–37. */
export const DRILL_LINKAGE_NAMES: Record<DrillLinkage, string> = {
	min: 'MIN (single link)',
	max: 'MAX (complete link)',
	average: 'Group average'
};

/** Short names in feedback lines. */
export const DRILL_LINKAGE_SHORT: Record<DrillLinkage, string> = {
	min: 'MIN',
	max: 'MAX',
	average: 'Group average'
};

/** Slide of each proximity's definition. */
export const DRILL_LINKAGE_SLIDES: Record<DrillLinkage, number> = { min: 35, max: 36, average: 37 };

/** Merge distances within this count. */
export const DISTANCE_TOLERANCE = 0.005;
/** The smallest entry is below the next one by at least this (no ties, no near-ties). */
export const MARGIN = 0.01;
/** Smallest printed distance between two points. */
export const MIN_DISTANCE = 0.03;
/** Coordinates are hundredths from 0 to this. */
export const EXTENT = 0.6;
const ATTEMPTS = 3000;
/** Point counts a problem draws from, and the merges already made for each. */
const SIZES: readonly { n: number; made: number }[] = [
	{ n: 4, made: 1 },
	{ n: 5, made: 1 },
	{ n: 5, made: 2 },
	{ n: 6, made: 2 },
	{ n: 6, made: 2 }
];

/** One proximity's answer. */
export interface LinkagePart {
	linkage: DrillLinkage;
	/** Proximity of each candidate pair (in the order of `pairs`). */
	values: number[];
	/** Index into `pairs` of the next merge. */
	next: number;
	/** The merge distance. */
	height: number;
	/** Index into `pairs` of the next smallest proximity. */
	second: number;
}

export interface LinkageDrill {
	seed: number;
	/** p1 … pn. */
	names: string[];
	/** The numbers in cluster labels: {3,6}. */
	short: string[];
	/** Coordinates the distances were computed from (not shown; the tool link plots them). */
	points: Vector[];
	/** The distance matrix as printed (two decimals). */
	matrix: number[][];
	/** The merges already made: two points each, at their distance. */
	made: { a: number; b: number; height: number }[];
	/** The current clusters (point indices, ascending), ordered by smallest point. */
	clusters: number[][];
	/** Candidate pairs of current clusters (indices into `clusters`), row by row. */
	pairs: [number, number][];
	/** For each pair: the distances of every pair of points, one from each cluster. */
	parts: number[][];
	answers: Record<DrillLinkage, LinkagePart>;
	/** The step of an agglomerative run that shows the asked merge (init, then merge and update steps). */
	step: number;
}

type Random = () => number;
const pick = <T>(rand: Random, list: readonly T[]): T => list[Math.floor(rand() * list.length)];
const round2 = (x: number) => Math.round(x * 100) / 100;

/** Distinct random points with hundredth coordinates in [0, EXTENT]. */
function randomPoints(rand: Random, n: number): Vector[] {
	const steps = Math.round(EXTENT * 100);
	const seen = new Set<string>();
	const out: Vector[] = [];
	while (out.length < n) {
		const p = [Math.floor(rand() * (steps + 1)) / 100, Math.floor(rand() * (steps + 1)) / 100];
		const key = p.join(',');
		if (seen.has(key)) continue;
		seen.add(key);
		out.push(p);
	}
	return out;
}

/** The smallest entry above the diagonal is below the next one by at least MARGIN. */
function clearMinimum(matrix: readonly (readonly number[])[]): boolean {
	const values: number[] = [];
	for (let i = 0; i < matrix.length; i++)
		for (let j = i + 1; j < matrix.length; j++) values.push(matrix[i][j]);
	values.sort((a, b) => a - b);
	return values.length < 2 || values[1] - values[0] >= MARGIN - 1e-9;
}

/** The step index of merge t (0-based): init is step 0, then merge and update steps alternate. */
const mergeStep = (t: number) => 2 * t + 1;

/** The drill for this matrix with `made` merges already made, or null when it is not a clear problem. */
export function drillFor(
	seed: number,
	points: Vector[],
	matrix: number[][],
	made: number
): LinkageDrill | null {
	const n = matrix.length;
	if (made < 1 || n - made < 3) return null;
	for (let i = 0; i < n; i++)
		for (let j = i + 1; j < n; j++) if (matrix[i][j] < MIN_DISTANCE - 1e-9) return null;
	const results = {} as Record<DrillLinkage, HierResult>;
	for (const l of DRILL_LINKAGES) results[l] = agglomerate({ distances: matrix, points }, l);
	const first = results.min;
	const membersOf = (r: HierResult, id: number) => r.clusters[id].members.join(',');
	// The merges already made: two single points each, the same pair under every proximity, no ties.
	for (let t = 0; t < made; t++) {
		const m = first.merges[t];
		if (first.clusters[m.left].members.length !== 1 || first.clusters[m.right].members.length !== 1)
			return null;
		for (const l of DRILL_LINKAGES) {
			const r = results[l];
			const mt = r.merges[t];
			if (
				membersOf(r, mt.left) !== membersOf(first, m.left) ||
				membersOf(r, mt.right) !== membersOf(first, m.right) ||
				!clearMinimum(r.steps[mergeStep(t)].matrix)
			)
				return null;
		}
	}
	const step = mergeStep(made);
	const state = first.steps[step];
	const clusters = state.active.map((id) => first.clusters[id].members);
	const pairs: [number, number][] = [];
	for (let i = 0; i < clusters.length; i++)
		for (let j = i + 1; j < clusters.length; j++) pairs.push([i, j]);
	const answers = {} as Record<DrillLinkage, LinkagePart>;
	for (const l of DRILL_LINKAGES) {
		const s = results[l].steps[step];
		if (!clearMinimum(s.matrix)) return null;
		// The same clusters in the same order under every proximity.
		if (s.active.map((id) => membersOf(results[l], id)).join('|') !== clusters.join('|'))
			return null;
		const values = pairs.map(([i, j]) => s.matrix[i][j]);
		const order = values.map((_, p) => p).sort((p, q) => values[p] - values[q] || p - q);
		answers[l] = { linkage: l, values, next: order[0], height: values[order[0]], second: order[1] };
	}
	if (answers.min.next === answers.max.next) return null;
	return {
		seed,
		names: matrix.map((_, i) => `p${i + 1}`),
		short: shortNames(matrix.map((_, i) => `p${i + 1}`)),
		points,
		matrix,
		made: first.merges.slice(0, made).map((m) => ({
			a: first.clusters[m.left].members[0],
			b: first.clusters[m.right].members[0],
			height: m.height
		})),
		clusters,
		pairs,
		parts: pairs.map(([i, j]) => crossDistances(clusters[i], clusters[j], matrix)),
		answers,
		step
	};
}

/** The printed (two-decimal) Euclidean distances of the points. */
export const printedMatrix = (points: readonly Vector[]): number[][] =>
	euclideanMatrix(points).map((row) => row.map(round2));

/**
 * Used only if no generated problem passes: six points; {4,6} at 0.04 and
 * {3,5} at 0.12 are merged; then MIN merges {3,5} with {4,6} (0.15), MAX
 * merges {1} with {4,6} (0.19) and group average {1} with {3,5} (0.18).
 */
export const FALLBACK: { points: Vector[]; made: number } = {
	points: [
		[0.53, 0.21],
		[0.01, 0.46],
		[0.33, 0.2],
		[0.51, 0.4],
		[0.4, 0.3],
		[0.55, 0.4]
	],
	made: 2
};

/** A drill for `seed`: the same seed always gives the same problem. */
export function linkageDrill(seed: number): LinkageDrill {
	const rand = seededRandom(seed * 6151 + 29);
	for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
		const { n, made } = pick(rand, SIZES);
		const points = randomPoints(rand, n);
		const drill = drillFor(seed, points, printedMatrix(points), made);
		if (drill) return drill;
	}
	return drillFor(seed, FALLBACK.points, printedMatrix(FALLBACK.points), FALLBACK.made)!;
}

// ---------------------------------------------------------------------------
// Worked answers
// ---------------------------------------------------------------------------

/** A distance with two to four decimals ("0.15", "0.40", "0.185", "0.2733"). */
export function dist(x: number): string {
	const s = String(Number(x.toFixed(4)));
	const decimals = s.includes('.') ? s.length - s.indexOf('.') - 1 : 0;
	return decimals < 2 ? x.toFixed(2) : s;
}

/** A distance with two decimals, as the matrix prints it ("0.10"). */
export const printed = (x: number): string => x.toFixed(2);

/** "{3,6}" for current cluster c. */
export const clusterText = (drill: Pick<LinkageDrill, 'clusters' | 'short'>, c: number): string =>
	clusterLabel(drill.clusters[c], drill.short);

/** "{3,6} and {2,5}" for candidate pair p. */
export function pairText(drill: Pick<LinkageDrill, 'clusters' | 'short' | 'pairs'>, p: number) {
	const [i, j] = drill.pairs[p];
	return `${clusterText(drill, i)} and ${clusterText(drill, j)}`;
}

/** "{3,6} at 0.11" for a merge already made. */
export function madeText(drill: Pick<LinkageDrill, 'short'>, m: LinkageDrill['made'][number]) {
	return `{${drill.short[m.a]},${drill.short[m.b]}} at ${printed(m.height)}`;
}

/**
 * How a candidate pair's proximity is computed (slides 35–37, written as
 * slide 42 writes MIN): "MIN({3,6},{2,5}) = min(0.15, 0.28, 0.25, 0.39) = 0.15",
 * "AVG({3,6},{4}) = (0.15 + 0.22) / 2 = 0.37 / 2 = 0.185". A pair of single
 * points is the matrix entry: "MIN({1},{4}) = 0.37".
 */
export function proximityWork(drill: LinkageDrill, linkage: DrillLinkage, p: number): string {
	const [i, j] = drill.pairs[p];
	const lhs = proximityText(linkage, clusterText(drill, i), clusterText(drill, j));
	const parts = drill.parts[p];
	const value = drill.answers[linkage].values[p];
	if (parts.length === 1) return `${lhs} = ${printed(value)}`;
	const list = parts.map(printed);
	if (linkage === 'average') {
		const sum = parts.reduce((a, b) => a + b, 0);
		return `${lhs} = (${list.join(' + ')}) / ${parts.length} = ${printed(sum)} / ${parts.length} = ${dist(value)}`;
	}
	return `${lhs} = ${linkage}(${list.join(', ')}) = ${printed(value)}`;
}

/** The drill's points and matrix as points text (for a link to the hierarchical clustering tool). */
export function drillPointsText(drill: Pick<LinkageDrill, 'points' | 'names' | 'matrix'>): string {
	return formatPointsText(
		{ points: drill.points, names: drill.names, matrix: drill.matrix },
		{
			matrixDecimals: 2,
			comment:
				'Distance matrix with two decimals (MIN, MAX and group average use it as printed);\nthe coordinates it was computed from are for the plot.'
		}
	);
}

/** The run of the hierarchical clustering tool for a proximity (for its proximity matrix display). */
export function drillRun(
	drill: Pick<LinkageDrill, 'points' | 'names' | 'matrix'>,
	linkage: DrillLinkage
): HierRun {
	const data: PointsText = {
		points: drill.points,
		names: drill.names,
		centroids: [],
		xLabel: null,
		yLabel: null,
		matrix: drill.matrix
	};
	return runHier(data, linkage);
}

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------

export interface LinkageAnswer {
	/** The pair chosen for each proximity (index into `pairs`; null: not answered). */
	pairs: Record<DrillLinkage, number | null>;
	/** The merge distance as typed. */
	heights: Record<DrillLinkage, string>;
}

export function blankLinkageAnswer(): LinkageAnswer {
	return {
		pairs: { min: null, max: null, average: null },
		heights: { min: '', max: '', average: '' }
	};
}

export interface LinkageGrade {
	pairs: Record<DrillLinkage, PartStatus>;
	heights: Record<DrillLinkage, NumberGrade>;
}

export function gradeLinkage(drill: LinkageDrill, answer: LinkageAnswer): LinkageGrade {
	const pairs = {} as Record<DrillLinkage, PartStatus>;
	const heights = {} as Record<DrillLinkage, NumberGrade>;
	for (const l of DRILL_LINKAGES) {
		pairs[l] = gradeChoice(answer.pairs[l], drill.answers[l].next);
		heights[l] = gradeNumber(answer.heights[l], drill.answers[l].height, DISTANCE_TOLERANCE);
	}
	return { pairs, heights };
}

/** Two feedback lines per proximity (the merge, its distance), without giving the answers away. */
export function linkageFeedback(grade: LinkageGrade): FeedbackLine[] {
	return DRILL_LINKAGES.flatMap((l) => [
		line(`${DRILL_LINKAGE_SHORT[l]}, next merge`, grade.pairs[l]),
		numberLine(`${DRILL_LINKAGE_SHORT[l]}, merge distance`, grade.heights[l])
	]);
}
