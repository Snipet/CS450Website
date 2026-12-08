import { describe, expect, it } from 'vitest';
import { generateClasses } from './datasets';
import {
	gini,
	learnNumericTree,
	numericTreeRegions,
	numericTreeSize,
	predictNumericTree
} from './numeric-tree';
import { makePointSet } from './points';

const simple = makePointSet([
	{ x: 1, y: 1, label: 'a' },
	{ x: 2, y: 1, label: 'a' },
	{ x: 3, y: 1, label: 'b' },
	{ x: 4, y: 1, label: 'b' },
	{ x: 5, y: 1, label: 'a' }
]);

describe('gini', () => {
	it('is 1 − Σ p²', () => {
		expect(gini([2, 8])).toBeCloseTo(0.32, 12);
		expect(gini([3, 3])).toBe(0.5);
		expect(gini([0, 6])).toBe(0);
		expect(gini([])).toBe(0);
	});
});

describe('learnNumericTree', () => {
	it('is a single majority leaf at max_depth 0', () => {
		const t = learnNumericTree(simple.points, simple.classes, { maxDepth: 0, minSamplesLeaf: 1 });
		expect(numericTreeSize(t)).toEqual({ nodes: 1, leaves: 1, depth: 0 });
		expect(predictNumericTree(t, 0, 0)).toBe('a');
	});
	it('splits at midpoints and fits the training data without a depth limit', () => {
		const t = learnNumericTree(simple.points, simple.classes, {
			maxDepth: Infinity,
			minSamplesLeaf: 1
		});
		expect(t.nodes[0].feature).toBe(0);
		expect([2.5, 4.5]).toContain(t.nodes[0].threshold);
		for (const p of simple.points) expect(predictNumericTree(t, p.x, p.y)).toBe(p.label);
	});
	it('respects min_samples_leaf', () => {
		const t = learnNumericTree(simple.points, simple.classes, {
			maxDepth: Infinity,
			minSamplesLeaf: 2
		});
		for (const n of t.nodes)
			if (n.feature === null) expect(n.counts.reduce((a, c) => a + c, 0)).toBeGreaterThanOrEqual(2);
	});
	it('gives majority ties to the first class', () => {
		const tie = makePointSet([
			{ x: 0, y: 0, label: 'a' },
			{ x: 0, y: 0, label: 'b' }
		]);
		const t = learnNumericTree(tie.points, tie.classes, { maxDepth: 3, minSamplesLeaf: 1 });
		expect(t.nodes).toHaveLength(1);
		expect(predictNumericTree(t, 0, 0)).toBe('a');
	});
	it('never grows deeper than max_depth', () => {
		const data = generateClasses({ n: 200, shape: 'wave', noise: 0.1, seed: 3 });
		for (const d of [1, 2, 4, 8]) {
			const t = learnNumericTree(data.points, data.classes, { maxDepth: d, minSamplesLeaf: 1 });
			expect(numericTreeSize(t).depth).toBeLessThanOrEqual(d);
		}
	});
});

describe('numericTreeRegions', () => {
	it('tiles the bounds with boxes that predict their class', () => {
		const data = generateClasses({ n: 120, shape: 'circle', noise: 0, seed: 5 });
		const t = learnNumericTree(data.points, data.classes, { maxDepth: 4, minSamplesLeaf: 1 });
		const bounds = { x0: 0, x1: 1, y0: 0, y1: 1 };
		const boxes = numericTreeRegions(t, bounds);
		const area = boxes.reduce((a, b) => a + (b.x1 - b.x0) * (b.y1 - b.y0), 0);
		expect(area).toBeCloseTo(1, 9);
		expect(boxes.length).toBe(numericTreeSize(t).leaves);
		for (const b of boxes) {
			const cx = (b.x0 + b.x1) / 2;
			const cy = (b.y0 + b.y1) / 2;
			expect(predictNumericTree(t, cx, cy)).toBe(t.classes[b.label]);
		}
	});
});
