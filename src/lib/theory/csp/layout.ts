/**
 * Where to draw a CSP: a schematic map of Australia (regions of slide 4),
 * positions of the constraint graphs drawn on the slides (Constraint
 * Satisfaction Problems slides 42, 43, 48; CSPs and Arc Consistency slide
 * 10), and a generic layout for other CSPs. Coordinates are drawing units;
 * the components scale them.
 */
import type { Csp } from './types';

export interface Point {
	x: number;
	y: number;
}

// ---------------------------------------------------------------------------
// The map of Australia (schematic outlines, longitude/latitude)
// ---------------------------------------------------------------------------

type LonLat = readonly [number, number];

const REGIONS: Record<string, readonly LonLat[]> = {
	WA: [
		[129, -14.9],
		[127.8, -14.3],
		[126.2, -13.9],
		[124.4, -15.6],
		[123.5, -17],
		[122.2, -17.9],
		[121.1, -19.5],
		[119, -20],
		[117, -20.6],
		[114.6, -21.8],
		[113.6, -23],
		[113.8, -24.5],
		[113.3, -26],
		[114.1, -27.7],
		[114.9, -29.5],
		[115.7, -31.8],
		[115.6, -33.4],
		[115, -33.6],
		[115.2, -34.3],
		[116.6, -35],
		[117.9, -35.1],
		[119.9, -33.9],
		[121.9, -33.8],
		[123.6, -33.9],
		[124.9, -32.9],
		[126.2, -32.3],
		[128, -31.7],
		[129, -31.7],
		[129, -26]
	],
	NT: [
		[129, -14.9],
		[129, -26],
		[138, -26],
		[138, -16.5],
		[137, -15.9],
		[135.5, -15],
		[135.4, -14.2],
		[135.9, -13.3],
		[136.6, -12.2],
		[135.9, -11.9],
		[134.4, -12],
		[132.6, -11.5],
		[131.2, -12.2],
		[130.1, -12.9],
		[129.6, -13.6],
		[129.4, -14.6]
	],
	Q: [
		[138, -26],
		[141, -26],
		[141, -29],
		[148.9, -29],
		[151.3, -28.9],
		[153.5, -28.2],
		[153.1, -27],
		[152.9, -25.3],
		[151.4, -23.9],
		[150.8, -22.6],
		[149.4, -21.5],
		[148.7, -20.2],
		[146.3, -18.9],
		[146, -17.5],
		[145.4, -16.4],
		[145.3, -15],
		[144.6, -14.3],
		[143.6, -14],
		[143.4, -12.5],
		[142.5, -10.7],
		[141.9, -11.9],
		[141.6, -12.9],
		[141.5, -14.8],
		[141.4, -16.4],
		[140.6, -17.6],
		[139.4, -17.4],
		[138, -16.5]
	],
	NSW: [
		[141, -29],
		[148.9, -29],
		[151.3, -28.9],
		[153.5, -28.2],
		[153, -30.5],
		[152.5, -32.4],
		[151.3, -33.9],
		[150.8, -34.8],
		[150.1, -36.2],
		[149.98, -37.5],
		[148.2, -36.8],
		[147, -36.1],
		[145, -35.9],
		[143.4, -35.2],
		[141, -34]
	],
	V: [
		[141, -34],
		[143.4, -35.2],
		[145, -35.9],
		[147, -36.1],
		[148.2, -36.8],
		[149.98, -37.5],
		[148.3, -37.8],
		[147, -38.3],
		[146.3, -39.1],
		[145.5, -38.6],
		[144.9, -38.1],
		[144.6, -38.3],
		[143.6, -38.8],
		[142.2, -38.4],
		[141, -38.05]
	],
	SA: [
		[129, -26],
		[138, -26],
		[141, -26],
		[141, -29],
		[141, -34],
		[141, -38.05],
		[140, -37.5],
		[139.6, -36.8],
		[139.3, -35.9],
		[138.5, -35.6],
		[138.5, -34.8],
		[138.1, -33.9],
		[137.8, -33.1],
		[137.5, -33.8],
		[137.4, -34.7],
		[136.9, -35.2],
		[136, -34.8],
		[135.6, -34.9],
		[135.2, -34.4],
		[134.2, -32.9],
		[133.2, -32.2],
		[131.5, -31.5],
		[129, -31.7]
	],
	T: [
		[144.6, -40.7],
		[146, -41.1],
		[148.3, -40.9],
		[148.3, -42.1],
		[147.9, -43.2],
		[146.9, -43.6],
		[146, -43.5],
		[145.2, -42.2]
	]
};

