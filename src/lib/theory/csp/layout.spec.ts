import { describe, expect, it } from 'vitest';
import {
	AUSTRALIA_MAP,
	graphLayout,
	linkBend,
	linkCrosses,
	linkPoint,
	networkLayout,
	normalize
} from './layout';
import { AUSTRALIA_TEXT, K4_TEXT, SCHEDULING_TEXT, TREE_TEXT } from './problems';
import { parseCspText } from './text';
import type { Csp } from './types';

const parse = (text: string): Csp => parseCspText(text).csp!;

describe('the map of Australia', () => {
	it('has the seven regions in the slide 4 order, inside the drawing', () => {
		expect(AUSTRALIA_MAP.regions.map((r) => r.name)).toEqual([
			'WA',
			'NT',
			'Q',
			'NSW',
			'V',
			'SA',
			'T'
		]);
		for (const r of AUSTRALIA_MAP.regions) {
			expect(r.path).toMatch(/^M[\d.]+,[\d.]+(L[\d.]+,[\d.]+)+Z$/);
			expect(r.label.x).toBeGreaterThan(0);
			expect(r.label.x).toBeLessThan(AUSTRALIA_MAP.width);
			expect(r.label.y).toBeGreaterThan(0);
			expect(r.label.y).toBeLessThan(AUSTRALIA_MAP.height);
		}
		expect(AUSTRALIA_MAP.regions[5].title).toBe('South Australia');
	});
});

describe('graphLayout', () => {
	it('uses the slide drawings when the names match', () => {
		const pts = graphLayout(parse(AUSTRALIA_TEXT), 100);
		const [wa, nt, , , , sa] = pts;
		// WA left of NT, SA below NT (slide 48).
		expect(wa.x).toBeLessThan(nt.x);
		expect(sa.y).toBeGreaterThan(nt.y);
		expect(Math.min(...pts.map((p) => p.x))).toBe(0);
		const k4 = graphLayout(parse(K4_TEXT), 100);
		expect(k4[1].y).toBe(0); // B at the top (slide 42)
		expect(graphLayout(parse(TREE_TEXT))).toHaveLength(6);
	});

	it('puts other CSPs on a circle, the closest pair `spacing` apart', () => {
		const pts = graphLayout(parse('P, R, S, U in {1}'), 100);
		const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
		expect(d).toBeCloseTo(100, 0);
		expect(graphLayout(parse('P in {1}'))).toEqual([{ x: 0, y: 0 }]);
		expect(normalize([{ x: 5, y: 5 }], 10)).toEqual([{ x: 0, y: 0 }]);
	});
});

describe('networkLayout', () => {
	it('places the slide 10 constraint nodes', () => {
		const csp = parse(SCHEDULING_TEXT);
		const net = networkLayout(csp, { unary: false });
		expect(net.constraints[0]).toBeNull(); // B ≠ 3 is left out
		const ab = net.constraints[2]!; // A ≠ B, top center
		const [a, b] = [net.variables[0], net.variables[1]];
		expect(ab.x).toBeGreaterThan(a.x);
		expect(ab.x).toBeLessThan(b.x);
		expect(ab.y).toBeLessThan(a.y);
		expect(networkLayout(csp).constraints[0]).not.toBeNull();
	});

	it('spreads constraints on the same pair and centers n-ary ones', () => {
		const csp = parse('P, R, S in 1..3\nP < R\nP != R\nP + R = S\nP != 2');
		const net = networkLayout(csp, { spacing: 100 });
		const [c1, c2, c3, c4] = net.constraints as { x: number; y: number }[];
		expect(Math.hypot(c1.x - c2.x, c1.y - c2.y)).toBeGreaterThan(10);
		const cx = (net.variables[0].x + net.variables[1].x + net.variables[2].x) / 3;
		expect(c3.x).toBeCloseTo(cx, 0);
		expect(c4).not.toBeNull();
	});
});

describe('links around nodes', () => {
	const from = { x: 0, y: 0 };
	const to = { x: 100, y: 0 };
	const box = { x: 50, y: 0, w: 20, h: 20 };

	it('samples straight and curved links', () => {
		expect(linkPoint(from, to, null, 0.5)).toEqual({ x: 50, y: 0 });
		expect(linkPoint(from, to, { x: 50, y: 40 }, 0.5)).toEqual({ x: 50, y: 20 });
		expect(linkCrosses(from, to, null, [box])).toBe(true);
		expect(linkCrosses(from, to, null, [{ ...box, y: 30 }])).toBe(false);
	});

	it('bends a link around a node in its way, away from the center first', () => {
		expect(linkBend(from, to, [], { x: 50, y: 50 })).toBeNull();
		const c = linkBend(from, to, [box], { x: 50, y: 50 })!;
		expect(c.y).toBeLessThan(0);
		expect(linkCrosses(from, to, c, [box])).toBe(false);
		expect(linkBend(from, to, [box], { x: 50, y: -50 })!.y).toBeGreaterThan(0);
	});

	it('curves the outer arcs of slide 10 around the nodes they would cross', () => {
		const csp = parse(SCHEDULING_TEXT);
		const l = networkLayout(csp, { unary: false });
		const id = (label: string) => csp.constraints.find((c) => c.label === label)!.id;
		const v = (name: string) => csp.variables.findIndex((x) => x.name === name);
		const boxes = csp.constraints
			.filter((c) => c.scope.length === 2 && c.label !== 'E < A')
			.map((c) => ({ ...l.constraints[c.id]!, w: 60, h: 30 }));
		// A to E < A passes A = D on a straight line (the slide draws it as an outer curve).
		expect(
			linkBend(l.variables[v('A')], l.constraints[id('E < A')]!, boxes, { x: 0, y: 0 })
		).not.toBeNull();
		const others = boxes.filter((b) => b.x !== l.constraints[id('A = D')]!.x);
		expect(
			linkBend(l.variables[v('A')], l.constraints[id('A = D')]!, others, { x: 0, y: 0 })
		).toBeNull();
	});
});
