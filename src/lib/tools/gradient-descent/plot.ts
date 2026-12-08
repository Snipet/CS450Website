/**
 * Geometry for the gradient-descent chart: the parabola loss = w², the dots
 * of each step, and the axis ranges, which grow to keep every dot in view
 * when the steps overshoot or diverge. (Scale and tick helpers are copies of
 * the neural-network tool's: tools do not import each other's folders.)
 */
import type { DescentPoint } from '$lib/theory/neural';

/** Maps [d0, d1] onto [r0, r1]. */
export function linearScale(d0: number, d1: number, r0: number, r1: number): (v: number) => number {
	const span = d1 - d0 || 1;
	return (v) => r0 + ((v - d0) / span) * (r1 - r0);
}

/** Round ticks covering [min, max]: steps of 1, 2, 2.5, or 5 times a power of ten. */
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

/** Largest |w| the chart widens to (diverging runs leave the chart beyond it). */
export const MAX_RANGE = 50;

/**
 * The w range: −3 to 3 as on slide 14, widened (symmetrically) to hold
 * every dot up to MAX_RANGE.
 */
export function wRange(points: readonly DescentPoint[]): [number, number] {
	const far = Math.max(3, ...points.map((p) => Math.abs(p.w)).filter(Number.isFinite));
	const r = Math.min(MAX_RANGE, Math.ceil(far));
	return [-r, r];
}

/** The parabola loss = w² over the range, as screen points. */
export function parabola(
	range: [number, number],
	sx: (w: number) => number,
	sy: (l: number) => number,
	samples = 120
): string {
	let d = '';
	for (let i = 0; i <= samples; i++) {
		const w = range[0] + ((range[1] - range[0]) * i) / samples;
		d += `${i ? 'L' : 'M'}${Math.round(sx(w) * 10) / 10} ${Math.round(sy(w * w) * 10) / 10}`;
	}
	return d;
}

/** Whether a dot lies inside the chart's range. */
export function visible(p: DescentPoint, range: [number, number]): boolean {
	return Number.isFinite(p.w) && p.w >= range[0] - 1e-9 && p.w <= range[1] + 1e-9;
}
