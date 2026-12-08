import { describe, expect, it } from 'vitest';
import { alongEdge, layoutNetwork } from './diagram';

describe('network layout', () => {
	it('places the slide 9 network with bias nodes', () => {
		const l = layoutNetwork([2, 2, 1], { bias: true, width: 400, spacing: 80, side: 40 });
		expect(l.columns).toEqual([40, 200, 360]);
		expect(l.nodes.map((n) => n.key)).toEqual([
			'0:0',
			'0:1',
			'0:bias',
			'1:0',
			'1:1',
			'1:bias',
			'2:0'
		]);
		expect(l.height).toBe(40 * 2 + 2 * 80);
		expect(l.edges).toHaveLength(9);
		expect(l.edges.filter((e) => e.from === -1)).toHaveLength(3);
		const o = l.nodes.find((n) => n.key === '2:0')!;
		expect(o.y).toBe(l.height / 2);
	});

	it('counts one edge per weight without bias nodes', () => {
		const l = layoutNetwork([3, 4, 4, 1]);
		expect(l.nodes).toHaveLength(12);
		expect(l.edges).toHaveLength(32);
		expect(l.edges[0].key).toBe('1:0>0');
		const single = layoutNetwork([2], { width: 100 });
		expect(single.columns).toEqual([50]);
		expect(single.edges).toEqual([]);
	});

	it('shortens edges to the circles and finds points along them', () => {
		const l = layoutNetwork([1, 1], { width: 200, side: 50, radius: 10 });
		const e = l.edges[0];
		expect(e.x1).toBe(60);
		expect(e.x2).toBe(136);
		expect(alongEdge(e, 0.5)).toEqual({ x: 98, y: e.y1 });
	});
});
