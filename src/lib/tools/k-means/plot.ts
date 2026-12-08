/**
 * Plot geometry for the clustering tools: padded data bounds, a frame with
 * nice ticks (optionally the same scale on both axes, so distances and Eps
 * circles are true to shape), marker shapes, and tick labels.
 */

export interface Bounds {
	x0: number;
	x1: number;
	y0: number;
	y1: number;
}

export interface Margin {
	left: number;
	right: number;
	top: number;
	bottom: number;
}

export interface Frame extends Bounds {
	width: number;
	height: number;
	margin: Margin;
	sx: (v: number) => number;
	sy: (v: number) => number;
	/** Data units per pixel on each axis. */
	ux: number;
	uy: number;
	xTicks: number[];
	yTicks: number[];
}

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
	for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9 * step; v += step)
		out.push(Math.abs(v) < step * 1e-9 ? 0 : Number(v.toFixed(10)));
	return out;
}

/** Decimals for tick labels with this step. */
export function tickDigits(step: number): number {
	if (!(step > 0) || step >= 1) return 0;
	return Math.min(6, Math.ceil(-Math.log10(step) - 1e-9));
}

/** Tick label: grouped digits, Unicode minus. */
export function tickText(v: number, list: readonly number[]): string {
	const step = list.length > 1 ? list[1] - list[0] : 1;
	const s = v.toLocaleString('en-US', {
		maximumFractionDigits: tickDigits(step),
		minimumFractionDigits: 0
	});
	return s.replace('-', '−');
}

/** Bounds of the points with `pad` (a share of the span) around them; one point or a line gets a unit box. */
export function dataBounds(points: readonly (readonly number[])[], pad = 0.06): Bounds {
	if (!points.length) return { x0: 0, x1: 1, y0: 0, y1: 1 };
	let x0 = Infinity;
	let x1 = -Infinity;
	let y0 = Infinity;
	let y1 = -Infinity;
	for (const p of points) {
		x0 = Math.min(x0, p[0]);
		x1 = Math.max(x1, p[0]);
		y0 = Math.min(y0, p[1]);
		y1 = Math.max(y1, p[1]);
	}
	const widen = (lo: number, hi: number): [number, number] => {
		const span = hi - lo;
		if (span < 1e-12) {
			const half = Math.max(0.5, Math.abs(lo) * 0.1);
			return [lo - half, hi + half];
		}
		return [lo - span * pad, hi + span * pad];
	};
	[x0, x1] = widen(x0, x1);
	[y0, y1] = widen(y0, y1);
	return { x0, x1, y0, y1 };
}

export interface FrameOptions {
	width?: number;
	/** The same data units per pixel on both axes (circles stay round). */
	equal?: boolean;
	/** Plot-area height limits as a share of the plot-area width (equal scale only). */
	minRatio?: number;
	maxRatio?: number;
	/** Plot-area height for unequal scales. */
	height?: number;
	margin?: Partial<Margin>;
}

/**
 * The frame for the bounds. With `equal`, the plot-area height follows the
 * data (clamped to [minRatio, maxRatio] × width) and the other axis is
 * widened to keep one scale.
 */
export function plotFrame(bounds: Bounds, options: FrameOptions = {}): Frame {
	const width = options.width ?? 560;
	const margin: Margin = { left: 46, right: 14, top: 12, bottom: 38, ...options.margin };
	const pw = width - margin.left - margin.right;
	let { x0, x1, y0, y1 } = bounds;
	let ph: number;
	if (options.equal) {
		const minR = options.minRatio ?? 0.3;
		const maxR = options.maxRatio ?? 1;
		const xr = x1 - x0;
		const yr = y1 - y0;
		ph = (pw * yr) / xr;
		if (ph > pw * maxR) {
			ph = pw * maxR;
			const need = (yr * pw) / ph;
			const mid = (x0 + x1) / 2;
			x0 = mid - need / 2;
			x1 = mid + need / 2;
		} else if (ph < pw * minR) {
			ph = pw * minR;
			const need = (xr * ph) / pw;
			const mid = (y0 + y1) / 2;
			y0 = mid - need / 2;
			y1 = mid + need / 2;
		}
	} else ph = options.height ?? pw * 0.75;
	const height = Math.round(ph + margin.top + margin.bottom);
	ph = height - margin.top - margin.bottom;
	const kx = pw / (x1 - x0);
	const ky = ph / (y1 - y0);
	const sx = (v: number) => margin.left + (v - x0) * kx;
	const sy = (v: number) => margin.top + ph - (v - y0) * ky;
	const xCount = Math.max(2, Math.round(pw / 90));
	const yCount = Math.max(2, Math.round(ph / 60));
	return {
		x0,
		x1,
		y0,
		y1,
		width,
		height,
		margin,
		sx,
		sy,
		ux: 1 / kx,
		uy: 1 / ky,
		xTicks: ticks(x0, x1, xCount),
		yTicks: ticks(y0, y1, yCount)
	};
}

