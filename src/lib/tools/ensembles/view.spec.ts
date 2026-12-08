import { describe, expect, it } from 'vitest';
import { votePieces } from '$lib/theory/trees';
import {
	dataOf,
	isSlideData,
	multiplicities,
	piecesText,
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

	it('writes the vote along x as the depth-2 tree of slide 24', () => {
		const run = runBagging(SLIDE_DATA, { bagSource: 'slide', bagRounds: 10, bagSeed: 1 });
		const pieces = votePieces(
			run.result.rounds.map((r) => r.stump),
			null,
			0,
			1.1
		);
		expect(piecesText(pieces)).toBe('1 for x ≤ 0.35, -1 for 0.35 < x ≤ 0.75, 1 for x > 0.75');
		expect(piecesText([{ from: 0, to: 1, sign: -1 }])).toBe('-1 for every x');
	});
});
