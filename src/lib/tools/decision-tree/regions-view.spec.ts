import { describe, expect, it } from 'vitest';
import {
	FIGURE_4_20_DATA,
	FIGURE_4_20_TREE,
	TENNIS_DATA,
	annotateTree,
	parseDataset,
	parseTreeText
} from '$lib/theory/trees';
import { runRegions } from './regions-view';
import { defaultRegions } from './state';

describe('runRegions', () => {
	it('draws the Figure 4.20 tree on its 15 points (slide 95)', () => {
		const d = parseDataset(FIGURE_4_20_DATA).data!;
		const t = annotateTree(
			parseTreeText(FIGURE_4_20_TREE, d.attributes, d.classes).tree!,
			d,
			d.training
		);
		const r = runRegions({ ...defaultRegions(), source: 'data', x: 'x', y: 'y' }, d, {
			measure: 'gini',
			given: t
		});
		expect(r.given).toBe(true);
		expect(r.regions).toHaveLength(4);
		expect(r.bounds).toEqual({ x0: 0, x1: 1, y0: 0, y1: 1 });
		expect(r.points).toHaveLength(15);
		expect(r.errors.tree.training).toBe(0);
		expect(r.curve).toBeNull();
		expect(r.line).not.toBeNull();
	});

	it('learns a tree on generated points with a depth limit; a test set gives the error curve', () => {
		const tennis = parseDataset(TENNIS_DATA).data!;
		const r = runRegions(
			{ ...defaultRegions(), source: 'box', n: 80, seed: 5, depth: null },
			tennis,
			{
				measure: 'gini',
				given: null
			}
		);
		expect(r.given).toBe(false);
		expect([r.x, r.y]).toEqual(['X1', 'X2']);
		expect(r.rule).toBe('box');
		expect(r.points).toHaveLength(80);
		expect(r.testPoints).toHaveLength(80);
		expect(r.errors.tree.training).toBe(0);
		expect(r.errors.line!.training).toBeGreaterThan(0);
		expect(r.curve!.length).toBeGreaterThan(1);
	});

	it('needs two numeric attributes', () => {
		const tennis = parseDataset(TENNIS_DATA).data!;
		const r = runRegions({ ...defaultRegions(), source: 'data' }, tennis, {
			measure: 'gini',
			given: null
		});
		expect(r.diagnostics[0].message).toMatch(/two numeric attributes/);
		expect(r.tree).toBeNull();
	});
});
