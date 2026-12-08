import { describe, expect, it } from 'vitest';
import { describeStep } from './describe';
import { applyPreset, presetById } from './presets';
import { defaultQState } from './state';
import { buildSetup } from './view';

const corridor = buildSetup(defaultQState());

describe('step sentences', () => {
	it('start', () => {
		expect(describeStep(corridor, 0)).toBe('All Q values start at 0. Episode 1 starts at A.');
	});

	it('slide 32’s third row', () => {
		expect(describeStep(corridor, 3)).toBe(
			'Episode 1, step 3: in C the agent takes Right (it always walks Right) and lands in Goal (10) with r = 0. Target r + γ × 10 (the exit’s value) = 0 + 0.9 × 10 = 9; TD error 9 − 0 = 9; Q(C, Right) ← 0 + 0.5 × 9 = 4.5. The episode ends.'
		);
		expect(describeStep(corridor, 5)).toMatch(
			/Target r \+ γ max Q\(s′, ·\) = 0 \+ 0\.9 × 4\.5 = 4\.05;/
		);
	});

	it('names how an ε-greedy action was chosen, slips, and SARSA targets', () => {
		const grid = buildSetup(applyPreset(defaultQState(), presetById('grid-sarsa')!));
		const text = grid.run.steps.map((_, i) => describeStep(grid, i + 1)).join('\n');
		expect(text).toMatch(/\(a random action: exploring, probability ε = 0\.2\)/);
		expect(text).toMatch(/\(the best Q value\)/);
		expect(text).toMatch(/\(a tie among the best Q values, broken at random\)/);
		expect(text).toMatch(/, slips (Up|Down|Left|Right), and lands/);
		expect(text).toMatch(/Target r \+ γ Q\(s′, a′\) with a′ = /);
	});

	it('puts negative numbers in parentheses', () => {
		const grid = buildSetup(applyPreset(defaultQState(), presetById('grid-early')!));
		const text = grid.run.steps.map((_, i) => describeStep(grid, i + 1)).join('\n');
		expect(text).not.toMatch(/[×−] −/);
		expect(text).toMatch(/TD error −0\.044 − \(−0\.004\) = −0\.04;/);
		expect(text).toMatch(/r \+ γ × \(−1\) \(the exit’s value\)/);
	});

	it('says when an episode is cut off', () => {
		const s = { ...defaultQState(), problem: 'grid' as const, world: 'S . #\n# # +1', episodes: 1 };
		const setup = buildSetup(s);
		expect(describeStep(setup, setup.run.steps.length)).toMatch(/The episode is cut off here\.$/);
	});
});
