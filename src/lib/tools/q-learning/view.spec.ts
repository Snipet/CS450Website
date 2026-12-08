import { describe, expect, it } from 'vitest';
import { applyPreset, presetById } from './presets';
import { defaultQState } from './state';
import {
	buildSetup,
	compareSummary,
	episodeJump,
	experienceText,
	logRows,
	newValueText,
	ordinary,
	placeLabel,
	policyWords,
	problemMdp,
	qName,
	updateText,
	viewAt
} from './view';

const corridor = buildSetup(defaultQState());
const grid = buildSetup(applyPreset(defaultQState(), presetById('grid-early')!));

describe('setups', () => {
	it('build the corridor walking Right (slide 32) and value iteration for comparison', () => {
		expect(corridor.mdp.states).toEqual(['A', 'B', 'C', 'Goal']);
		expect(corridor.grid).toBeNull();
		expect(corridor.run.steps.length).toBe(9);
		expect(corridor.optimal.values.slice(0, 3).map((v) => Number(v.toFixed(4)))).toEqual([
			7.29, 8.1, 9
		]);
		expect(corridor.optimal.policy.slice(0, 3)).toEqual([1, 1, 1]);
	});

	it('fall back to the corridor when the grid text has errors', () => {
		const s = { ...defaultQState(), problem: 'grid' as const };
		expect(problemMdp(s).grid).not.toBeNull();
		expect(problemMdp({ ...s, world: 'S x' }).grid).toBeNull();
	});
});

describe('views', () => {
	it('start with all Q at 0, no preference, and the agent at A', () => {
		const v = viewAt(corridor, 0);
		expect(v.step).toBeNull();
		expect(v.q).toEqual([[0, 0], [0, 0], [0, 0], []]);
		expect(v.policy).toEqual([null, null, null, null]);
		expect(v.differs).toEqual([]);
		expect(v.agent).toBe(0);
	});

	it('follow slide 32 step by step', () => {
		const v3 = viewAt(corridor, 3);
		expect(v3.step?.state).toBe(2);
		expect(v3.q[2]).toEqual([0, 4.5]);
		expect(v3.policy[2]).toBe(1);
		expect(v3.agent).toBe(0);
		expect(v3.episode?.index).toBe(1);
		expect(viewAt(corridor, 2).agent).toBe(2);
		expect(viewAt(corridor, 9).agent).toBeNull();
		expect(viewAt(corridor, 99).index).toBe(9);
	});

	it('mark squares whose greedy action differs from value iteration', () => {
		const v = viewAt(grid, grid.run.steps.length);
		for (const s of v.differs) {
			expect(v.policy[s]).not.toBeNull();
			expect(v.policy[s]).not.toBe(grid.optimal.policy[s]);
		}
	});
});

describe('text', () => {
	it('writes experiences and updates as slide 32 does', () => {
		const st = corridor.run.steps[2];
		expect(experienceText(corridor.mdp, st)).toBe('C, Right → Goal (10), r = 0');
		expect(updateText(corridor.mdp, st)).toBe('0 + 0.5 [0 + 0.9 × 10 − 0]');
		expect(newValueText(corridor.mdp, st)).toBe('Q(C, Right) = 4.5');
		expect(newValueText(corridor.mdp, corridor.run.steps[0])).toBe('Q(A, Right) stays 0');
		expect(updateText(corridor.mdp, corridor.run.steps[5])).toBe('4.5 + 0.5 [0 + 0.9 × 10 − 4.5]');
		expect(qName(corridor.mdp, 1, 0)).toBe('Q(B, Left)');
	});

	it('names exits and slips in the grid world', () => {
		expect(placeLabel(grid.mdp, grid.mdp.states.indexOf('(4,3)'))).toBe('+1');
		expect(placeLabel(corridor.mdp, 3)).toBe('Goal (10)');
		const slip = grid.run.steps.find((s) => s.move !== grid.mdp.actions[s.action])!;
		expect(experienceText(grid.mdp, slip)).toMatch(/\(slipped (Up|Down|Left|Right)\), r = −0\.04$/);
		const neg = grid.run.steps.find((s) => s.old < 0)!;
		expect(updateText(grid.mdp, neg)).toMatch(
			/^−[\d.]+ \+ 0\.1 \[−0\.04 \+ 1 × .* − \(−[\d.]+\)\]$/
		);
	});

	it('describes policies in words', () => {
		expect(policyWords(corridor.mdp, null, [1, 1, 0, null])).toBe('A: Right, B: Right, C: Left');
		expect(policyWords(grid.mdp, grid.grid, grid.optimal.policy)).toBe(
			'Row 3: Right, Right, Right, exit +1; Row 2: Up, wall, Up, exit −1; Row 1: Up, Left, Left, Left'
		);
		expect(ordinary(corridor.mdp)).toEqual([0, 1, 2]);
	});
});

describe('the log and episode jumps', () => {
	it('lists the previous and current episodes, gray where nothing changed', () => {
		expect(logRows(corridor, 0)).toEqual({ rows: [], hidden: 0 });
		const { rows } = logRows(corridor, 6);
		expect(rows.map((r) => [r.step.episode, r.unchanged, r.current])).toEqual([
			[1, true, false],
			[1, true, false],
			[1, false, false],
			[2, true, false],
			[2, false, false],
			[2, false, true]
		]);
		expect(logRows(corridor, 9).rows[0].step.episode).toBe(2);
		expect(logRows(corridor, 6, 2).hidden).toBe(4);
	});

	it('jumps to episode ends', () => {
		expect(episodeJump(corridor.run, 0, 1)).toBe(3);
		expect(episodeJump(corridor.run, 3, 1)).toBe(6);
		expect(episodeJump(corridor.run, 4, 1)).toBe(6);
		expect(episodeJump(corridor.run, 9, 1)).toBe(9);
		expect(episodeJump(corridor.run, 7, -1)).toBe(6);
		expect(episodeJump(corridor.run, 6, -1)).toBe(3);
		expect(episodeJump(corridor.run, 3, -1)).toBe(0);
	});
});

describe('compareSummary', () => {
	const mdp = corridor.mdp;
	it('says where the learned policy differs and counts squares with no preference', () => {
		expect(compareSummary(mdp, [null, null, null, null], [])).toBe(
			'No square has a preference yet: all Q values are equal.'
		);
		expect(compareSummary(mdp, [null, 1, 1, null], [])).toBe(
			'Where the learned policy has an arrow, it matches value iteration’s; 1 of 3 squares has no preference yet (all its Q values are equal).'
		);
		expect(compareSummary(mdp, [null, null, 0, null], [2])).toBe(
			'The learned policy differs from value iteration’s at C; 2 of 3 squares have no preference yet (all their Q values are equal).'
		);
		expect(compareSummary(mdp, [1, 1, 1, null], [])).toBe(
			'The learned policy matches value iteration’s in every square.'
		);
		expect(compareSummary(mdp, [0, 1, 0, null], [0, 2])).toBe(
			'The learned policy differs from value iteration’s at A, C.'
		);
	});
});
