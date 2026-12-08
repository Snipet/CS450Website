/**
 * Decision regions of trees on two numeric attributes (Decision Trees,
 * slides 93–95): each leaf of a tree that tests only those attributes at
 * thresholds owns an axis-parallel box. A linear model's boundary is a
 * straight line; here the least-squares line (one choice of linear model;
 * the slides name none).
 *
 * Also: points generated from the two true boundaries of slides 93–94, and
 * training and test error against tree size (slide 73).
 */
import type { Diagnostic } from '../diagnostics';
import { makeDataset } from './dataset';
import { learnTree, type LearnOptions } from './learn';
import { seededRandom } from './random';
import { errorRate, isLeaf, treeFacts } from './tree';
import type { Attribute, Dataset, DecisionTree, Example } from './types';

export interface Bounds {
	x0: number;
	x1: number;
	y0: number;
	y1: number;
}

export interface Region extends Bounds {
	/** The leaf owning the box. */
	leaf: number;
	label: string | null;
}

/**
 * The leaves' boxes within `bounds`, or a diagnostic when the tree tests
 * anything other than thresholds on attributes `x` and `y`. Empty boxes
 * (a threshold outside the bounds) are left out.
 */
export function decisionRegions(
	tree: DecisionTree,
	x: string,
	y: string,
	bounds: Bounds
): { regions: Region[]; diagnostics: Diagnostic[] } {
	const regions: Region[] = [];
	const diagnostics: Diagnostic[] = [];
	const visit = (id: number, box: Bounds) => {
		const n = tree.nodes[id];
		if (isLeaf(n)) {
			if (box.x1 > box.x0 && box.y1 > box.y0) regions.push({ ...box, leaf: id, label: n.label });
			return;
		}
		const axis = n.attribute === x ? 'x' : n.attribute === y ? 'y' : null;
		if (!axis) {
			if (!diagnostics.length)
				diagnostics.push({
					severity: 'error',
					message: `The tree tests “${n.attribute}”; regions are drawn for trees that test only ${x} and ${y}.`
				});
			return;
		}
		for (const c of n.children) {
			const cond = tree.nodes[c].condition!;
			if (cond.op === 'in') {
				if (!diagnostics.length)
					diagnostics.push({
						severity: 'error',
						message: `A branch on “${n.attribute}” is not a threshold.`
					});
				return;
			}
			const child = { ...box };
			const lo = axis === 'x' ? 'x0' : 'y0';
			const hi = axis === 'x' ? 'x1' : 'y1';
			if (cond.op === '<' || cond.op === '<=') child[hi] = Math.min(child[hi], cond.value);
			else child[lo] = Math.max(child[lo], cond.value);
			visit(c, child);
		}
	};
	visit(0, bounds);
	return diagnostics.length ? { regions: [], diagnostics } : { regions, diagnostics };
}

/** A line w0 + w1·x + w2·y = 0; the side where it is positive is `positive`. */
export interface Line {
	w0: number;
	w1: number;
	w2: number;
}

export interface Point {
	x: number;
	y: number;
	/** +1 for the first class, −1 for the other. */
	t: 1 | -1;
}

