import { describe, expect, it } from 'vitest';
import { seededRandom } from '$lib/theory/games';
import { parseNetwork, topologicalOrder } from '$lib/theory/probability';
import { adjacent, between, networkText, randomNetwork, shuffled } from './random-network';

const OPTIONS = { minNodes: 4, maxNodes: 6, minExtra: 0, maxExtra: 2, maxParents: 3 };

/** Connected when every node is reached from the first along arcs in either direction. */
function connected(nodes: { name: string; parents: string[] }[]): boolean {
	const seen = new Set([nodes[0].name]);
	let grew = true;
	while (grew) {
		grew = false;
		for (const n of nodes)
			for (const p of n.parents)
				if (seen.has(n.name) !== seen.has(p)) {
					seen.add(n.name);
					seen.add(p);
					grew = true;
				}
	}
	return seen.size === nodes.length;
}

describe('randomNetwork', () => {
	it('is reproducible from the seed', () => {
		const a = randomNetwork(seededRandom(5), OPTIONS);
		const b = randomNetwork(seededRandom(5), OPTIONS);
		expect(a).toEqual(b);
	});

	it('gives connected acyclic networks in topological order within the limits', () => {
		for (let seed = 1; seed <= 200; seed++) {
			const net = randomNetwork(seededRandom(seed), OPTIONS);
			const n = net.nodes.length;
			expect(n).toBeGreaterThanOrEqual(4);
			expect(n).toBeLessThanOrEqual(6);
			const arcs = net.nodes.reduce((s, x) => s + x.parents.length, 0);
			expect(arcs).toBeGreaterThanOrEqual(n - 1);
			expect(arcs).toBeLessThanOrEqual(n + 1);
			expect(Math.max(...net.nodes.map((x) => x.parents.length))).toBeLessThanOrEqual(3);
			expect(connected(net.nodes)).toBe(true);
			// Parents come before children, so the listed order is a topological order.
			expect(topologicalOrder(net)).toEqual(net.nodes.map((x) => x.name));
			// The text parses back to the same structure (no cycles).
			const parsed = parseNetwork(networkText(net)).net!;
			expect(parsed.nodes.map((x) => [x.name, x.parents])).toEqual(
				net.nodes.map((x) => [x.name, x.parents])
			);
		}
	});

	it('shuffles the letters over the positions', () => {
		const firsts = new Set(
			Array.from(
				{ length: 40 },
				(_, i) => randomNetwork(seededRandom(i + 1), OPTIONS).nodes[0].name
			)
		);
		expect(firsts.size).toBeGreaterThan(3);
	});
});

describe('helpers', () => {
	it('draws whole numbers in range and shuffles without losing items', () => {
		const rand = seededRandom(1);
		for (let i = 0; i < 100; i++) {
			const v = between(rand, 2, 4);
			expect([2, 3, 4]).toContain(v);
		}
		expect(shuffled(rand, [1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
	});

	it('tells whether two nodes share an arc', () => {
		const net = parseNetwork('A\nB | A\nC | B\n').net!;
		expect(adjacent(net, 'A', 'B')).toBe(true);
		expect(adjacent(net, 'B', 'A')).toBe(true);
		expect(adjacent(net, 'A', 'C')).toBe(false);
	});
});
