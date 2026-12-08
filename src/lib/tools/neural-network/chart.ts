/**
 * Chart geometry for the neural-network tool's plots (activation functions,
 * bars, the −ln p curve, the loss curve): nice ticks, linear scales, and SVG
 * paths. Pure, so the components only draw.
 */

/**
 * Round tick values covering [min, max] with about `count` intervals: steps of
 * 1, 2, or 5 times a power of ten.
 */
export function niceTicks(min: number, max: number, count = 4): number[] {
	if (!Number.isFinite(min) || !Number.isFinite(max)) return [0];
	if (min > max) [min, max] = [max, min];
	if (min === max) {
		min -= 1;
		max += 1;
	}
	const raw = (max - min) / Math.max(1, count);
	const power = 10 ** Math.floor(Math.log10(raw));
	const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw * 0.999) ?? 10 * power;
	const start = Math.floor(min / step + 1e-9) * step;
	const end = Math.ceil(max / step - 1e-9) * step;
	const out: number[] = [];
	for (let v = start; v <= end + step / 2; v += step) out.push(Number(v.toFixed(10)));
	return out;
}

/** Maps [d0, d1] onto [r0, r1]. */
export function linearScale(d0: number, d1: number, r0: number, r1: number): (v: number) => number {
	const span = d1 - d0 || 1;
	return (v) => r0 + ((v - d0) / span) * (r1 - r0);
}

const r1 = (v: number) => Math.round(v * 10) / 10;

/** A path through points, broken where a value is not finite. */
export function polyline(points: readonly (readonly [number, number])[]): string {
	let out = '';
	let pen = false;
	for (const [x, y] of points) {
		if (!Number.isFinite(x) || !Number.isFinite(y)) {
			pen = false;
			continue;
		}
		out += `${pen ? 'L' : 'M'}${r1(x)} ${r1(y)}`;
		pen = true;
	}
	return out;
}

/**
 * Samples f on [x0, x1] into a path in screen coordinates. `jumps` lists x
 * values where f is discontinuous (the path breaks there instead of drawing
 * a vertical line); values are clamped to [yMin, yMax] of the plot.
 */
export function functionPath(
	f: (x: number) => number,
	x0: number,
	x1: number,
	sx: (x: number) => number,
	sy: (y: number) => number,
	opts: { samples?: number; jumps?: readonly number[]; yMin?: number; yMax?: number } = {}
): string {
	const n = opts.samples ?? 120;
	const jumps = opts.jumps ?? [];
	const yMin = opts.yMin ?? -Infinity;
	const yMax = opts.yMax ?? Infinity;
	const xs: number[] = [];
	for (let i = 0; i <= n; i++) xs.push(x0 + ((x1 - x0) * i) / n);
	const pts: [number, number][] = [];
	let prev = x0;
	for (const x of xs) {
		if (jumps.some((j) => prev < j && x >= j)) {
			const j = jumps.find((v) => prev < v && x >= v)!;
			// The value just left of the jump, a break, and the value from the jump on.
			pts.push([sx(j), sy(clamp(f(j - 1e-9), yMin, yMax))], [NaN, NaN]);
			pts.push([sx(j), sy(clamp(f(j + 1e-9), yMin, yMax))]);
		}
		// The jump itself was drawn from both sides above.
		if (!jumps.includes(x)) pts.push([sx(x), sy(clamp(f(x), yMin, yMax))]);
		prev = x;
	}
	return polyline(pts);
}

function clamp(v: number, lo: number, hi: number): number {
	return Math.min(hi, Math.max(lo, v));
}

export interface Bar {
	x: number;
	y: number;
	width: number;
	height: number;
	/** Where the value label goes: above a positive bar, below a negative one. */
	labelY: number;
}

/** Bars for values around a zero baseline, `slot` px apart, inside a plot of the given height. */
export function bars(
	values: readonly number[],
	sy: (v: number) => number,
	left: number,
	slot: number,
	fill = 0.6
): Bar[] {
	const zero = sy(0);
	return values.map((v, i) => {
		const y = sy(v);
		const width = slot * fill;
		return {
			x: left + i * slot + (slot - width) / 2,
			y: Math.min(y, zero),
			width,
			height: Math.max(1, Math.abs(zero - y)),
			labelY: v >= 0 ? y - 6 : y + 14
		};
	});
}

/** Index of the sample nearest to x for evenly spaced samples from x0 with step dx. */
export function nearestIndex(x: number, x0: number, dx: number, count: number): number {
	if (count <= 0) return 0;
	return Math.max(0, Math.min(count - 1, Math.round((x - x0) / (dx || 1))));
}