const LABELS: Record<string, LonLat> = {
	WA: [121.5, -25.5],
	NT: [133.5, -20],
	Q: [144.8, -22.5],
	SA: [135, -29.3],
	NSW: [146.8, -32.4],
	V: [144.6, -37.2],
	T: [146.6, -42.2]
};

const project = ([lon, lat]: LonLat): Point => ({
	x: Math.round((lon - 112) * 8.9 * 10) / 10,
	y: Math.round((-lat - 9.5) * 10 * 10) / 10
});

export interface MapRegion {
	/** The variable: WA, NT, Q, NSW, V, SA, T. */
	name: string;
	/** Full name of the region (slide 4). */
	title: string;
	/** SVG path data. */
	path: string;
	label: Point;
}

const TITLES: Record<string, string> = {
	WA: 'Western Australia',
	NT: 'Northern Territory',
	Q: 'Queensland',
	SA: 'South Australia',
	NSW: 'New South Wales',
	V: 'Victoria',
	T: 'Tasmania'
};

/** The seven regions of slide 4 in the slide's variable order, as SVG paths. */
export const AUSTRALIA_MAP: { width: number; height: number; regions: MapRegion[] } = {
	width: 380,
	height: 350,
	regions: ['WA', 'NT', 'Q', 'NSW', 'V', 'SA', 'T'].map((name) => {
		const pts = REGIONS[name].map(project);
		return {
			name,
			title: TITLES[name],
			path: `M${pts.map((p) => `${p.x},${p.y}`).join('L')}Z`,
			label: project(LABELS[name])
		};
	})
};

// ---------------------------------------------------------------------------
// Constraint graph positions
// ---------------------------------------------------------------------------

/** Known drawings, matched by the set of variable names. */
const KNOWN: { names: string[]; points: Record<string, Point> }[] = [
	{
		// Constraint Satisfaction Problems, slide 48.
		names: ['WA', 'NT', 'Q', 'NSW', 'V', 'SA', 'T'],
		points: {
			WA: { x: 240, y: 345 },
			NT: { x: 417, y: 265 },
			Q: { x: 592, y: 298 },
			SA: { x: 427, y: 413 },
			NSW: { x: 638, y: 413 },
			V: { x: 568, y: 494 },
			T: { x: 580, y: 598 }
		}
	},
	{
		// CSPs and Arc Consistency, slide 10.
		names: ['A', 'B', 'C', 'D', 'E'],
		points: {
			A: { x: 415, y: 252 },
			B: { x: 1085, y: 252 },
			D: { x: 415, y: 652 },
			C: { x: 1085, y: 652 },
			E: { x: 750, y: 988 }
		}
	},
	{
		// Constraint Satisfaction Problems, slide 42.
		names: ['A', 'B', 'C', 'D'],
		points: {
			A: { x: 855, y: 568 },
			B: { x: 1068, y: 355 },
			D: { x: 1280, y: 568 },
			C: { x: 1068, y: 770 }
		}
	},
	{
		// The crossword of CSPs and Arc Consistency, slide 17: crossing slots side by side.
		names: ['1A', '1D', '2D', '3A', '4A'],
		points: {
			'1A': { x: 0, y: 0 },
			'2D': { x: 100, y: 0 },
			'4A': { x: 200, y: 0 },
			'1D': { x: 0, y: 100 },
			'3A': { x: 100, y: 100 }
		}
	},
	{
		// Constraint Satisfaction Problems, slides 43–46.
		names: ['A', 'B', 'C', 'D', 'E', 'F'],
		points: {
			A: { x: 118, y: 762 },
			B: { x: 198, y: 822 },
			C: { x: 118, y: 880 },
			D: { x: 308, y: 822 },
			E: { x: 385, y: 762 },
			F: { x: 385, y: 880 }
		}
	}
];

/** Constraint-node positions on slide 10 (CSPs and Arc Consistency), by label. */
const SLIDE_10_CONSTRAINTS: Record<string, Point> = {
	'A ≠ B': { x: 722, y: 190 },
	'A = D': { x: 358, y: 457 },
	'B ≠ D': { x: 801, y: 499 },
	'B ≠ C': { x: 1150, y: 460 },
	'C < D': { x: 763, y: 710 },
	'E < A': { x: 240, y: 672 },
	'E < B': { x: 1270, y: 620 },
	'E < D': { x: 530, y: 850 },
	'E < C': { x: 962, y: 838 }
};

