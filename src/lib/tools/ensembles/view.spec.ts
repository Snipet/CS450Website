import { describe, expect, it } from 'vitest';
import {
	dataOf,
	isSlideData,
	multiplicities,
	plotRange,
	roundAt,
	runBagging,
	runBoosting,
	stepCount,
	SLIDE_DATA
} from './view';

describe('ensembles view helpers', () => {
	it('uses the slides’ samples only for the slides’ data', () => {
		expect(isSlideData(SLIDE_DATA)).toBe(true);
		const other = dataOf('x: 1 2 3\ny: 1 -1 1');
		expect(isSlideData(other)).toBe(false);
		expect(dataOf('garbage')).toEqual(SLIDE_DATA);
		const s = { bagSource: 'slide' as const, bagRounds: 4, bagSeed: 1 };
		expect(runBagging(SLIDE_DATA, s)).toMatchObject({ slide: true });
		expect(runBagging(SLIDE_DATA, s).result.rounds).toHaveLength(10);
		const fallback = runBagging(other, s);
		expect(fallback.slide).toBe(false);
		expect(fallback.result.rounds).toHaveLength(4);
		const b = {
			boostSource: 'slide' as const,
			boostRounds: 5,
			boostSeed: 1,
			convention: 'deck' as const
		};
		expect(runBoosting(SLIDE_DATA, b).result.alphas).toHaveLength(3);
		expect(runBoosting(other, b).result.rounds.length).toBeLessThanOrEqual(5);
	});

	it('steps, multiplicities, plot range', () => {
		expect(stepCount(10)).toBe(11);
		expect(roundAt(10, 3)).toBe(3);
		expect(roundAt(10, 10)).toBeNull();
		expect(multiplicities(4, [0, 0, 3])).toEqual([2, 0, 0, 1]);
		const r = plotRange(SLIDE_DATA);
		expect(r.from).toBeLessThan(0.1);
		expect(r.to).toBeGreaterThan(1);
		expect(plotRange({ x: [2, 2], y: [1, 1] }).to).toBeGreaterThan(2);
	});
});
