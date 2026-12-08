import { describe, expect, it } from 'vitest';
import { Q_PRESETS, applyPreset, matchPreset, presetById, showsPreset } from './presets';
import { defaultQState, isSavedQState } from './state';

describe('Q-learning presets', () => {
	it('have unique ids, cite the deck, and give valid states', () => {
		const ids = Q_PRESETS.map((p) => p.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const p of Q_PRESETS) {
			expect(p.cite?.deck).toBe('rl');
			expect(isSavedQState(applyPreset(defaultQState(), p))).toBe(true);
		}
	});

	it('match the state they open', () => {
		for (const p of Q_PRESETS) {
			const s = applyPreset(defaultQState(), p);
			expect(showsPreset(s, p)).toBe(true);
			expect(matchPreset(s, p.id)?.id).toBe(p.id);
		}
	});

	it('the defaults are slide 32; ε does not matter when walking Right', () => {
		const d = defaultQState();
		expect(matchPreset(d)?.id).toBe('slide-32');
		expect(matchPreset({ ...d, epsilon: 0.7 })?.id).toBe('slide-32');
		expect(matchPreset({ ...d, alpha: 0.3, averages: [0, 0, 0] })).toBeUndefined();
		expect(matchPreset({ ...d, alpha: 0.3 })?.id).toBe('bandit');
		expect(presetById('x')).toBeUndefined();
	});
});