/** Whether the CSP's variables are exactly `names` (in any order). */
function sameNames(csp: Csp, names: readonly string[]): boolean {
	return (
		csp.variables.length === names.length && csp.variables.every((v) => names.includes(v.name))
	);
}

/**
 * Positions for the variables, normalized so the closest pair is `spacing`
 * apart: a slide drawing when the variable names match one, else a circle in
 * variable order (starting at the top, clockwise).
 */
export function graphLayout(csp: Csp, spacing = 120): Point[] {
	const known = KNOWN.find((k) => sameNames(csp, k.names));
	let pts: Point[];
	if (known) pts = csp.variables.map((v) => ({ ...known.points[v.name] }));
	else {
		const n = csp.variables.length;
		if (n === 1) return [{ x: 0, y: 0 }];
		const r = n <= 2 ? 1 : 1;
		pts = csp.variables.map((_, i) => {
			const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
			return { x: r * Math.cos(a), y: r * Math.sin(a) };
		});
	}
	return normalize(pts, spacing);
}

/** Scales points so the closest pair is `spacing` apart, with the top-left at (0, 0). */
export function normalize(pts: Point[], spacing: number): Point[] {
	if (pts.length < 2) return pts.map(() => ({ x: 0, y: 0 }));
	let min = Infinity;
	for (let i = 0; i < pts.length; i++)
		for (let j = i + 1; j < pts.length; j++)
			min = Math.min(min, Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y));
	const k = min > 0 ? spacing / min : 1;
	const x0 = Math.min(...pts.map((p) => p.x));
	const y0 = Math.min(...pts.map((p) => p.y));
	return pts.map((p) => ({ x: round((p.x - x0) * k), y: round((p.y - y0) * k) }));
}

const round = (v: number) => Math.round(v * 10) / 10;

export interface NetworkLayout {
	/** Variable nodes (ovals). */
	variables: Point[];
	/** Constraint nodes (rectangles) by constraint id; null for those not drawn. */
	constraints: (Point | null)[];
}

/**
 * A constraint network (CSPs and Arc Consistency, slide 9): an oval per
 * variable and a rectangle per constraint, joined by an arc to each of its
 * variables. On the slide 10 network the rectangles go where the slide puts
 * them; otherwise a binary constraint sits between its variables (several on
 * the same pair are spread out sideways), a wider one at the middle of its
 * variables, and a unary one beside its variable, away from the center.
 * `unary: false` leaves unary constraints out (as slide 10 does once the
 * network is domain consistent).
 */
