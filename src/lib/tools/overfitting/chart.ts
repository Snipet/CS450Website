/**
 * Geometry of the complexity chart (Decision Trees, slides 67 and 73): error
 * on the training set and on held-out data at each complexity level, simplest
 * on the left. Values above the axis (large MSE of high-degree polynomials)
 * are drawn at the top and flagged.
 */
import { niceTicks, type ComplexitySweep } from '$lib/theory/learning';

export const CHART_MARGIN = { left: 52, right: 16, top: 26, bottom: 46 };

export type SeriesKey = 'train' | 'validation' | 'test';

export interface ChartPoint {
	x: number;
	y: number;
	value: number;
	/** The value is above the axis; the point sits at the top. */
	clipped: boolean;
}

export interface ChartSeries {
	key: SeriesKey;
	label: string;
	points: ChartPoint[];
}

export interface ErrorChart {
	width: number;
	height: number;
	inner: { left: number; right: number; top: number; bottom: number };
	yMax: number;
	yTicks: { value: number; y: number }[];
	/** Pixel x of each level. */
	xs: number[];
	series: ChartSeries[];
	clipped: boolean;
}

/**
 * The chart for a sweep. The y axis runs from 0 to a round value above the
 * largest training and validation error, capped at three times the
 * validation error of the simplest level (so one huge MSE does not flatten
 * the curve).
 */
export function errorChart(
	sweep: ComplexitySweep,
	width: number,
	showTest: boolean,
	height = 300
): ErrorChart {
	const inner = {
		left: CHART_MARGIN.left,
		right: width - CHART_MARGIN.right,
		top: CHART_MARGIN.top,
		bottom: height - CHART_MARGIN.bottom
	};
	const levels = sweep.levels;
	const values = levels.flatMap((l) => [
		l.trainError,
		l.validationError,
		...(showTest ? [l.testError] : [])
	]);
	const largest = Math.max(1e-9, ...values.filter(Number.isFinite));
	const cap = Math.max(
		1e-9,
		3 * (levels[0]?.validationError ?? largest),
		...levels.map((l) => l.trainError)
	);
	const top = Math.min(largest, cap);
	const ticks = niceTicks(0, top * 1.05, 4);
	const yMax = Math.max(top * 1.05, ticks[ticks.length - 1] ?? top);
	const sy = (v: number) => inner.bottom - (Math.min(v, yMax) / yMax) * (inner.bottom - inner.top);
	const n = levels.length;
	const xs = levels.map((_, i) =>
		n <= 1
			? (inner.left + inner.right) / 2
			: inner.left + 12 + (i / (n - 1)) * (inner.right - inner.left - 24)
	);
	const make = (key: SeriesKey, label: string, pick: (i: number) => number): ChartSeries => ({
		key,
		label,
		points: levels.map((_, i) => {
			const value = pick(i);
			return { x: xs[i], y: sy(value), value, clipped: value > yMax };
		})
	});
	const series = [
		make('train', 'Training set', (i) => levels[i].trainError),
		make('validation', 'Validation set', (i) => levels[i].validationError)
	];
	if (showTest) series.push(make('test', 'Test set', (i) => levels[i].testError));
	return {
		width,
		height,
		inner,
		yMax,
		yTicks: ticks.filter((t) => t <= yMax + 1e-12).map((value) => ({ value, y: sy(value) })),
		xs,
		series,
		clipped: series.some((s) => s.points.some((p) => p.clipped))
	};
}

/** SVG path through a series' points. */
export function seriesPath(s: ChartSeries): string {
	return s.points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
}
