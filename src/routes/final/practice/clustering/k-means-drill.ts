/**
 * One iteration of k-means by hand (Clustering, slides 14, 17, 20, 23, 25):
 * six to eight points with whole-number coordinates and k = 2 or 3 initial
 * centroids, k of the points chosen at random (slide 20). The answers are
 *
 * 1. the cluster of each point: its closest initial centroid by Euclidean
 *    distance (slide 17, line 3; slide 23);
 * 2. the new centroids: the mean of each cluster's points (line 4; slide 14);
 * 3. the SSE of the new clusters: Σᵢ Σ_{x ∈ Cᵢ} dist(cᵢ, x)², each point's
 *    squared distance to its cluster's new centroid (slide 25 gives SSE in
 *    words; this is the standard formula, as the k-means tool shows it);
 * 4. whether any point changes cluster when the points are assigned to the
 *    new centroids (if none does, the centroids don't change and k-means
 *    stops, slide 17 line 5).
 *
 * Everything is computed with the clustering engine (`kMeans`,
 * `assignPoints`, `squaredDistance`, `distance`). Conventions (stated on the
 * page):
 * - Problems are kept clear: no point is equally close to two initial
 *   centroids (squared distances are whole numbers, so the closest one is
 *   closer by at least 1 in d²); every cluster gets two to five points (no
 *   empty cluster, means with denominators 2 to 5); and with the new
 *   centroids each point's two closest centroids differ by at least
 *   NEXT_MARGIN, so part 4 has no near-tie.
 * - The points come in k loose groups so the problem looks like clustered
 *   data; about half the problems have a point that changes cluster in part 4.
 */
import {
	assignPoints,
	clusterMembers,
	distance,
	formatPointsText,
	kMeans,
	seededRandom,
	squaredDistance,
	type Vector
} from '$lib/theory/clustering';
import {
	choicesLine,
	fieldsLine,
	gradeChoice,
	gradeChoices,
	gradeFields,
	gradeNumber,
	line,
	numberLine,
	type ChoicesGrade,
	type FeedbackLine,
	type FieldsGrade,
	type NumberGrade,
	type PartStatus
} from './answers';

/** New centroid coordinates within this count. */
export const CENTROID_TOLERANCE = 0.01;
/** SSE within this counts. */
export const SSE_TOLERANCE = 0.05;
/** Coordinates are whole numbers from 0 to GRID. */
export const GRID = 10;
/** With the new centroids, each point's two closest centroids are at least this much apart. */
export const NEXT_MARGIN = 0.1;
/** Cluster sizes after the assignment step. */
export const MIN_SIZE = 2;
export const MAX_SIZE = 5;
const ATTEMPTS = 4000;
/** Point counts for k = 2 and k = 3. */
const COUNTS: Record<number, readonly number[]> = { 2: [6, 6, 7], 3: [7, 8, 8] };
/** How far a point lies from its group's center (in each coordinate). */
const SPREAD = 3;

export interface KMeansDrill {
	seed: number;
	k: number;
	/** p1 … pn. */
	names: string[];
	points: Vector[];
	/** The points chosen as the initial centroids c1 … ck. */
	seeds: number[];
	initial: Vector[];
	/** Squared Euclidean distance from each point to each initial centroid (whole numbers). */
	squared: number[][];
	/** Cluster of each point after the assignment step (0-based: C1 is 0). */
	assignment: number[];
	/** Points of each cluster, ascending. */
	members: number[][];
	/** The new centroids: the mean of each cluster. */
	centroids: Vector[];
	/** Each point's squared distance to its cluster's new centroid. */
	errors: number[];
	clusterSse: number[];
	sse: number;
	/** Distance from each point to each new centroid. */
	nextDistances: number[][];
	/** Cluster of each point when assigned to the new centroids. */
	next: number[];
	/** Points whose cluster changes there. */
	moved: number[];
	/** Iterations k-means runs from the initial centroids until the centroids don't change. */
	iterations: number;
}

