import { describe, expect, it } from 'vitest';
import { gridMdp, parseGridWorld, parsePolicy } from '$lib/theory/rl';
import { MDP_PRESETS, applyPreset, matchPreset, presetById, showsPreset } from './presets';
import { defaultMdpState, isSavedMdpState } from './state';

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
