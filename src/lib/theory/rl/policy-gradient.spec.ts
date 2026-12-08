import { describe, expect, it } from 'vitest';
import {
	baselineAdvantage,
	clip,
	groupAdvantages,
	ppoClip,
	ppoCurve,
	pushDirection,
	tdAdvantage
} from './policy-gradient';

describe('baselines and advantages (slides 37, 39)', () => {
	it('grades on a curve with b = 90', () => {
		expect(baselineAdvantage(85, 90)).toBe(-5);
		expect(baselineAdvantage(95, 90)).toBe(5);
		expect(pushDirection(-5)).toBe('down');
	});

	it('gives slide 39’s answer: baseline 10, return 7 → −3, less likely', () => {
		expect(baselineAdvantage(7, 10)).toBe(-3);
		expect(pushDirection(baselineAdvantage(7, 10))).toBe('down');
		expect(pushDirection(0)).toBe('none');
	});

	it('gives the actor-critic example: +2 and −2 with V(s) = 5', () => {
		expect(tdAdvantage(1, 1, 6, 5)).toBe(2);
		expect(tdAdvantage(0, 1, 3, 5)).toBe(-2);
		expect(pushDirection(2)).toBe('up');
	});
});

describe('PPO clipping (slides 42, 65)', () => {
	it('reproduces the slide 42 plots (A = ±1, ε = 0.2)', () => {
		const good = ppoCurve(1, 0.2);
		expect(good.length).toBe(29);
		expect(good[0].ratio).toBe(0.4);
		expect(good[28].ratio).toBe(1.8);
		expect(good.map((p) => Number(p.objective.toFixed(10)))).toEqual([
			0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15, 1.2,
			1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2
		]);
		const bad = ppoCurve(-1, 0.2);
		expect(bad.slice(0, 9).every((p) => Math.abs(p.objective + 0.8) < 1e-12)).toBe(true);
		expect(bad[9].objective).toBeCloseTo(-0.85, 12);
		expect(bad[28].objective).toBeCloseTo(-1.8, 12);
	});

	it('is flat (no gradient) only where the clipped term wins', () => {
		expect(ppoClip(1.5, 1, 0.2)).toMatchObject({ objective: 1.2, flat: true });
		expect(ppoClip(0.5, 1, 0.2)).toMatchObject({ objective: 0.5, flat: false });
		expect(ppoClip(0.5, -1, 0.2)).toMatchObject({ flat: true });
		expect(ppoClip(1.5, -1, 0.2)).toMatchObject({ objective: -1.5, flat: false });
		expect(ppoClip(1, 0, 0.2).flat).toBe(true);
		expect(clip(5, 0, 1)).toBe(1);
	});
});

describe('GRPO group advantages (slides 52, 66)', () => {
	const scores = [1, 0, 1, 1, 0, 1, 0, 1];

	it('centers on the group average 0.625: +0.375 and −0.625', () => {
		const g = groupAdvantages(scores);
		expect(g.mean).toBe(0.625);
		expect(g.centered[0]).toBe(0.375);
		expect(g.centered[1]).toBe(-0.625);
	});

	it('divides by the population spread by default', () => {
		const g = groupAdvantages(scores);
		expect(g.std).toBeCloseTo(Math.sqrt(0.625 * 0.375), 12);
		expect(g.advantages[0]).toBeCloseTo(0.7746, 4);
		expect(g.advantages[1]).toBeCloseTo(-1.291, 4);
		const s = groupAdvantages(scores, 'sample');
		expect(s.advantages[0]).toBeCloseTo(0.7246, 4);
		expect(s.advantages[1]).toBeCloseTo(-1.2076, 4);
	});

	it('has nothing to learn when every answer scores the same', () => {
		for (const same of [Array(8).fill(1), Array(8).fill(0)]) {
			const g = groupAdvantages(same);
			expect(g.allEqual).toBe(true);
			expect(g.advantages.every((a) => a === 0)).toBe(true);
		}
		expect(groupAdvantages([]).mean).toBe(0);
		expect(groupAdvantages([1], 'sample').std).toBe(0);
	});
});
