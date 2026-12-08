/**
 * Generated data sets: the same settings and seed always give the same
 * points. Coordinates have three decimals.
 *
 * - Two classes in the unit square split by a true boundary (a wave, a
 *   circle, or a straight line), with label noise: each label flips with
 *   probability `noise` (mislabeled records, one of the two reasons for
 *   overfitting on Decision Trees slide 74).
 * - Three clusters with outliers, in the manner of the Machine Learning
 *   slide 18 figure (the slide gives no coordinates).
 * - A curve y = f(x) + ε for regression.
 */
import { makePointSet, type LabeledPoint, type PointSet } from './points';
import { gaussian, seededRandom } from './random';

export type BoundaryShape = 'wave' | 'circle' | 'line';
export const BOUNDARY_SHAPES: readonly BoundaryShape[] = ['wave', 'circle', 'line'];

export const GENERATED_CLASSES = ['class 1', 'class 2'] as const;

const round3 = (v: number) => Math.round(v * 1000) / 1000;

/** Whether (x, y) lies on the class-1 side of the true boundary. */
export function trueSide(shape: BoundaryShape, x: number, y: number): boolean {
	switch (shape) {
		case 'wave':
			return y > 0.5 + 0.25 * Math.sin(2 * Math.PI * x);
		case 'circle':
			return (x - 0.5) ** 2 + (y - 0.5) ** 2 < 0.32 ** 2;
		case 'line':
			return y > 0.15 + 0.7 * x;
	}
}

/** The true class of a location (no noise). */
export function trueClass(shape: BoundaryShape, x: number, y: number): string {
	return trueSide(shape, x, y) ? GENERATED_CLASSES[0] : GENERATED_CLASSES[1];
}

export interface ClassDataOptions {
	n: number;
	shape: BoundaryShape;
	/** Chance that a label is flipped, 0 … 0.5. */
	noise: number;
	seed: number;
}

export const MAX_GENERATED = 1000;

/** n points uniform in [0, 1]², labeled by the true boundary, each label flipped with probability `noise`. */
export function generateClasses(o: ClassDataOptions): PointSet {
	const rand = seededRandom(o.seed);
	const n = Math.max(0, Math.min(MAX_GENERATED, Math.floor(o.n)));
	const noise = Math.max(0, Math.min(0.5, o.noise || 0));
	const points: LabeledPoint[] = [];
	for (let i = 0; i < n; i++) {
		const x = round3(rand());
		const y = round3(rand());
		let side = trueSide(o.shape, x, y);
		if (rand() < noise) side = !side;
		points.push({ x, y, label: side ? GENERATED_CLASSES[0] : GENERATED_CLASSES[1] });
	}
	return makePointSet(points, GENERATED_CLASSES);
}

/**
 * Three clusters (red top left, green top right, blue at the bottom) of 30
 * points each in [0, 100]², and `outliers` points of random classes placed
 * anywhere.
 */
export function threeClusters(seed: number, outliers = 12): PointSet {
	const rand = seededRandom(seed);
	const centers: [string, number, number][] = [
		['red', 25, 72],
		['green', 74, 66],
		['blue', 45, 26]
	];
	const points: LabeledPoint[] = [];
	for (let i = 0; i < 90; i++) {
		const [label, cx, cy] = centers[i % 3];
		const x = Math.max(0, Math.min(100, cx + 11 * gaussian(rand)));
		const y = Math.max(0, Math.min(100, cy + 10 * gaussian(rand)));
		points.push({ x: round3(x), y: round3(y), label });
	}
	for (let i = 0; i < outliers; i++) {
		const label = centers[Math.floor(rand() * 3)][0];
		points.push({ x: round3(100 * rand()), y: round3(100 * rand()), label });
	}
	return makePointSet(points, ['red', 'green', 'blue']);
}

/** The true curve of the regression data: f(x) = sin(2πx). */
export const trueCurve = (x: number): number => Math.sin(2 * Math.PI * x);

export interface CurveData {
	xs: number[];
	ys: number[];
}

/** n points with x uniform in [0, 1] and y = sin(2πx) + ε, ε ~ N(0, noise²). */
export function generateCurve(o: { n: number; noise: number; seed: number }): CurveData {
	const rand = seededRandom(o.seed);
	const n = Math.max(0, Math.min(MAX_GENERATED, Math.floor(o.n)));
	const sd = Math.max(0, o.noise || 0);
	const xs: number[] = [];
	const ys: number[] = [];
	for (let i = 0; i < n; i++) {
		const x = round3(rand());
		xs.push(x);
		ys.push(round3(trueCurve(x) + sd * gaussian(rand)));
	}
	return { xs, ys };
}