type Random = () => number;
const pick = <T>(rand: Random, list: readonly T[]): T => list[Math.floor(rand() * list.length)];
const between = (rand: Random, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
const clamp = (v: number) => Math.max(0, Math.min(GRID, v));

/** n distinct whole-number points in k loose groups around random centers. */
function randomPoints(rand: Random, n: number, k: number): Vector[] | null {
	const centers = Array.from({ length: k }, () => [
		between(rand, 1, GRID - 1),
		between(rand, 1, GRID - 1)
	]);
	const seen = new Set<string>();
	const out: Vector[] = [];
	for (let tries = 0; out.length < n && tries < 200; tries++) {
		const c = centers[out.length % k];
		const p = [
			clamp(c[0] + between(rand, -SPREAD, SPREAD)),
			clamp(c[1] + between(rand, -SPREAD, SPREAD))
		];
		const key = p.join(',');
		if (seen.has(key)) continue;
		seen.add(key);
		out.push(p);
	}
	if (out.length < n) return null;
	// Shuffle so the groups are not in name order.
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/** The drill for these points and initial centroids, or null when it is not a clear problem. */
export function drillFor(seed: number, points: Vector[], seeds: number[]): KMeansDrill | null {
	const k = seeds.length;
	const initial = seeds.map((i) => points[i]);
	const squared = points.map((p) => initial.map((c) => squaredDistance(p, c)));
	// The closest initial centroid is unique.
	for (const row of squared) {
		const sorted = [...row].sort((a, b) => a - b);
		if (sorted[1] - sorted[0] < 1 - 1e-9) return null;
	}
	const one = kMeans(points, initial, { maxIterations: 1, record: false });
	const assignment = assignPoints(points, initial);
	const members = clusterMembers(assignment, k);
	if (members.some((m) => m.length < MIN_SIZE || m.length > MAX_SIZE)) return null;
	const centroids = one.centroids;
	const nextDistances = points.map((p) => centroids.map((c) => distance(p, c)));
	for (const row of nextDistances) {
		const sorted = [...row].sort((a, b) => a - b);
		if (sorted[1] - sorted[0] < NEXT_MARGIN) return null;
	}
	const next = assignPoints(points, centroids);
	const full = kMeans(points, initial, { record: false });
	if (full.reason !== 'unchanged') return null;
	return {
		seed,
		k,
		names: points.map((_, i) => `p${i + 1}`),
		points,
		seeds,
		initial,
		squared,
		assignment,
		members,
		centroids,
		errors: points.map((p, i) => squaredDistance(p, centroids[assignment[i]])),
		clusterSse: one.clusterSse,
		sse: one.sse,
		nextDistances,
		next,
		moved: next.flatMap((c, i) => (c !== assignment[i] ? [i] : [])),
		iterations: full.iterations
	};
}

/**
 * Used only if no generated problem passes: eight points with initial
 * centroids p1, p6 and p7 (clusters of 2, 2 and 4 points; p5 moves from C3 to
 * C2 in part 4).
 */
export const FALLBACK: { points: Vector[]; seeds: number[] } = {
	points: [
		[0, 7],
		[7, 10],
		[7, 3],
		[8, 2],
		[9, 9],
		[4, 8],
		[6, 6],
		[1, 7]
	],
	seeds: [0, 5, 6]
};

/** A drill for `seed`: the same seed always gives the same problem. */
export function kMeansDrill(seed: number): KMeansDrill {
	const rand = seededRandom(seed * 7919 + 113);
	const wantMove = rand() < 0.5;
	for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
		const k = rand() < 0.3 ? 2 : 3;
		const n = pick(rand, COUNTS[k]);
		const points = randomPoints(rand, n, k);
		if (!points) continue;
		const order = points.map((_, i) => i);
		for (let i = order.length - 1; i > 0; i--) {
			const j = Math.floor(rand() * (i + 1));
			[order[i], order[j]] = [order[j], order[i]];
		}
		const seeds = order.slice(0, k).sort((a, b) => a - b);
		const drill = drillFor(seed, points, seeds);
		if (!drill) continue;
		// Half of the problems have a point that changes cluster in part 4 (kept for the
		// first half of the attempts; after that any clear problem will do).
		if (attempt < ATTEMPTS / 2 && drill.moved.length > 0 !== wantMove) continue;
		return drill;
	}
	return drillFor(seed, FALLBACK.points, FALLBACK.seeds)!;
}

// ---------------------------------------------------------------------------
// Worked answers
// ---------------------------------------------------------------------------

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** A number with a Unicode minus and at most `digits` decimals ("3.67", "−1.5", "9"). */
export function num(x: number, digits = 2): string {
	const s = String(Number(x.toFixed(digits)));
	return s === '-0' ? '0' : s.replace('-', '−');
}

/** Whether p/q has at most two decimals. */
const shortDecimal = (p: number, q: number) => Number.isInteger((p * 100) / q);

/**
 * An exact fraction p/q in lowest terms: "4", "4.5", "−3.25" when it has at
 * most two decimals, otherwise "11/3" (with "≈ 3.67" after it when `approx`).
 */
export function ratio(p: number, q: number, approx = false): string {
	const g = gcd(p, q) || 1;
	let a = p / g;
	let b = q / g;
	if (b < 0) {
		a = -a;
		b = -b;
	}
	if (shortDecimal(a, b)) return num(a / b);
	const text = `${a < 0 ? '−' : ''}${Math.abs(a)}/${b}`;
	return approx ? `${text} ≈ ${num(a / b)}` : text;
}

/** A point's coordinates: "(2, 10)"; new centroids with fractions: "(11/3, 9)". */
export const pointText = (p: Vector): string => `(${p.map((v) => num(v)).join(', ')})`;

/** A distance from its whole-number square: "5", "√13 ≈ 3.61", "√26 ≈ 5.10", "0". */
export function rootText(squared: number): string {
	const r = Math.sqrt(squared);
	return Number.isInteger(r) ? String(r) : `√${squared} ≈ ${r.toFixed(2)}`;
}

/** Smallest span of each plot axis (whole-number units). */
const MIN_SPAN = 6;

/**
 * Plot bounds for the points: one unit around them, each axis widened to at
 * least MIN_SPAN units around its middle and kept within −1 … GRID + 1.
 */
export function plotBounds(points: readonly Vector[]): {
	x0: number;
	x1: number;
	y0: number;
	y1: number;
} {
	const axis = (d: 0 | 1): [number, number] => {
		let lo = Math.min(...points.map((p) => p[d])) - 1;
		let hi = Math.max(...points.map((p) => p[d])) + 1;
		if (hi - lo < MIN_SPAN) {
			const mid = (lo + hi) / 2;
			lo = mid - MIN_SPAN / 2;
			hi = mid + MIN_SPAN / 2;
		}
		if (lo < -1) [lo, hi] = [-1, hi + (-1 - lo)];
		if (hi > GRID + 1) [lo, hi] = [lo - (hi - GRID - 1), GRID + 1];
		return [lo, hi];
	};
	const [x0, x1] = axis(0);
	const [y0, y1] = axis(1);
	return { x0, x1, y0, y1 };
}

/** Sums of each coordinate over a cluster's points. */
function sums(drill: Pick<KMeansDrill, 'points'>, members: readonly number[]): [number, number] {
	let x = 0;
	let y = 0;
	for (const i of members) {
		x += drill.points[i][0];
		y += drill.points[i][1];
	}
	return [x, y];
}

/** The new centroid of cluster j with fractions: "(11/3 ≈ 3.67, 9)". */
export function centroidText(drill: Pick<KMeansDrill, 'points' | 'members'>, j: number): string {
	const m = drill.members[j];
	const [sx, sy] = sums(drill, m);
	return `(${ratio(sx, m.length, true)}, ${ratio(sy, m.length, true)})`;
}

/** The mean written out: "c1 = ((2 + 4 + 5) / 3, (10 + 9 + 8) / 3) = (11/3 ≈ 3.67, 9)". */
export function centroidWork(drill: Pick<KMeansDrill, 'points' | 'members'>, j: number): string {
	const m = drill.members[j];
	const coord = (d: 0 | 1) =>
		`(${m.map((i) => num(drill.points[i][d])).join(' + ')}) / ${m.length}`;
	return `c${j + 1} = (${coord(0)}, ${coord(1)}) = ${centroidText(drill, j)}`;
}

/** A term to square: "2", "(−2)", "(5/3)". */
const squaredTerm = (text: string) => (/^\d+(\.\d+)?$/.test(text) ? `${text}²` : `(${text})²`);

/**
 * A point's squared distance to its new centroid with fractions:
 * "(−5/3)² + 1² = 34/9 ≈ 3.78".
 */
export function errorWork(
	drill: Pick<KMeansDrill, 'points' | 'members' | 'assignment'>,
	i: number
) {
	const j = drill.assignment[i];
	const m = drill.members[j];
	const n = m.length;
	const s = sums(drill, m);
	const p = drill.points[i];
	// x − mean = (n·x − Σx) / n
	const dx = n * p[0] - s[0];
	const dy = n * p[1] - s[1];
	const total = ratio(dx * dx + dy * dy, n * n, true);
	return `${squaredTerm(ratio(dx, n))} + ${squaredTerm(ratio(dy, n))} = ${total}`;
}

/** A cluster's SSE: "SSE(C1) = 34/9 + 1/9 + 25/9 = 20/3 ≈ 6.67". */
export function clusterSseWork(
	drill: Pick<KMeansDrill, 'points' | 'members' | 'assignment'>,
	j: number
): string {
	const m = drill.members[j];
	const n = m.length;
	const s = sums(drill, m);
	const parts = m.map((i) => {
		const dx = n * drill.points[i][0] - s[0];
		const dy = n * drill.points[i][1] - s[1];
		return dx * dx + dy * dy;
	});
	const total = parts.reduce((a, b) => a + b, 0);
	return `SSE(C${j + 1}) = ${parts.map((v) => ratio(v, n * n)).join(' + ')} = ${ratio(total, n * n, true)}`;
}

/** The total: "SSE = 5.78 + 2.5 + 8 = 16.28". */
export function sseWork(drill: Pick<KMeansDrill, 'clusterSse' | 'sse'>): string {
	return `SSE = ${drill.clusterSse.map((v) => num(v)).join(' + ')} = ${num(drill.sse)}`;
}

/** The drill's points and initial centroids as points text (for a link to the k-means tool). */
export function drillPointsText(drill: Pick<KMeansDrill, 'points' | 'names' | 'initial'>): string {
	return formatPointsText(
		{ points: drill.points, names: drill.names, centroids: drill.initial },
		{ comment: 'One k-means iteration from the initial centroids (centroid: lines).' }
	);
}

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------

export interface KMeansAnswer {
	/** Cluster per point (0-based; null: not answered). */
	assignment: readonly (number | null)[];
	/** New centroid coordinates as typed: x and y of c1, then of c2, … (2k fields). */
	centroids: readonly string[];
	sse: string;
	/** Part 4: does a point change cluster? */
	moves: boolean | null;
}

export function blankKMeansAnswer(drill: Pick<KMeansDrill, 'points' | 'k'>): KMeansAnswer {
	return {
		assignment: drill.points.map(() => null),
		centroids: Array.from({ length: 2 * drill.k }, () => ''),
		sse: '',
		moves: null
	};
}

export interface KMeansGrade {
	assignment: ChoicesGrade;
	centroids: FieldsGrade;
	sse: NumberGrade;
	moves: PartStatus;
}

export function gradeKMeans(drill: KMeansDrill, answer: KMeansAnswer): KMeansGrade {
	return {
		assignment: gradeChoices(answer.assignment, drill.assignment),
		centroids: gradeFields(answer.centroids, drill.centroids.flat(), CENTROID_TOLERANCE),
		sse: gradeNumber(answer.sse, drill.sse, SSE_TOLERANCE),
		moves: gradeChoice(answer.moves, drill.moved.length > 0)
	};
}

/** One feedback line per part, without giving the answers away. */
export function kMeansFeedback(drill: KMeansDrill, grade: KMeansGrade): FeedbackLine[] {
	return [
		choicesLine('1. Assignment', grade.assignment, drill.points.length, 'points'),
		fieldsLine('2. New centroids', grade.centroids, 2 * drill.k),
		numberLine('3. SSE', grade.sse),
		line('4. Next assignment', grade.moves)
	];
}
