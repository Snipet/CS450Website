import { describe, expect, it } from 'vitest';
import { Q_PRESETS, applyPreset, matchPreset, presetById, showsPreset } from './presets';
import { defaultQState, isSavedQState } from './state';
import { buildSetup, viewAt } from './view';

/** The run of a preset at its last step: Q values (4 decimals) and the greedy policy. */
function end(id: string) {
	const setup = buildSetup(applyPreset(defaultQState(), presetById(id)!));
	const view = viewAt(setup, setup.run.steps.length);
	return { setup, view, q: view.q.map((row) => row.map((v) => Number(v.toFixed(4)))) };
}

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

describe('what the presets say', () => {
	it('slide 32: 4.5, then 2.025 and 6.75; A first learns in episode 3 (0.91)', () => {
		const { setup } = end('slide-32');
		expect(setup.run.steps.map((st) => st.value)).toEqual([
			0, 0, 4.5, 0, 2.025, 6.75, 0.91125, 4.050000000000001, 7.875
		]);
	});

	it('the corridor, many episodes: Right values reach 9, 8.1 and 7.29', () => {
		const { q } = end('corridor-many');
		expect(q.slice(0, 3).map((row) => row[1])).toEqual([7.29, 8.1, 9]);
	});

	it('the corridor with ε-greedy moves: Left values converge lower (7.29, 6.56)', () => {
		const { q, view, setup } = end('corridor-explore');
		expect(q[2][0]).toBeCloseTo(7.29, 2);
		expect(q[1][0]).toBeCloseTo(6.561, 2);
		expect(view.policy.slice(0, 3)).toEqual(setup.optimal.policy.slice(0, 3));
	});

	it('the 4×3 world with seed 3: the greedy policy equals value iteration’s', () => {
		const { view, setup } = end('grid-learn');
		expect(view.policy).toEqual(setup.optimal.policy);
		expect(setup.run.truncated).toBe(false);
	});

	it('the long runs finish their episodes within the step limit', () => {
		for (const id of ['grid-visits', 'grid-sarsa', 'corridor-explore'])
			expect(end(id).setup.run.truncated).toBe(false);
	});
});