export function networkLayout(
	csp: Csp,
	options: { unary?: boolean; spacing?: number } = {}
): NetworkLayout {
	const spacing = options.spacing ?? 170;
	const unary = options.unary ?? true;
	const slide10 = sameNames(csp, ['A', 'B', 'C', 'D', 'E']);
	const raw = slide10
		? csp.variables.map((v) => KNOWN[1].points[v.name])
		: graphLayout(csp, spacing);
	// Scale slide 10 the same way as the variables.
	let scale = 1;
	let x0 = 0;
	let y0 = 0;
	let variables = raw;
	if (slide10) {
		variables = normalize(
			raw.map((p) => ({ ...p })),
			spacing * 1.6
		);
		const dx = raw[1].x - raw[0].x;
		scale = dx ? (variables[1].x - variables[0].x) / dx : 1;
		x0 = raw[0].x - variables[0].x / scale;
		y0 = raw[0].y - variables[0].y / scale;
	}
	const cx = variables.reduce((s, p) => s + p.x, 0) / Math.max(1, variables.length);
	const cy = variables.reduce((s, p) => s + p.y, 0) / Math.max(1, variables.length);
	const pairCount = new Map<string, number>();
	const pairSeen = new Map<string, number>();
	for (const c of csp.constraints)
		if (c.scope.length === 2) {
			const k = [...c.scope].sort((a, b) => a - b).join(',');
			pairCount.set(k, (pairCount.get(k) ?? 0) + 1);
		}
	const unarySeen = new Map<number, number>();
	const constraints = csp.constraints.map((c): Point | null => {
		if (slide10 && SLIDE_10_CONSTRAINTS[c.label]) {
			const p = SLIDE_10_CONSTRAINTS[c.label];
			return { x: round((p.x - x0) * scale), y: round((p.y - y0) * scale) };
		}
		if (c.scope.length === 1) {
			if (!unary) return null;
			const v = variables[c.scope[0]];
			const k = unarySeen.get(c.scope[0]) ?? 0;
			unarySeen.set(c.scope[0], k + 1);
			let dx = v.x - cx;
			let dy = v.y - cy;
			const len = Math.hypot(dx, dy) || 1;
			dx /= len;
			dy /= len;
			const d = spacing * (0.55 + 0.35 * k);
			return { x: round(v.x + dx * d), y: round(v.y + dy * d) };
		}
		if (c.scope.length === 2) {
			const [a, b] = c.scope.map((i) => variables[i]);
			const key = [...c.scope].sort((x, y) => x - y).join(',');
			const total = pairCount.get(key) ?? 1;
			const idx = pairSeen.get(key) ?? 0;
			pairSeen.set(key, idx + 1);
			const mx = (a.x + b.x) / 2;
			const my = (a.y + b.y) / 2;
			if (total === 1) return { x: round(mx), y: round(my) };
			const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
			const nx = -(b.y - a.y) / len;
			const ny = (b.x - a.x) / len;
			const off = (idx - (total - 1) / 2) * spacing * 0.32;
			return { x: round(mx + nx * off), y: round(my + ny * off) };
		}
		const ps = c.scope.map((i) => variables[i]);
		return {
			x: round(ps.reduce((s, p) => s + p.x, 0) / ps.length),
			y: round(ps.reduce((s, p) => s + p.y, 0) / ps.length)
		};
	});
	// Constraint nodes that land on top of each other (wider constraints with
	// the same variables) are moved apart vertically.
	if (!slide10) {
		const placed: Point[] = [];
		for (let i = 0; i < constraints.length; i++) {
			const p = constraints[i];
			if (!p) continue;
			let q = p;
			for (
				let tries = 0;
				tries < 20 &&
				placed.some((o) => Math.abs(o.x - q.x) < spacing * 0.6 && Math.abs(o.y - q.y) < 36);
				tries++
			)
				q = { x: q.x, y: round(q.y + 40) };
			constraints[i] = q;
			placed.push(q);
		}
	}
	return { variables, constraints };
}

// ---------------------------------------------------------------------------
// Links that bend around other nodes
// ---------------------------------------------------------------------------

/** A node's box: center and size. */
export interface Box {
	x: number;
	y: number;
	w: number;
	h: number;
}

/** Points sampled along a link when testing it against the nodes. */
const LINK_SAMPLES = 40;

/** Point `t` (0–1) of the straight link `from`–`to`, or of the quadratic curve with control point `c`. */
export function linkPoint(from: Point, to: Point, c: Point | null, t: number): Point {
	if (!c) return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
	const u = 1 - t;
	return {
		x: u * u * from.x + 2 * u * t * c.x + t * t * to.x,
		y: u * u * from.y + 2 * u * t * c.y + t * t * to.y
	};
}

/** Whether the link (straight, or curved through control point `c`) runs through one of `boxes`. */
export function linkCrosses(
	from: Point,
	to: Point,
	c: Point | null,
	boxes: readonly Box[],
	margin = 4
): boolean {
	for (let k = 1; k < LINK_SAMPLES; k++) {
		const p = linkPoint(from, to, c, k / LINK_SAMPLES);
		if (
			boxes.some(
				(b) => Math.abs(p.x - b.x) < b.w / 2 + margin && Math.abs(p.y - b.y) < b.h / 2 + margin
			)
		)
			return true;
	}
	return false;
}

/**
 * The control point of a curve that takes the link `from`–`to` around the
 * nodes in `boxes` (the nodes it does not join), bending away from `center`
 * first, as slide 10 (CSPs and Arc Consistency) curves its outer arcs. Null
 * when the straight line is clear, or when no curve tried is.
 */
export function linkBend(
	from: Point,
	to: Point,
	boxes: readonly Box[],
	center: Point
): Point | null {
	if (!linkCrosses(from, to, null, boxes)) return null;
	const mx = (from.x + to.x) / 2;
	const my = (from.y + to.y) / 2;
	const len = Math.hypot(to.x - from.x, to.y - from.y) || 1;
	const nx = -(to.y - from.y) / len;
	const ny = (to.x - from.x) / len;
	const away = nx * (mx - center.x) + ny * (my - center.y) >= 0 ? 1 : -1;
	for (const f of [0.15, 0.25, 0.35, 0.5, 0.7])
		for (const side of [away, -away]) {
			const c = { x: round(mx + nx * side * f * len), y: round(my + ny * side * f * len) };
			if (!linkCrosses(from, to, c, boxes)) return c;
		}
	return null;
}
