/**
 * Labeled points in two dimensions: the data of the nearest-neighbor, linear
 * classifier, cross-validation, and overfitting tools. A point's coordinates
 * are its two features (x1, x2 on the slides); its label is a class name.
 */

export interface LabeledPoint {
	x: number;
	y: number;
	/** Class name. */
	label: string;
	/** Optional name shown in tables ("S1", "X3"). */
	name?: string;
}

export interface PointSet {
	points: LabeledPoint[];
	/** Class names in display order (the first is "Class = 1" in a two-class matrix). */
	classes: string[];
}

export interface Bounds {
	x0: number;
	x1: number;
	y0: number;
	y1: number;
}

/** A point set; classes in the given order, then any others in order of first appearance. */
export function makePointSet(
	points: readonly LabeledPoint[],
	classes: readonly string[] = []
): PointSet {
	const order = [...classes];
	for (const p of points) if (!order.includes(p.label)) order.push(p.label);
	return { points: points.map((p) => ({ ...p })), classes: order };
}

/** Number of points of each class, in class order. */
export function classCounts(set: PointSet): number[] {
	const counts = set.classes.map(() => 0);
	for (const p of set.points) {
		const i = set.classes.indexOf(p.label);
		if (i >= 0) counts[i]++;
	}
	return counts;
}

/** The points' names: their own, else 1, 2, 3, … by position. */
export function pointName(set: PointSet, index: number): string {
	return set.points[index]?.name ?? String(index + 1);
}

/** The smallest box holding the points (and `extra`); a unit box around a single location. */
export function dataBounds(
	points: readonly { x: number; y: number }[],
	extra: readonly { x: number; y: number }[] = []
): Bounds {
	const all = [...points, ...extra];
	if (!all.length) return { x0: 0, x1: 1, y0: 0, y1: 1 };
	let x0 = Infinity,
		x1 = -Infinity,
		y0 = Infinity,
		y1 = -Infinity;
	for (const p of all) {
		x0 = Math.min(x0, p.x);
		x1 = Math.max(x1, p.x);
		y0 = Math.min(y0, p.y);
		y1 = Math.max(y1, p.y);
	}
	if (x1 - x0 < 1e-9) {
		x0 -= 0.5;
		x1 += 0.5;
	}
	if (y1 - y0 < 1e-9) {
		y0 -= 0.5;
		y1 += 0.5;
	}
	return { x0, x1, y0, y1 };
}

/** Round tick values covering [lo, hi]: steps of 1, 2, or 5 times a power of ten. */
export function niceTicks(lo: number, hi: number, count = 5): number[] {
	if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [];
	if (hi < lo) [lo, hi] = [hi, lo];
	if (hi - lo < 1e-12) return [lo];
	const raw = (hi - lo) / Math.max(1, count);
	const power = 10 ** Math.floor(Math.log10(raw));
	const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? 10 * power;
	const first = Math.ceil(lo / step - 1e-9);
	const last = Math.floor(hi / step + 1e-9);
	const ticks: number[] = [];
	for (let i = first; i <= last && ticks.length < 50; i++)
		ticks.push(Number((i * step).toFixed(10)));
	return ticks;
}

/**
 * A box around `b` widened by `pad` (a fraction of each side) and then out
 * to a multiple of half the tick step, with the round ticks inside it.
 */
export function niceBounds(
	b: Bounds,
	pad = 0.06,
	count = 5
): { bounds: Bounds; xTicks: number[]; yTicks: number[] } {
	const dx = (b.x1 - b.x0) * pad;
	const dy = (b.y1 - b.y0) * pad;
	const lo = { x: b.x0 - dx, y: b.y0 - dy };
	const hi = { x: b.x1 + dx, y: b.y1 + dy };
	const xs = niceTicks(lo.x, hi.x, count);
	const ys = niceTicks(lo.y, hi.y, count);
	const xStep = xs.length > 1 ? xs[1] - xs[0] : 1;
	const yStep = ys.length > 1 ? ys[1] - ys[0] : 1;
	const { x: x0, y: y0 } = lo;
	const { x: x1, y: y1 } = hi;
	// Snap the edges to half the tick step, so the frame ends close to the data.
	const snap = (v: number, step: number, up: boolean) =>
		Number(((up ? Math.ceil(v / step - 1e-9) : Math.floor(v / step + 1e-9)) * step).toFixed(10));
	const bounds = {
		x0: snap(x0, xStep / 2, false),
		x1: snap(x1, xStep / 2, true),
		y0: snap(y0, yStep / 2, false),
		y1: snap(y1, yStep / 2, true)
	};
	return {
		bounds,
		xTicks: niceTicks(bounds.x0, bounds.x1, count),
		yTicks: niceTicks(bounds.y0, bounds.y1, count)
	};
}

/** A number for display: up to `digits` decimals, trailing zeros dropped, "−" for minus. */
export function formatNumber(v: number, digits = 2): string {
	if (!Number.isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : '—';
	const f = 10 ** digits;
	const r = Math.round(v * f) / f;
	const s = (Object.is(r, -0) ? 0 : r).toFixed(digits).replace(/\.?0+$/, '');
	return s.startsWith('-') ? `−${s.slice(1)}` : s;
}

/** "3/64 = 4.7%" style percentage with one decimal (none when whole). */
export function formatPercent(fraction: number, digits = 1): string {
	if (!Number.isFinite(fraction)) return '—';
	return `${formatNumber(fraction * 100, digits)}%`;
}
