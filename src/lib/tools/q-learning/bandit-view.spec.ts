import { describe, expect, it } from 'vitest';
import { banditSummary, machinesOf } from './bandit-view';
import { applyPreset, presetById } from './presets';
import { defaultQState } from './state';

describe('slot machine panel', () => {
	it('reads the machines and computes slide 30’s probabilities', () => {
		const s = defaultQState();
		expect(machinesOf(s).map((m) => m.name)).toEqual(['A', 'B', 'C']);
		const b = banditSummary(s);
		expect(b.best).toEqual([1]);
		expect(b.probabilities.map((p) => Number(p.toFixed(4)))).toEqual([0.0333, 0.9333, 0.0333]);
		expect(b.runs.map((r) => r.epsilon)).toEqual([0, 0.1, 1]);
		expect(b.runs[0].explored).toBe(0);
		expect(b.runs[2].explored).toBe(100);
	});

	it('never finds a better C without exploring', () => {
		const s = applyPreset(defaultQState(), presetById('bandit-never')!);
		const b = banditSummary(s);
		expect(b.runs.map((r) => r.epsilon)).toEqual([0, 1]);
		expect(b.runs[0].run.counts[2]).toBe(0);
	});
});
