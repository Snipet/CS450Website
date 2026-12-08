import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { gradientDescent1D, sgdCounts } from '$lib/theory/neural';
import { DESCENT_PRESETS, matchSection, matchesPreset, presetById } from './presets';
import { defaultDescentScenario, isSavedDescentState } from './state';

const scenarioOf = (id: string) => ({ ...defaultDescentScenario(), ...presetById(id)!.value });
const run = (id: string) => {
	const s = scenarioOf(id);
	return gradientDescent1D(s.start, s.alpha, s.steps);
};

describe('gradient-descent presets', () => {
	it('have unique ids and cite the deck', () => {
		const ids = DESCENT_PRESETS.map((p) => p.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const p of DESCENT_PRESETS) {
			expect(isSavedDescentState({ ...p.value, preset: p.id })).toBe(true);
			expect(p.cite?.deck).toBe('neural-nets');
			const s = p.cite!.slide as number;
			expect(s).toBeLessThanOrEqual(decks['neural-nets'].slides);
			expect(matchesPreset(p, scenarioOf(p.id))).toBe(true);
		}
		expect(matchSection('descent', defaultDescentScenario())?.id).toBe('slide-14');
		expect(matchSection('sgd', defaultDescentScenario())?.id).toBe('batches-32');
	});

	it('give the numbers in their descriptions', () => {
		expect(run('slide-14').map((p) => Number(p.w.toFixed(6)))).toEqual([
			-2.5, -1.75, -1.225, -0.8575, -0.60025, -0.420175
		]);
		const small = run('too-small');
		expect(small[20].w.toFixed(2)).toBe('-1.67');
		expect(small[20].loss.toFixed(2)).toBe('2.79');
		expect(run('one-step')[1].w).toBe(0);
		expect(
			run('overshoot')
				.slice(0, 4)
				.map((p) => Number(p.w.toFixed(4)))
		).toEqual([-2.5, 2, -1.6, 1.28]);
		expect(run('bounce').map((p) => p.w)).toEqual([-2.5, 2.5, -2.5, 2.5, -2.5, 2.5, -2.5]);
		expect(
			run('diverge')
				.slice(0, 4)
				.map((p) => Number(p.w.toFixed(4)))
		).toEqual([-2.5, 3, -3.6, 4.32]);
		const c = (id: string) => {
			const s = scenarioOf(id);
			return sgdCounts(s.examples, s.batch, s.epochs);
		};
		expect(c('batches-32')).toMatchObject({ updatesPerEpoch: 32, lastBatch: 8, totalUpdates: 320 });
		expect(c('full-batch')).toMatchObject({ updatesPerEpoch: 1, totalUpdates: 10 });
		expect(c('batches-256')).toMatchObject({
			updatesPerEpoch: 235,
			lastBatch: 96,
			totalUpdates: 4700
		});
	});
});