/** Solves a 3×3 linear system by Gaussian elimination; null when singular. */
function solve3(a: number[][], b: number[]): number[] | null {
	const m = a.map((row, i) => [...row, b[i]]);
	for (let c = 0; c < 3; c++) {
		let p = c;
		for (let r = c + 1; r < 3; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
		if (Math.abs(m[p][c]) < 1e-12) return null;
		[m[c], m[p]] = [m[p], m[c]];
		for (let r = 0; r < 3; r++) {
			if (r === c) continue;
			const f = m[r][c] / m[c][c];
			for (let k = c; k < 4; k++) m[r][k] -= f * m[c][k];
		}
	}
	return [m[0][3] / m[0][0], m[1][3] / m[1][1], m[2][3] / m[2][2]];
}

/**
 * The least-squares linear classifier: w minimizing Σ (w0 + w1 x + w2 y − t)²
 * over the points (t = ±1); it predicts +1 where w0 + w1 x + w2 y > 0. Null
 * when the points do not determine a line (fewer than 3, or collinear).
 */
export function leastSquaresLine(points: readonly Point[]): Line | null {
	if (points.length < 3) return null;
	const a = [
		[0, 0, 0],
		[0, 0, 0],
		[0, 0, 0]
	];
	const b = [0, 0, 0];
	for (const p of points) {
		const phi = [1, p.x, p.y];
		for (let i = 0; i < 3; i++) {
			b[i] += phi[i] * p.t;
			for (let j = 0; j < 3; j++) a[i][j] += phi[i] * phi[j];
		}
	}
	const w = solve3(a, b);
	if (!w || w.some((v) => !Number.isFinite(v))) return null;
	if (Math.abs(w[1]) < 1e-12 && Math.abs(w[2]) < 1e-12) return null;
	return { w0: w[0], w1: w[1], w2: w[2] };
}

/** +1 or −1: the side of the line a point is on (0 counts as −1). */
export const lineSide = (line: Line, x: number, y: number): 1 | -1 =>
	line.w0 + line.w1 * x + line.w2 * y > 0 ? 1 : -1;

/** Points on the wrong side of the line. */
export function lineErrors(line: Line, points: readonly Point[]): number {
	return points.filter((p) => lineSide(line, p.x, p.y) !== p.t).length;
}

/**
 * Where the line crosses the box: two end points, or null when it misses it.
 */
export function clipLine(
	line: Line,
	b: Bounds
): [{ x: number; y: number }, { x: number; y: number }] | null {
	const pts: { x: number; y: number }[] = [];
	const push = (x: number, y: number) => {
		if (x < b.x0 - 1e-9 || x > b.x1 + 1e-9 || y < b.y0 - 1e-9 || y > b.y1 + 1e-9) return;
		if (pts.some((p) => Math.abs(p.x - x) < 1e-9 && Math.abs(p.y - y) < 1e-9)) return;
		pts.push({ x: x + 0, y: y + 0 });
	};
	if (Math.abs(line.w2) > 1e-12) {
		for (const x of [b.x0, b.x1]) push(x, -(line.w0 + line.w1 * x) / line.w2);
	}
	if (Math.abs(line.w1) > 1e-12) {
		for (const y of [b.y0, b.y1]) push(-(line.w0 + line.w2 * y) / line.w1, y);
	}
	return pts.length >= 2 ? [pts[0], pts[1]] : null;
}

/** The points of a data set on two attributes, +1 for the first class. */
export function pointsOf(
	data: Pick<Dataset, 'attributes' | 'classes'>,
	examples: readonly Example[],
	x: string,
	y: string
): Point[] {
	const ix = data.attributes.findIndex((a) => a.name === x);
	const iy = data.attributes.findIndex((a) => a.name === y);
	if (ix < 0 || iy < 0) return [];
	return examples
		.filter(
			(e) =>
				typeof e.values[ix] === 'number' && typeof e.values[iy] === 'number' && e.label !== null
		)
		.map((e) => ({
			x: e.values[ix] as number,
			y: e.values[iy] as number,
			t: e.label === data.classes[0] ? 1 : -1
		}));
}

/** The true boundaries of slides 93 (straight) and 94 (box-shaped). */
export type BoundaryRule = 'linear' | 'box';

/** The square both slides plot: X₁, X₂ in [−2, 2]. */
export const RULE_BOUNDS: Bounds = { x0: -2, x1: 2, y0: -2, y1: 2 };

/**
 * The class of a point under each true boundary, read from the slides'
 * plots: slide 93, "green" above the line X₂ = 0.55·X₁ − 0.5 (approximate);
 * slide 94, "yellow" where X₁ ≥ −1 and X₂ < 1, "green" elsewhere.
 */
export function ruleClass(rule: BoundaryRule, x1: number, x2: number): 'green' | 'yellow' {
	if (rule === 'linear') return x2 > 0.55 * x1 - 0.5 ? 'green' : 'yellow';
	return x1 >= -1 && x2 < 1 ? 'yellow' : 'green';
}

export interface SampleOptions {
	rule: BoundaryRule;
	/** Training points (the test set has as many). */
	n: number;
	seed: number;
	/** Fraction of labels flipped at random (noise, slide 74), 0–0.5. */
	noise?: number;
}

/** The largest number of generated points per set. */
export const MAX_SAMPLE = 400;

/**
 * Points drawn uniformly from the square, labelled by the rule, with a
 * fraction of labels flipped; the test set comes from the same rule.
 * Attributes X1 and X2, classes green and yellow.
 */
export function sampleDataset(options: SampleOptions): Dataset {
	const n = Math.max(1, Math.min(MAX_SAMPLE, Math.floor(options.n)));
	const noise = Math.max(0, Math.min(0.5, options.noise ?? 0));
	const random = seededRandom(options.seed);
	const draw = (count: number, prefix: string) =>
		Array.from({ length: count }, (_, i) => {
			const x1 = Math.round((RULE_BOUNDS.x0 + random() * 4) * 100) / 100;
			const x2 = Math.round((RULE_BOUNDS.y0 + random() * 4) * 100) / 100;
			let label: string = ruleClass(options.rule, x1, x2);
			if (random() < noise) label = label === 'green' ? 'yellow' : 'green';
			return { id: `${prefix}${i + 1}`, values: [x1, x2], label };
		});
	return makeDataset({
		attributes: ['X1', 'X2'],
		className: 'Class',
		classes: ['green', 'yellow'],
		training: draw(n, 'p'),
		test: draw(n, 't')
	});
}

export interface CurvePoint {
	maxDepth: number;
	nodes: number;
	leaves: number;
	/** Training and test error rates. */
	training: number;
	test: number;
}

/**
 * Training and test error of the trees learned with depth limits 0, 1, …,
 * `deepest` (slide 73 plots them against the number of nodes). Stops early
 * once a deeper limit no longer changes the tree.
 */
export function errorCurve(data: Dataset, options: LearnOptions, deepest: number): CurvePoint[] {
	const out: CurvePoint[] = [];
	for (let d = 0; d <= deepest; d++) {
		const { tree } = learnTree(data, { ...options, maxDepth: d });
		const facts = treeFacts(tree);
		const point = {
			maxDepth: d,
			nodes: facts.nodes,
			leaves: facts.leaves,
			training: errorRate(tree, data.attributes, data.training).rate,
			test: errorRate(tree, data.attributes, data.test).rate
		};
		out.push(point);
		if (facts.depth < d) break;
	}
	return out;
}

/** Whether an attribute can be drawn on an axis. */
export const isNumeric = (a: Attribute): boolean => a.kind === 'numeric';
