import { describe, expect, it } from 'vitest';
import { MAX_RESETS, adaBoost, weightedDraws } from './adaboost';
import {
	ADABOOST_SAMPLES,
	ADABOOST_SLIDE_ALPHAS,
	ADABOOST_SLIDE_WEIGHTS,
	ENSEMBLE_DATA
} from './ensemble-data';
import { seededRandom } from './random';
import { parseData1D, sampleFromX, stumpText } from './stumps';

const data = parseData1D(ENSEMBLE_DATA).data!;
const samples = ADABOOST_SAMPLES.map((s) => sampleFromX(data, s)!);

describe('AdaBoost example (Ensemble Methods, slides 32–37)', () => {
	const result = adaBoost(data, { samples });
	const [r1, r2, r3] = result.rounds;

	it('round 1: x <= 0.75 → −1, ε₁ = 0.03, α₁ = 1.738 (slide 34)', () => {
		expect(r1.weights).toEqual(data.x.map(() => 0.1));
		expect(stumpText(r1.stump)).toEqual(['If x <= 0.75 then y = -1', 'If x > 0.75 then y = 1']);
		expect(r1.wrong.map((w, j) => (w ? data.x[j] : null)).filter((x) => x !== null)).toEqual([
			0.1, 0.2, 0.3
		]);
		expect(r1.wrongWeight).toBeCloseTo(0.3, 12);
		expect(r1.error).toBeCloseTo(0.03, 12);
		expect(r1.alpha).toBeCloseTo(1.738049, 6);
	});

	it('updating weights (slide 35): 0.568 and 0.018, Σ = 1.83, then 0.311 and 0.0096', () => {
		expect(r1.factors![0]).toBeCloseTo(5.68624, 5);
		expect(r1.unnormalized![0]).toBeCloseTo(0.568624, 6);
		expect(r1.unnormalized![5]).toBeCloseTo(0.017586, 6);
		expect(r1.z).toBeCloseTo(1.828976, 6);
		expect(r1.next![0]).toBeCloseTo(0.310897, 6);
		expect(r1.next![9]).toBeCloseTo(0.009615, 6);
		expect(r1.next!.reduce((s, w) => s + w, 0)).toBeCloseTo(1, 12);
		expect(r1.next!.map((w) => Number(w.toFixed(3)))).toEqual([
			0.311, 0.311, 0.311, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01
		]);
		expect(ADABOOST_SLIDE_WEIGHTS[0][0]).toBe(0.311);
	});

	it('rounds 2 and 3 give α 2.7784 and 4.1195 (slide 37) at full precision', () => {
		expect(stumpText(r2.stump)).toEqual(['If x <= 0.05 then y = 1', 'If x > 0.05 then y = 1']);
		expect(r2.error).toBeCloseTo(0.003846, 6);
		expect(r2.next![0]).toBeCloseTo(0.028462, 6);
		expect(r2.next![3]).toBeCloseTo(0.227993, 6);
		expect(r2.next![9]).toBeCloseTo(0.00088, 6);
		expect(stumpText(r3.stump)).toEqual(['If x <= 0.3 then y = 1', 'If x > 0.3 then y = -1']);
		expect(r3.error).toBeCloseTo(0.000264, 6);
		expect(result.alphas.map((a) => Number(a.toFixed(4)))).toEqual([1.738, 2.7784, 4.1195]);
		expect(ADABOOST_SLIDE_ALPHAS).toEqual([1.738, 2.7784, 4.1195]);
	});

	it('final prediction (slide 37): sums 5.16, −3.08, 0.397; every sign correct', () => {
		expect(result.votes.sums.map((s) => Number(s.toFixed(3)))).toEqual([
			5.16, 5.16, 5.16, -3.079, -3.079, -3.079, -3.079, 0.397, 0.397, 0.397
		]);
		expect(result.votes.signs).toEqual(data.y);
		expect(result.votes.accuracy).toBe(1);
		expect(result.stopped).toBeNull();
	});

	it('without the 1/N factor: α 0.4236, 0.4581, 0.8673', () => {
		const standard = adaBoost(data, { samples, convention: 'standard' });
		expect(standard.alphas.map((a) => Number(a.toFixed(4)))).toEqual([0.4236, 0.4581, 0.8673]);
		expect(standard.votes.sums[9]).toBeCloseTo(0.0145, 4);
		expect(standard.votes.signs).toEqual(data.y);
	});
});

describe('AdaBoost edge cases', () => {
	it('draws by weight, seeded', () => {
		const draws = weightedDraws([0, 0.5, 0, 0.5], 200, seededRandom(1));
		expect(draws).toHaveLength(200);
		expect(new Set(draws)).toEqual(new Set([1, 3]));
		expect(weightedDraws([0, 0], 3, seededRandom(1))).toEqual([]);
		const a = adaBoost(data, { rounds: 4, seed: 9 });
		const b = adaBoost(data, { rounds: 4, seed: 9 });
		expect(a.rounds.map((r) => r.draws)).toEqual(b.rounds.map((r) => r.draws));
		expect(a.rounds).toHaveLength(4);
	});

	it('ε = 0 makes α infinite and stops boosting', () => {
		const easy = { x: [1, 2, 3, 4], y: [1, 1, -1, -1] as (1 | -1)[] };
		const r = adaBoost(easy, {
			samples: [
				[0, 1, 2, 3],
				[0, 1]
			]
		});
		expect(r.rounds).toHaveLength(1);
		expect(r.rounds[0].alpha).toBe(Infinity);
		expect(r.rounds[0].next).toBeNull();
		expect(r.stopped).toBe('zero-error');
		expect(r.votes.sums).toEqual([Infinity, Infinity, -Infinity, -Infinity]);
		expect(r.votes.accuracy).toBe(1);
		expect(r.diagnostics[0].message).toMatch(/ε = 0/);
	});

	it('ε > 0.5 resets the weights and draws again (Algorithm 5.7, lines 8–10)', () => {
		const skewed = {
			x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
			y: [1, 1, 1, 1, 1, 1, 1, -1, -1, -1] as (1 | -1)[]
		};
		const deck = adaBoost(skewed, { samples: [[7, 8, 9]] });
		expect(deck.rounds[0].error).toBeCloseTo(0.07, 12);
		expect(deck.rounds[0].resets).toEqual([]);
		const standard = adaBoost(skewed, { samples: [[7, 8, 9]], convention: 'standard', seed: 2 });
		expect(standard.rounds[0].resets[0].error).toBeCloseTo(0.7, 12);
		expect(standard.rounds[0].error).toBeLessThanOrEqual(0.5);
		expect(standard.diagnostics.some((d) => /reset/.test(d.message))).toBe(true);
		expect(standard.rounds[0].resets.length).toBeLessThanOrEqual(MAX_RESETS);
	});
});
