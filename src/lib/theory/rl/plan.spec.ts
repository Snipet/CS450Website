import { describe, expect, it } from 'vitest';
import { FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, gridMdp } from './gridworld';
import { allIntended, planDistribution } from './plan';

describe('a fixed plan (slide 8)', () => {
	it('Up, Up, Right, Right, Right reaches +1 with probability 0.32776', () => {
		const m = gridMdp(FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS);
		const dist = planDistribution(m, m.start, [0, 0, 3, 3, 3]);
		expect(dist[m.states.indexOf('(4,3)')]).toBeCloseTo(0.32776, 10);
		expect(dist[m.states.indexOf('(4,2)')]).toBeCloseTo(0.014, 10);
		expect(dist.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
		expect(allIntended(0.8, 5)).toBeCloseTo(0.32768, 12);
	});
});
