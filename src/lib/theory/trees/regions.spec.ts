import { describe, expect, it } from 'vitest';
import { learnTree } from './learn';
import { FIGURE_4_20_DATA, FIGURE_4_20_TREE, TENNIS_DATA } from './lecture-data';
import {
	MAX_SAMPLE,
	RULE_BOUNDS,
	clipLine,
	decisionRegions,
	errorCurve,
	isNumeric,
	leastSquaresLine,
	lineErrors,
	lineSide,
	pointsOf,
	ruleClass,
	sampleDataset
} from './regions';
import { parseDataset } from './text';
import { errorRate } from './tree';
import { parseTreeText } from './tree-text';

const fig = parseDataset(FIGURE_4_20_DATA).data!;
const unit = { x0: 0, x1: 1, y0: 0, y1: 1 };

describe('decision regions (Decision Trees, slide 95)', () => {
	const t = parseTreeText(FIGURE_4_20_TREE, fig.attributes, fig.classes).tree!;

	it('the Figure 4.20 tree splits the unit square into four boxes', () => {
		const { regions, diagnostics } = decisionRegions(t, 'x', 'y', unit);
		expect(diagnostics).toEqual([]);
		expect(regions.map((r) => [r.x0, r.x1, r.y0, r.y1, r.label])).toEqual([
			[0, 0.43, 0, 0.47, '▽'],
			[0, 0.43, 0.47, 1, '○'],
			[0.43, 1, 0, 0.33, '○'],
			[0.43, 1, 0.33, 1, '▽']
		]);
	});

	it('classifies the 15 points with leaf counts 4/0, 0/4, 0/3, 4/0', () => {
		expect(errorRate(t, fig.attributes, fig.training).rate).toBe(0);
	});

	it('greedy learning on the points fits them with a different tree: x < 0.43 has almost no gain at the root', () => {
		const learned = learnTree(fig, { measure: 'gini' });
		expect(errorRate(learned.tree, fig.attributes, fig.training).rate).toBe(0);
		expect(learned.tree.nodes[0].condition).toBeNull();
		const root = learned.steps[0].candidates[0];
		const at = root.positions!.find((p) => Math.abs(p.threshold! - 0.42) < 1e-9)!;
		expect(at.gain).toBeLessThan(0.01);
		expect(learned.steps[0].split!.threshold).toBeCloseTo(0.905, 9);
	});

	it('reports trees that test other attributes or values', () => {
		const tennis = parseDataset(TENNIS_DATA).data!;
		const tt = learnTree(tennis).tree;
		expect(decisionRegions(tt, 'x', 'y', unit).diagnostics[0].message).toMatch(/tests “Outlook”/);
		const groups = parseTreeText('x?\n  a: p\n  b: q').tree!;
		expect(decisionRegions(groups, 'x', 'y', unit).diagnostics[0].message).toMatch(
			/not a threshold/
		);
	});
});

describe('linear boundaries (slides 93–94)', () => {
	it('least squares separates the straight boundary of slide 93 well and the box of slide 94 badly', () => {
		const linear = sampleDataset({ rule: 'linear', n: 200, seed: 1 });
		const pts = pointsOf(linear, linear.training, 'X1', 'X2');
		const line = leastSquaresLine(pts)!;
		expect(lineErrors(line, pts) / pts.length).toBeLessThan(0.05);
		const box = sampleDataset({ rule: 'box', n: 200, seed: 1 });
		const boxPts = pointsOf(box, box.training, 'X1', 'X2');
		expect(lineErrors(leastSquaresLine(boxPts)!, boxPts) / boxPts.length).toBeGreaterThan(0.1);
		const tree = learnTree(box, { measure: 'gini', maxDepth: 2 }).tree;
		expect(errorRate(tree, box.attributes, box.training).rate).toBe(0);
	});

	it('lineSide, clipLine, and degenerate inputs', () => {
		const diag = { w0: 0, w1: -1, w2: 1 };
		expect(lineSide(diag, 0, 1)).toBe(1);
		expect(lineSide(diag, 1, 0)).toBe(-1);
		expect(clipLine(diag, unit)).toEqual([
			{ x: 0, y: 0 },
			{ x: 1, y: 1 }
		]);
		expect(clipLine({ w0: -5, w1: 1, w2: 0 }, unit)).toBeNull();
		expect(leastSquaresLine([{ x: 0, y: 0, t: 1 }])).toBeNull();
		expect(
			leastSquaresLine([
				{ x: 0, y: 0, t: 1 },
				{ x: 1, y: 1, t: 1 },
				{ x: 2, y: 2, t: 1 }
			])
		).toBeNull();
	});

	it('the true boundaries read from the slides', () => {
		expect(ruleClass('linear', 0, 1)).toBe('green');
		expect(ruleClass('linear', 0, -1)).toBe('yellow');
		expect(ruleClass('box', 0, 0)).toBe('yellow');
		expect(ruleClass('box', -1.5, 0)).toBe('green');
		expect(ruleClass('box', 0, 1.5)).toBe('green');
		expect(RULE_BOUNDS).toEqual({ x0: -2, x1: 2, y0: -2, y1: 2 });
	});

	it('generated data: seeded, capped, with label noise and a test set', () => {
		const a = sampleDataset({ rule: 'box', n: 50, seed: 9, noise: 0.2 });
		expect(sampleDataset({ rule: 'box', n: 50, seed: 9, noise: 0.2 })).toEqual(a);
		expect(a.training).toHaveLength(50);
		expect(a.test).toHaveLength(50);
		const wrong = a.training.filter(
			(e) => e.label !== ruleClass('box', e.values[0] as number, e.values[1] as number)
		);
		expect(wrong.length).toBeGreaterThan(0);
		expect(sampleDataset({ rule: 'linear', n: 10_000, seed: 1 }).training).toHaveLength(MAX_SAMPLE);
		expect(a.attributes.every(isNumeric)).toBe(true);
		expect(pointsOf(a, a.training, 'X1', 'Nope')).toEqual([]);
	});
});

describe('error against tree size (slide 73)', () => {
	it('training error falls as the tree grows; with noise, test error does not', () => {
		const d = sampleDataset({ rule: 'box', n: 150, seed: 4, noise: 0.15 });
		const curve = errorCurve(d, { measure: 'gini' }, 12);
		expect(curve[0]).toMatchObject({ maxDepth: 0, nodes: 1, leaves: 1 });
		for (let i = 1; i < curve.length; i++)
			expect(curve[i].training).toBeLessThanOrEqual(curve[i - 1].training + 1e-12);
		const last = curve[curve.length - 1];
		expect(last.training).toBe(0);
		const bestTest = Math.min(...curve.map((c) => c.test));
		expect(last.test).toBeGreaterThan(bestTest);
	});
});
