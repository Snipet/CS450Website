import { describe, expect, it } from 'vitest';
import { SIX_DISTANCES, SIX_POINTS, agglomerate } from '$lib/theory/clustering';
import { currentMerge, cutHeight, dendrogramLayout, mergesDone } from './dendrogram';

const r = agglomerate({ distances: SIX_DISTANCES, points: SIX_POINTS }, 'min');

describe('dendrogramLayout', () => {
	const l = dendrogramLayout(r);
	it('places the leaves in the run’s order (3 6 2 5 4 1)', () => {
		expect(l.slot).toEqual([5, 2, 0, 4, 3, 1]);
		expect(l.top).toBe(0.22);
	});
	it('puts each merge between its children at its height', () => {
		expect(l.links[0]).toMatchObject({ xl: 0, xr: 1, x: 0.5, hl: 0, hr: 0, h: 0.11 });
		expect(l.links[2]).toMatchObject({ xl: 0.5, xr: 2.5, x: 1.5, hl: 0.11, hr: 0.14, h: 0.15 });
		expect(l.links.at(-1)!.h).toBe(0.22);
	});
});

describe('steps and cut', () => {
	it('mergesDone and currentMerge', () => {
		expect(r.steps.map((s) => mergesDone(r, s))).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
		expect(r.steps.map(currentMerge)).toEqual([null, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, null]);
		expect(mergesDone(r, undefined)).toBe(0);
	});
	it('cutHeight: the middle of the range, above the root for k = 1, null without a range', () => {
		expect(cutHeight([0.15, 0.22], 0.22)).toBeCloseTo(0.185);
		expect(cutHeight([0.22, Infinity], 0.22)).toBeCloseTo(0.2332);
		expect(cutHeight([0, Infinity], 0)).toBe(1);
		expect(cutHeight(null, 0.22)).toBeNull();
	});
});
