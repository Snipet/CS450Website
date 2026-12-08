import { describe, expect, it } from 'vitest';
import {
	MAX_ROUNDS,
	bagging,
	bootstrapDraws,
	signOf,
	tallyVotes,
	tieDiagnostic,
	votePieces
} from './bagging';
import { BAGGING_SAMPLES, ENSEMBLE_DATA } from './ensemble-data';
import { seededRandom } from './random';
import { parseData1D, sampleFromX, stumpText } from './stumps';

const data = parseData1D(ENSEMBLE_DATA).data!;
const samples = BAGGING_SAMPLES.map((s) => sampleFromX(data, s)!);

describe('bagging example (Ensemble Methods, slides 19–24)', () => {
	const result = bagging(data, { samples });

	it('learns the stumps of slide 22 (round 10 without the typo)', () => {
		expect(result.rounds.map((r) => stumpText(r.stump).join('; '))).toEqual([
			'If x <= 0.35 then y = 1; If x > 0.35 then y = -1',
			'If x <= 0.65 then y = 1; If x > 0.65 then y = 1',
			'If x <= 0.35 then y = 1; If x > 0.35 then y = -1',
			'If x <= 0.3 then y = 1; If x > 0.3 then y = -1',
			'If x <= 0.35 then y = 1; If x > 0.35 then y = -1',
			'If x <= 0.75 then y = -1; If x > 0.75 then y = 1',
			'If x <= 0.75 then y = -1; If x > 0.75 then y = 1',
			'If x <= 0.75 then y = -1; If x > 0.75 then y = 1',
			'If x <= 0.75 then y = -1; If x > 0.75 then y = 1',
			'If x <= 0.05 then y = 1; If x > 0.05 then y = 1'
		]);
		expect(result.rounds.map((r) => Number(r.stump.weighted.toFixed(4)))).toEqual([
			0.551, 0.4855, 0.6042, 0.6042, 0.6897, 0.4142, 0.361, 0.6042, 0.6042, 0
		]);
	});

	it('votes as slide 23: Sum 2, 2, 2, −6, …, Sign = True, 100% (from 70%)', () => {
		expect(result.votes.sums).toEqual([2, 2, 2, -6, -6, -6, -6, 2, 2, 2]);
		expect(result.votes.signs).toEqual(data.y);
		expect(result.votes.accuracy).toBe(1);
		expect(result.best.accuracy).toBe(0.7);
		expect(result.rounds[5].predictions).toEqual([-1, -1, -1, -1, -1, -1, -1, 1, 1, 1]);
		expect(result.diagnostics).toEqual([]);
	});

	it('samples: distinct instances and out-of-bag sets (map, derived)', () => {
		expect(result.rounds.map((r) => r.distinct)).toEqual([7, 8, 8, 7, 5, 8, 7, 7, 7, 4]);
		expect(result.rounds[0].outOfBag.map((i) => data.x[i])).toEqual([0.7, 0.8, 1]);
		expect(result.rounds[9].sample.map((i) => data.x[i])).toEqual([...BAGGING_SAMPLES[9]]);
		expect(result.outOfBag[6]).toEqual({ rounds: [1, 2, 5, 10], sum: 0, sign: 1 });
		expect(result.outOfBag[0]).toEqual({ rounds: [6], sum: -1, sign: -1 });
		const wrong = result.outOfBag.filter((o, j) => o.sum !== 0 && o.sign !== data.y[j]);
		expect(wrong).toHaveLength(5);
	});

	it('the ensemble acts like a depth-2 tree (slide 24)', () => {
		expect(
			votePieces(
				result.rounds.map((r) => r.stump),
				null,
				0,
				1.1
			)
		).toEqual([
			{ from: 0, to: 0.35, sign: 1 },
			{ from: 0.35, to: 0.75, sign: -1 },
			{ from: 0.75, to: 1.1, sign: 1 }
		]);
	});
});

describe('random bagging', () => {
	it('draws seeded bootstrap samples of size n', () => {
		const a = bagging(data, { rounds: 7, seed: 5 });
		const b = bagging(data, { rounds: 7, seed: 5 });
		expect(a.rounds).toHaveLength(7);
		expect(a.rounds.map((r) => r.draws)).toEqual(b.rounds.map((r) => r.draws));
		expect(a.rounds.every((r) => r.draws.length === 10)).toBe(true);
		expect(bagging(data, { rounds: 999 }).rounds).toHaveLength(MAX_ROUNDS);
		expect(bagging(data, { rounds: 0 }).rounds).toHaveLength(1);
		const draws = bootstrapDraws(1000, seededRandom(2));
		expect(Math.min(...draws)).toBeGreaterThanOrEqual(0);
		expect(Math.max(...draws)).toBeLessThanOrEqual(999);
		expect(new Set(draws).size / 1000).toBeCloseTo(0.632, 1);
	});

	it('ties: a sum of 0 goes to 1 and is reported', () => {
		expect(signOf(0)).toBe(1);
		expect(signOf(-0.2)).toBe(-1);
		const votes = tallyVotes({ x: [1, 2], y: [1, -1] }, [
			[1, 1],
			[-1, -1]
		]);
		expect(votes.sums).toEqual([0, 0]);
		expect(votes.ties).toEqual([0, 1]);
		expect(votes.accuracy).toBe(0.5);
		expect(tieDiagnostic({ x: [1, 2], y: [1, -1] }, votes.ties)[0].message).toBe(
			'The vote is tied (sum 0) at x = 1, x = 2; a tie goes to 1.'
		);
		expect(tallyVotes({ x: [1], y: [1] }, [[1], [-1]], [2, 1]).sums).toEqual([1]);
	});
});
