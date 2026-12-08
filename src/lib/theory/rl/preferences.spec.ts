import { describe, expect, it } from 'vitest';
import {
	QUALITY_PEAK,
	dpoLoss,
	klDivergence,
	negLogSigmoid,
	overOptimization,
	preferenceLoss,
	preferenceProbability,
	rlhfObjective,
	sigmoid
} from './preferences';

describe('preferences (slides 46, 65–66)', () => {
	it('computes σ and −log σ stably', () => {
		expect(sigmoid(0)).toBe(0.5);
		expect(sigmoid(-800)).toBe(0);
		expect(sigmoid(800)).toBe(1);
		expect(negLogSigmoid(0)).toBeCloseTo(Math.LN2, 12);
		expect(negLogSigmoid(-800)).toBeCloseTo(800, 6);
	});

	it('P(A beats B) = σ(r(A) − r(B))', () => {
		expect(preferenceProbability(1, 1)).toBe(0.5);
		expect(preferenceProbability(2, 0)).toBeCloseTo(0.8808, 4);
		expect(preferenceProbability(0, 2)).toBeCloseTo(0.1192, 4);
		expect(preferenceLoss(2, 0)).toBeCloseTo(-Math.log(0.8808), 3);
		expect(preferenceLoss(0, 2)).toBeGreaterThan(preferenceLoss(2, 0));
	});

	it('subtracts β·KL from the reward', () => {
		expect(rlhfObjective(2, 0.5, 0.1)).toBeCloseTo(1.95, 12);
	});

	it('measures KL divergence', () => {
		expect(klDivergence([0.5, 0.5], [0.5, 0.5])).toBe(0);
		expect(klDivergence([1, 0], [0.5, 0.5])).toBeCloseTo(Math.LN2, 12);
		expect(klDivergence([0.5, 0.5], [1, 0])).toBe(Infinity);
		expect(klDivergence([2, 2], [1, 1])).toBe(0);
	});

	it('gives the DPO loss (log 2 when nothing has moved)', () => {
		const same = dpoLoss({
			beta: 0.1,
			chosen: { policy: -10, reference: -10 },
			rejected: { policy: -12, reference: -12 }
		});
		expect(same.margin).toBe(0);
		expect(same.loss).toBeCloseTo(Math.LN2, 12);
		const moved = dpoLoss({
			beta: 0.5,
			chosen: { policy: -9, reference: -10 },
			rejected: { policy: -13, reference: -12 }
		});
		expect(moved.chosenReward).toBe(0.5);
		expect(moved.rejectedReward).toBe(-0.5);
		expect(moved.margin).toBe(1);
		expect(moved.probability).toBeCloseTo(sigmoid(1), 12);
		expect(moved.loss).toBeLessThan(Math.LN2);
	});

	it('draws slide 47’s illustrative curves', () => {
		expect(overOptimization(0)).toEqual({ proxy: 0, quality: 0 });
		expect(overOptimization(10).proxy).toBeCloseTo(8.8, 12);
		expect(overOptimization(10).quality).toBeCloseTo(-12, 12);
		expect(QUALITY_PEAK).toBeCloseTo(2.857, 3);
		expect(overOptimization(QUALITY_PEAK).quality).toBeCloseTo(2.2857, 4);
	});
});
