/**
 * Geometry for the point plots (a copy of the classifiers tool’s plot.ts:
 * tools do not import each other’s folders): a frame with round ticks, data-to-pixel
 * scales, class colors and marker shapes, decision regions merged into runs,
 * the query star, and the circle (an ellipse when the axes differ in scale)
 * through the k-th neighbor.
 */
import { niceBounds, type Bounds, type RegionGrid } from '$lib/theory/learning';

export const PLOT_WIDTH = 600;
export const MARGIN = { left: 52, right: 16, top: 14, bottom: 44 };

export interface PlotFrame {
	width: number;
	height: number;
	/** Data bounds of the plot area. */
	bounds: Bounds;
	xTicks: number[];
	yTicks: number[];
	/** Pixel box of the plot area. */
	inner: { left: number; right: number; top: number; bottom: number };
}

/**
 * A frame around `data` (widened to round ticks). The height follows the
 * data's aspect ratio so equal distances look equal, within 0.55–0.95 of the
 * width.
 */
export function plotFrame(data: Bounds, width = PLOT_WIDTH, pad = 0.06): PlotFrame {
	const { bounds, xTicks, yTicks } = niceBounds(data, pad, 6);
	const innerW = width - MARGIN.left - MARGIN.right;
	const ratio = (bounds.y1 - bounds.y0) / Math.max(1e-12, bounds.x1 - bounds.x0);
	const innerH = Math.round(innerW * Math.max(0.55, Math.min(0.95, ratio)));
	const height = innerH + MARGIN.top + MARGIN.bottom;
	return {
		width,
		height,
		bounds,
		xTicks,
		yTicks,
		inner: {
			left: MARGIN.left,
			right: width - MARGIN.right,
			top: MARGIN.top,
			bottom: MARGIN.top + innerH
		}
	};
}

export const sx = (f: PlotFrame, x: number): number =>
	f.inner.left + ((x - f.bounds.x0) / (f.bounds.x1 - f.bounds.x0)) * (f.inner.right - f.inner.left);

export const sy = (f: PlotFrame, y: number): number =>
	f.inner.bottom -
	((y - f.bounds.y0) / (f.bounds.y1 - f.bounds.y0)) * (f.inner.bottom - f.inner.top);

/** Data coordinates of a pixel position (inverse of sx, sy). */
export function toData(f: PlotFrame, px: number, py: number): { x: number; y: number } {
	return {
		x:
			f.bounds.x0 +
			((px - f.inner.left) / (f.inner.right - f.inner.left)) * (f.bounds.x1 - f.bounds.x0),
		y:
			f.bounds.y0 +
			((f.inner.bottom - py) / (f.inner.bottom - f.inner.top)) * (f.bounds.y1 - f.bounds.y0)
	};
}

/** Pixel radii of a data-space circle of radius r. */
export function ellipseRadii(f: PlotFrame, r: number): { rx: number; ry: number } {
	return {
		rx: (r / (f.bounds.x1 - f.bounds.x0)) * (f.inner.right - f.inner.left),
		ry: (r / (f.bounds.y1 - f.bounds.y0)) * (f.inner.bottom - f.inner.top)
	};
}

export type MarkerShape = 'square' | 'circle' | 'triangle' | 'diamond' | 'triangle-down' | 'cross';
export const SHAPES: readonly MarkerShape[] = [
	'square',
	'circle',
	'triangle',
	'diamond',
	'triangle-down',
	'cross'
];

/** Marker shape of class i: squares for the first class and circles for the second, as on slide 16. */
export const classShape = (i: number): MarkerShape => SHAPES[((i % 6) + 6) % 6];

/** Palette order: blue, orange, green, purple, magenta, olive. */
const TOKEN_ORDER = [0, 2, 1, 3, 4, 5];
const COLOR_WORDS: Record<string, string> = {
	blue: 'var(--tok-0)',
	green: 'var(--tok-1)',
	orange: 'var(--tok-2)',
	purple: 'var(--tok-3)',
	red: 'var(--tok-4)',
	black: 'var(--text)'
};

/** CSS color of a class: a color word names its color ("red"), otherwise the palette by index. */
export function classColor(name: string, index: number): string {
	return (
		COLOR_WORDS[name.trim().toLowerCase()] ?? `var(--tok-${TOKEN_ORDER[((index % 6) + 6) % 6]})`
	);
}

