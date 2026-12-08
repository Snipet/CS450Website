import { describe, expect, it } from 'vitest';
import { BURGLARY_NET, CAR_NET } from './builtins';
import { constructNetwork, isNodeOrdering } from './construction';
import { isIndependent } from './independence';
import { parameterCounts, parseNetwork } from './network';

const burglary = parseNetwork(BURGLARY_NET).net!;
const B = 'Burglary';
const E = 'Earthquake';
const A = 'Alarm';
const J = 'JohnCalls';
const M = 'MaryCalls';

describe('constructNetwork (slide 24)', () => {
	it('ordering M, J, A, B, E gives the slide 25–33 network and 13 numbers', () => {
		const c = constructNetwork(burglary, [M, J, A, B, E]);
		expect(c.steps.map((s) => [s.node, s.parents, s.dropped, s.numbers])).toEqual([
			[M, [], [], 1],
			[J, [M], [], 2],
			[A, [M, J], [], 4],
			[B, [A], [M, J], 2],
			[E, [A, B], [M, J], 4]
		]);
		expect(c.total).toBe(13);
		expect(parameterCounts(c.net).total).toBe(13);
		expect(c.net.nodes.map((n) => n.short)).toEqual(['M', 'J', 'A', 'B', 'E']);
	});

	it('the causal ordering gives back the slide 8 network (10 numbers)', () => {
		const c = constructNetwork(burglary, [B, E, A, J, M]);
		expect(c.steps.map((s) => s.parents)).toEqual([[], [], [B, E], [A], [A]]);
		expect(c.total).toBe(10);
	});

	it('ordering M, J, E, B, A needs 31 numbers (computed, not on the slides)', () => {
		const c = constructNetwork(burglary, [M, J, E, B, A]);
		expect(c.steps.map((s) => s.parents)).toEqual([[], [M], [M, J], [M, J, E], [M, J, E, B]]);
		expect(c.total).toBe(31);
	});

	it('each node is independent of its dropped predecessors given its parents', () => {
		const car = parseNetwork(CAR_NET).net!;
		const order = [...car.nodes.map((n) => n.name)].reverse();
		const c = constructNetwork(car, order);
		for (const s of c.steps)
			if (s.dropped.length) expect(isIndependent(car, [s.node], s.dropped, s.parents)).toBe(true);
		for (const s of constructNetwork(burglary, [J, M, A, E, B]).steps)
			if (s.dropped.length)
				expect(isIndependent(burglary, [s.node], s.dropped, s.parents)).toBe(true);
	});
});

describe('isNodeOrdering', () => {
	it('accepts permutations only', () => {
		expect(isNodeOrdering(burglary, [M, J, A, B, E])).toBe(true);
		expect(isNodeOrdering(burglary, [M, J, A, B])).toBe(false);
		expect(isNodeOrdering(burglary, [M, J, A, B, B])).toBe(false);
		expect(isNodeOrdering(burglary, [M, J, A, B, 'X'])).toBe(false);
	});
});
