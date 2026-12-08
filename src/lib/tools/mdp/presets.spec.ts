import { describe, expect, it } from 'vitest';
import { greedyActions, gridMdp, parseGridWorld, parsePolicy } from '$lib/theory/rl';
import { MDP_PRESETS, applyPreset, matchPreset, presetById, showsPreset } from './presets';
import { defaultMdpState, isSavedMdpState } from './state';
import { buildRun, viewAt } from './view';

/** The run a preset opens, at the step it opens on, with the backup of a square. */
function opened(id: string) {
	const s = applyPreset(defaultMdpState(), presetById(id)!);
	const run = buildRun(parseGridWorld(s.world).world!, s, s.algorithm, s.policy);
	const view = viewAt(run, Math.min(s.step, run.steps - 1));
	const at = (name: string) => run.mdp.states.indexOf(name);
	const best = (name: string) =>
		greedyActions(run.mdp, view.values, at(name)).map((a) => run.mdp.actions[a]);
	return { run, view, at, best };
}

describe('MDP presets', () => {
	it('have unique ids, cite the deck, and give valid states', () => {
		const ids = MDP_PRESETS.map((p) => p.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const p of MDP_PRESETS) {
			expect(p.cite?.deck).toBe('rl');
			const s = applyPreset(defaultMdpState(), p);
			expect(isSavedMdpState(s)).toBe(true);
			if (s.algorithm === 'pi') {
				const m = gridMdp(parseGridWorld(s.world).world!, { ...s });
				expect(parsePolicy(m, s.policy)).not.toBeNull();
			}
		}
	});

	it('match the state they open', () => {
		for (const p of MDP_PRESETS) {
			const s = applyPreset(defaultMdpState(), p);
			expect(showsPreset(s, p)).toBe(true);
			expect(matchPreset(s, p.id)?.id).toBe(p.id);
		}
	});

	it('prefer the last preset opened, then a world preset', () => {
		const d = defaultMdpState();
		expect(matchPreset(d)?.id).toBe('four-by-three');
		expect(matchPreset(d, 'bellman-check')?.id).toBe('bellman-check');
		expect(matchPreset({ ...d, stepReward: -2 }, 'four-by-three')?.id).toBe('reward-hurry');
		expect(
			matchPreset({ ...d, stepReward: 0.5, corridorGamma: 0.3, discountGamma: 0.2, prizes: [5] })
		).toBeUndefined();
		const corridorOnly = { ...d, stepReward: 0.5, discountGamma: 0.2, prizes: [5], chances: [0.5] };
		expect(matchPreset(corridorOnly)?.id).toBe('corridor');
		expect(presetById('nope')).toBeUndefined();
	});

	it('ignore the starting policy under value iteration', () => {
		const p = presetById('shortcut')!;
		const s = applyPreset(defaultMdpState(), p);
		expect(showsPreset({ ...s, policy: 'UUU.UU.UUUU' }, p)).toBe(false);
		expect(showsPreset({ ...defaultMdpState(), policy: 'x' }, presetById('four-by-three')!)).toBe(
			true
		);
	});

	it('keep the other fields when applied', () => {
		const base = { ...defaultMdpState(), corridorGamma: 0.3 };
		const s = applyPreset(base, presetById('reward-living')!);
		expect(s).toMatchObject({ stepReward: 0.1, gamma: 0.99, corridorGamma: 0.3 });
	});
});

describe('what the world presets say', () => {
	it('best neighbor: Left (0.611) beats Up (0.593) at (3,1) (slide 13 notes)', () => {
		const { run, view, at, best } = opened('best-neighbor');
		expect(best('(3,1)')).toEqual(['Left']);
		const q = run.mdp.actions.map((_, a) =>
			Number(
				run.mdp.outcomes[at('(3,1)')][a]
					.reduce((t, o) => t + o.probability * (-0.04 + view.values[o.to]), 0)
					.toFixed(3)
			)
		);
		expect(q).toEqual([0.593, 0.553, 0.611, 0.398]);
	});

	it('no slips: Up and Right tie at Start, and (3,1) goes Up past −1 (slide 26)', () => {
		const { best } = opened('no-slip');
		expect(best('(1,1)')).toEqual(['Up', 'Right']);
		expect(best('(3,1)')).toEqual(['Up']);
	});

	it('γ = 0: every action ties at −0.04 in every square', () => {
		const { run, view, best } = opened('gamma-zero');
		for (const name of run.mdp.states.filter((_, s) => run.mdp.exits[s] === null)) {
			expect(best(name)).toEqual(['Up', 'Down', 'Left', 'Right']);
			expect(view.values[run.mdp.states.indexOf(name)]).toBeCloseTo(-0.04, 12);
		}
	});

	it('+0.1 with γ = 0.99: every square is worth 10', () => {
		const { run, view } = opened('reward-living');
		run.mdp.exits.forEach((e, s) => {
			if (e === null) expect(view.values[s]).toBeCloseTo(10, 6);
		});
	});

	it('Up everywhere: the bottom row gets 0.672, 0.353, 0.435, −0.885 (slide 13 notes)', () => {
		const { view, at } = opened('up-everywhere');
		expect(['(1,1)', '(2,1)', '(3,1)', '(4,1)'].map((n) => view.values[at(n)].toFixed(3))).toEqual([
			'0.672',
			'0.353',
			'0.435',
			'-0.885'
		]);
	});
});