/** SVG path of a marker of the given size (about `size` px across) centered at (x, y). */
export function markerPath(shape: MarkerShape, x: number, y: number, size: number): string {
	const r = size / 2;
	const f = (n: number) => Math.round(n * 100) / 100;
	switch (shape) {
		case 'square': {
			const s = r * 0.88;
			return `M${f(x - s)} ${f(y - s)}h${f(2 * s)}v${f(2 * s)}h${f(-2 * s)}Z`;
		}
		case 'circle':
			return `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
		case 'triangle':
			return `M${f(x)} ${f(y - r * 1.1)}L${f(x + r * 1.05)} ${f(y + r * 0.8)}L${f(x - r * 1.05)} ${f(y + r * 0.8)}Z`;
		case 'triangle-down':
			return `M${f(x)} ${f(y + r * 1.1)}L${f(x + r * 1.05)} ${f(y - r * 0.8)}L${f(x - r * 1.05)} ${f(y - r * 0.8)}Z`;
		case 'diamond':
			return `M${f(x)} ${f(y - r * 1.2)}L${f(x + r * 1.2)} ${f(y)}L${f(x)} ${f(y + r * 1.2)}L${f(x - r * 1.2)} ${f(y)}Z`;
		case 'cross': {
			const a = r * 0.38;
			const b = r * 1.05;
			return `M${f(x - a)} ${f(y - b)}h${f(2 * a)}v${f(b - a)}h${f(b - a)}v${f(2 * a)}h${f(a - b)}v${f(b - a)}h${f(-2 * a)}v${f(a - b)}h${f(a - b)}v${f(-2 * a)}h${f(b - a)}Z`;
		}
	}
}

/** A five-pointed star (the slide 16 test example) of outer radius r. */
export function starPath(x: number, y: number, r: number): string {
	const pts: string[] = [];
	for (let i = 0; i < 10; i++) {
		const a = -Math.PI / 2 + (i * Math.PI) / 5;
		const rr = i % 2 === 0 ? r : r * 0.45;
		pts.push(
			`${Math.round((x + rr * Math.cos(a)) * 100) / 100} ${Math.round((y + rr * Math.sin(a)) * 100) / 100}`
		);
	}
	return `M${pts.join('L')}Z`;
}

export interface RegionRun {
	/** Pixel rectangle. */
	x: number;
	y: number;
	width: number;
	height: number;
	/** Class index, −1 for a tie. */
	cls: number;
}

/** A region grid as pixel rectangles, merging equal neighbors along each row. */
export function regionRuns(f: PlotFrame, grid: RegionGrid): RegionRun[] {
	const runs: RegionRun[] = [];
	const cw = (f.inner.right - f.inner.left) / grid.cols;
	const ch = (f.inner.bottom - f.inner.top) / grid.rows;
	for (let row = 0; row < grid.rows; row++) {
		let start = 0;
		for (let col = 1; col <= grid.cols; col++) {
			const prev = grid.cells[row * grid.cols + col - 1];
			if (col < grid.cols && grid.cells[row * grid.cols + col] === prev) continue;
			runs.push({
				x: f.inner.left + start * cw,
				y: f.inner.top + row * ch,
				width: (col - start) * cw,
				height: ch,
				cls: prev
			});
			start = col;
		}
	}
	return runs;
}

/** Grid size for decision regions: about `cell` px per cell. */
export function regionResolution(f: PlotFrame, cell = 6): { cols: number; rows: number } {
	return {
		cols: Math.max(1, Math.round((f.inner.right - f.inner.left) / cell)),
		rows: Math.max(1, Math.round((f.inner.bottom - f.inner.top) / cell))
	};
}

/**
 * The polygon of the plot area on the positive side of w · x + b = 0, in
 * pixels (empty when none of it is positive).
 */
export function halfPlane(
	f: PlotFrame,
	m: { w: [number, number]; b: number }
): { x: number; y: number }[] {
	const { x0, x1, y0, y1 } = f.bounds;
	const corners = [
		{ x: x0, y: y0 },
		{ x: x1, y: y0 },
		{ x: x1, y: y1 },
		{ x: x0, y: y1 }
	];
	const score = (p: { x: number; y: number }) => m.w[0] * p.x + m.w[1] * p.y + m.b;
	const out: { x: number; y: number }[] = [];
	for (let i = 0; i < 4; i++) {
		const a = corners[i];
		const b = corners[(i + 1) % 4];
		const sa = score(a);
		const sb = score(b);
		if (sa > 0) out.push(a);
		if (sa > 0 !== sb > 0 && sa !== sb) {
			const t = sa / (sa - sb);
			out.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
		}
	}
	return out.map((p) => ({ x: sx(f, p.x), y: sy(f, p.y) }));
}

/** A number for an axis tick: up to three decimals. */
export function tickLabel(v: number): string {
	const r = Math.round(v * 1000) / 1000;
	return (Object.is(r, -0) ? 0 : r).toString().replace('-', '−');
}