/** How the scatter plot draws one point. */
export interface PointStyle {
	/** CSS color of the marker; null draws it hollow in the text color. */
	color: string | null;
	shape: number;
	/** Radius in px (default 4.5). */
	r?: number;
	/** Dimmed. */
	faded?: boolean;
	/** Drawn as an × (noise). */
	cross?: boolean;
	/** CSS color of an extra ring around the marker. */
	ring?: string | null;
	/** Drawn as an outline in `color` (filled with the background). */
	hollow?: boolean;
}

export const SHAPES = 6;

/** Marker path centered at (x, y): circle, square, diamond, up-triangle, down-triangle, hexagon. */
export function markerPath(shape: number, x: number, y: number, r: number): string {
	const f = (v: number) => Math.round(v * 100) / 100;
	switch (((shape % SHAPES) + SHAPES) % SHAPES) {
		case 0:
			return `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
		case 1: {
			const s = r * 0.88;
			return `M${f(x - s)} ${f(y - s)}h${f(2 * s)}v${f(2 * s)}h${f(-2 * s)}Z`;
		}
		case 2: {
			const s = r * 1.25;
			return `M${f(x)} ${f(y - s)}L${f(x + s)} ${f(y)}L${f(x)} ${f(y + s)}L${f(x - s)} ${f(y)}Z`;
		}
		case 3:
			return `M${f(x)} ${f(y - r * 1.2)}L${f(x + r * 1.1)} ${f(y + r * 0.8)}L${f(x - r * 1.1)} ${f(y + r * 0.8)}Z`;
		case 4:
			return `M${f(x)} ${f(y + r * 1.2)}L${f(x + r * 1.1)} ${f(y - r * 0.8)}L${f(x - r * 1.1)} ${f(y - r * 0.8)}Z`;
		default: {
			const pts = Array.from({ length: 6 }, (_, i) => {
				const a = (Math.PI / 3) * i;
				return `${f(x + r * 1.05 * Math.cos(a))} ${f(y + r * 1.05 * Math.sin(a))}`;
			});
			return `M${pts.join('L')}Z`;
		}
	}
}

/** A "+" (the slides' centroid marker) centered at (x, y) with arm length r. */
export function crossPath(x: number, y: number, r: number): string {
	const f = (v: number) => Math.round(v * 100) / 100;
	return `M${f(x - r)} ${f(y)}H${f(x + r)}M${f(x)} ${f(y - r)}V${f(y + r)}`;
}

/** An "×" centered at (x, y). */
export function xPath(x: number, y: number, r: number): string {
	const f = (v: number) => Math.round(v * 100) / 100;
	return `M${f(x - r)} ${f(y - r)}L${f(x + r)} ${f(y + r)}M${f(x - r)} ${f(y + r)}L${f(x + r)} ${f(y - r)}`;
}

/** The palette token of cluster j (`--tok-0` … `--tok-5`). */
export function clusterColor(j: number): string {
	return `var(--tok-${((j % 6) + 6) % 6})`;
}

export function clusterSoft(j: number): string {
	return `var(--tok-${((j % 6) + 6) % 6}-soft)`;
}

/** The marker shape of cluster j: shapes cycle with the colors, offset after six clusters. */
export function clusterShape(j: number): number {
	return (j + Math.floor(j / 6)) % SHAPES;
}

/** The index of the point nearest to (x, y) in pixels within `radius`, or null. */
export function nearestPoint(
	points: readonly (readonly number[])[],
	frame: Pick<Frame, 'sx' | 'sy'>,
	x: number,
	y: number,
	radius = 14
): number | null {
	let best: number | null = null;
	let bestD = radius * radius;
	points.forEach((p, i) => {
		const dx = frame.sx(p[0]) - x;
		const dy = frame.sy(p[1]) - y;
		const d = dx * dx + dy * dy;
		if (d <= bestD) {
			best = i;
			bestD = d;
		}
	});
	return best;
}
