/**
 * Geometry for the tool's plots: the decision-region plot (slides 93–95), the
 * error-against-size chart (slide 73), and the impurity curves (slide 36).
 */
import type { Bounds } from '$lib/theory/trees';

/** A "nice" step (1, 2 or 5 × 10^k) for about `count` intervals over the span. */
export function niceStep(span: number, count = 5): number {
	if (!(span > 0)) return 1;
	const raw = span / count;
	const mag = 10 ** Math.floor(Math.log10(raw));
	const f = raw / mag;
	return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag;
}

/** Ticks from lo to hi on multiples of the nice step. */
export function ticks(lo: number, hi: number, count = 5): number[] {
	const step = niceStep(hi - lo, count);
	const out: number[] = [];
	for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) {
		out.push(Math.abs(v) < step * 1e-9 ? 0 : Number(v.toFixed(10)));
	}
	return out;
}

/** Bounds around the points, widened to whole nice steps (at least a unit square around one point). */
export function niceBounds(points: readonly { x: number; y: number }[]): Bounds {
	if (!points.length) return { x0: 0, x1: 1, y0: 0, y1: 1 };
	const range = (vs: number[]): [number, number] => {
		let lo = Math.min(...vs);
		let hi = Math.max(...vs);
		if (hi - lo < 1e-9) {
			lo -= 0.5;
			hi += 0.5;
		}
		const step = niceStep(hi - lo, 5);
		return [Math.floor(lo / step) * step, Math.ceil(hi / step) * step];
	};
	const [x0, x1] = range(points.map((p) => p.x));
	const [y0, y1] = range(points.map((p) => p.y));
	return { x0, x1, y0, y1 };
}

/** A linear map from [d0, d1] to [r0, r1]. */
export function scale(d0: number, d1: number, r0: number, r1: number): (v: number) => number {
	const k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0);
	return (v) => r0 + (v - d0) * k;
}

/** An SVG polyline "x,y x,y …" of the points through the scales. */
export function polyline(
	points: readonly { x: number; y: number }[],
	sx: (v: number) => number,
	sy: (v: number) => number
): string {
	return points.map((p) => `${round(sx(p.x))},${round(sy(p.y))}`).join(' ');
}

const round = (v: number) => Math.round(v * 100) / 100;

/** Samples of f on [0, 1] for a curve (n + 1 points). */
export function sampleCurve(f: (p: number) => number, n = 100): { x: number; y: number }[] {
	return Array.from({ length: n + 1 }, (_, i) => ({ x: i / n, y: f(i / n) }));
}
