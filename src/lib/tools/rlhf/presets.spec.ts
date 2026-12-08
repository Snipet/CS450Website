import { describe, expect, it } from 'vitest';
import {
	baselineAdvantage,
	groupAdvantages,
	ppoClip,
	preferenceProbability,
	tdAdvantage,
	dpoLoss
} from '$lib/theory/rl';
import { RLHF_PRESETS, applyPreset, matchPreset, presetById, showsPreset } from './presets';
import { defaultRlhfState, isSavedRlhfState } from './state';
import { parseScores } from './view';

const open = (id: string) => applyPreset(defaultRlhfState(), presetById(id)!);

describe('RLHF presets', () => {
	it('have unique ids, cite the deck, and give valid states', () => {
		const ids = RLHF_PRESETS.map((p) => p.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const p of RLHF_PRESETS) {
			expect(p.cite?.deck).toBe('rl');
			const s = applyPreset(defaultRlhfState(), p);
			expect(isSavedRlhfState(s)).toBe(true);
			expect(showsPreset(s, p)).toBe(true);
			expect(matchPreset(s, p.id)?.id).toBe(p.id);
		}
		expect(matchPreset(defaultRlhfState(), null)).toBeUndefined();
		expect(matchPreset({ ...open('curve'), G: 1 }, 'curve')).toBeUndefined();
	});

	it('give the slides’ numbers', () => {
		const curve = open('curve');
		expect(baselineAdvantage(curve.G, curve.b)).toBe(-5);
		const ten = open('baseline-10');
		expect(baselineAdvantage(ten.G, ten.b)).toBe(-3);
		const a1 = open('critic-a1');
		expect(tdAdvantage(a1.r, a1.gamma, a1.vNext, a1.v)).toBe(2);
		const a2 = open('critic-a2');
		expect(tdAdvantage(a2.r, a2.gamma, a2.vNext, a2.v)).toBe(-2);
		const good = open('ppo-good');
		expect(ppoClip(good.ratio, good.advantage, good.epsilon)).toMatchObject({
			objective: 1.2,
			flat: true
		});
		const bad = open('ppo-bad');
		expect(ppoClip(bad.ratio, bad.advantage, bad.epsilon)).toMatchObject({
			objective: -0.8,
			flat: true
		});
		const g = groupAdvantages(parseScores(open('grpo').scores));
		expect([g.mean, g.centered[0], g.centered[1]]).toEqual([0.625, 0.375, -0.625]);
		expect(groupAdvantages(parseScores(open('grpo-all-right').scores)).allEqual).toBe(true);
		const rm = open('reward-model');
		expect(preferenceProbability(rm.rA, rm.rB)).toBeCloseTo(0.731, 3);
		const d = open('dpo-start');
		expect(
			dpoLoss({
				beta: d.dpoBeta,
				chosen: { policy: d.chosenPolicy, reference: d.chosenRef },
				rejected: { policy: d.rejectedPolicy, reference: d.rejectedRef }
			}).loss
		).toBeCloseTo(Math.LN2, 12);
	});
});
