import { describe, expect, it } from 'vitest';
import { BURGLARY_NET, CAR_NET, MJABE_NET, parseNetwork } from '$lib/theory/probability';
import {
	ellipseEdge,
	labelLines,
	layoutNetwork,
	lineOffset,
	networkPositions,
	networkScene,
	nodeSize
} from './scene';

const net = (t: string) => parseNetwork(t).net!;

describe('layout', () => {
	it('puts parents above children and centers rows', () => {
		const n = net(
			'Burglary\nEarthquake\nAlarm | Burglary, Earthquake\nJohnCalls | Alarm\nMaryCalls | Alarm'
		);
		const p = layoutNetwork(n);
		expect(p.get('Burglary')).toEqual({ x: -0.5, y: 0 });
		expect(p.get('Earthquake')).toEqual({ x: 0.5, y: 0 });
		expect(p.get('Alarm')).toEqual({ x: 0.5, y: 1 });
		expect([p.get('JohnCalls')!.y, p.get('MaryCalls')!.y]).toEqual([2, 2]);
	});

	it('zigzags single-node rows and orders rows by the parents', () => {
		const chain = layoutNetwork(net('M\nJ | M\nA | M, J\nB | A\nE | A, B'));
		expect(['M', 'J', 'A', 'B', 'E'].map((n) => chain.get(n))).toEqual([
			{ x: 0, y: 0 },
			{ x: 0.5, y: 1 },
			{ x: 0, y: 2 },
			{ x: 0.5, y: 3 },
			{ x: 0, y: 4 }
		]);
		const crossed = layoutNetwork(net('A\nB\nC | B\nD | A'));
		expect(crossed.get('D')!.x).toBeLessThan(crossed.get('C')!.x);
	});

	it('uses the text positions when every node has one', () => {
		expect(networkPositions(net(BURGLARY_NET)).get('Alarm')).toEqual({ x: 1.1, y: 1 });
		expect(networkPositions(net('A\nB | A\nat: A 3 3')).get('A')).toEqual({ x: 0, y: 0 });
	});
});

describe('labels and geometry', () => {
	it('wraps long names onto two balanced lines', () => {
		expect(labelLines('Alarm')).toEqual(['Alarm']);
		expect(labelLines('alternator broken')).toEqual(['alternator', 'broken']);
		expect(labelLines("car won't start")).toEqual(["car won't", 'start']);
		expect(labelLines('JohnCallsSoLong')).toEqual(['JohnCallsSoLong']);
		expect(nodeSize(['a']).rx).toBe(26);
		expect(nodeSize(['ab', 'cd']).ry).toBe(24);
		expect(lineOffset(0, 1)).toBe(4.5);
		expect(lineOffset(0, 2)).toBe(-3);
	});

	it('meets the ellipse edge', () => {
		const n = { name: 'n', cx: 0, cy: 0, rx: 40, ry: 20, lines: ['n'] };
		expect(ellipseEdge(n, 1, 0)).toEqual({ x: 40, y: 0 });
		expect(ellipseEdge(n, 0, -5)).toEqual({ x: 0, y: -20 });
		const p = ellipseEdge(n, 3, 4, 2);
		expect((p.x / 40) ** 2 + (p.y / 20) ** 2).toBeGreaterThan(1);
	});
});

describe('networkScene', () => {
	it('draws every node and arc inside the canvas', () => {
		for (const t of [BURGLARY_NET, CAR_NET, MJABE_NET]) {
			const n = net(t);
			const s = networkScene(n, networkPositions(n));
			expect(s.nodes).toHaveLength(n.nodes.length);
			expect(s.edges).toHaveLength(n.nodes.reduce((k, x) => k + x.parents.length, 0));
			for (const node of s.nodes) {
				expect(node.cx - node.rx).toBeGreaterThanOrEqual(0);
				expect(node.cy - node.ry).toBeGreaterThanOrEqual(0);
				expect(node.cx + node.rx).toBeLessThanOrEqual(s.width);
				expect(node.cy + node.ry).toBeLessThanOrEqual(s.height);
			}
			// Nodes of a row do not overlap.
			for (const a of s.nodes)
				for (const b of s.nodes)
					if (a !== b && Math.abs(a.cy - b.cy) < 1)
						expect(Math.abs(a.cx - b.cx)).toBeGreaterThanOrEqual(a.rx + b.rx);
		}
		const b = networkScene(net(BURGLARY_NET), networkPositions(net(BURGLARY_NET)));
		const e = b.edges.find((x) => x.from === 'Alarm' && x.to === 'JohnCalls')!;
		expect(e.y2).toBeGreaterThan(e.y1);
	});
});
