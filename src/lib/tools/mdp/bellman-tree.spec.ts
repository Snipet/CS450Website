import { describe, expect, it } from 'vitest';
import {
	FOUR_BY_THREE,
	FOUR_BY_THREE_SETTINGS,
	backup,
	finalValues,
	gridMdp,
	valueIteration
} from '$lib/theory/rl';
import { GROUP_GAP, LEAF_WIDTH, bellmanTree } from './bellman-tree';

describe('the Bellman game tree (slide 17)', () => {
	const m = gridMdp(FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS);
	const v = finalValues(valueIteration(m));
	const t = bellmanTree(m, backup(m, v, m.states.indexOf('(3,3)')));

	it('has a max node over four chance nodes of three outcomes', () => {
		expect(t.chances.map((c) => [c.action, c.value, c.best])).toEqual([
			['Up', '0.881', false],
			['Down', '0.675', false],
			['Left', '0.812', false],
			['Right', '0.918', true]
		]);
		expect(t.chances[3].leaves.map((l) => [l.probability, l.place, l.value])).toEqual([
			['0.8', '+1', ''],
			['0.1', 'stay', '0.918'],
			['0.1', '(3,2)', '0.660']
		]);
		expect(t.root).toMatchObject({ label: '(3,3)', value: '0.918' });
	});

	it('lays the leaves out left to right with gaps between actions', () => {
		const xs = t.chances.flatMap((c) => c.leaves.map((l) => l.x));
		expect(xs[1] - xs[0]).toBe(LEAF_WIDTH);
		expect(xs[3] - xs[2]).toBe(LEAF_WIDTH + GROUP_GAP);
		expect(t.width).toBe(12 * LEAF_WIDTH + 4 * GROUP_GAP);
		expect(t.chances[0].x).toBe(xs[1]);
	});
});
