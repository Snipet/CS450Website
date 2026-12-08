/**
 * Outlines around clusters on the scatter plot (the nested clusters of
 * Clustering, slides 31 and 42): the convex hull of circles of radius `pad`
 * around the points, so single points get a circle and pairs a capsule.
 */

export type Pt = readonly [number, number];

/** Convex hull (monotone chain), counter-clockwise, without repeated points. */
export function convexHull(points: readonly Pt[]): Pt[] {
	const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	if (pts.length <= 2) return pts;
	const cross = (o: Pt, a: Pt, b: Pt) =>
		(a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
	const lower: Pt[] = [];
	for (const p of pts) {
		while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0)
			lower.pop();
		lower.push(p);
	}
	const upper: Pt[] = [];
	for (let i = pts.length - 1; i >= 0; i--) {
		const p = pts[i];
		while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0)
			upper.pop();
		upper.push(p);
	}
	return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/** An SVG path around the points at distance `pad` (circles sampled at 16 directions). */
export function outlinePath(points: readonly Pt[], pad: number): string {
	if (!points.length) return '';
	const ring: Pt[] = [];
	for (const [x, y] of points)
		for (let i = 0; i < 16; i++) {
			const a = (Math.PI / 8) * i;
			ring.push([x + pad * Math.cos(a), y + pad * Math.sin(a)]);
		}
	const hull = convexHull(ring);
	const f = (v: number) => Math.round(v * 10) / 10;
	return `M${hull.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
}
