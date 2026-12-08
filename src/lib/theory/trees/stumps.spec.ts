import { describe, expect, it } from 'vitest';
import { ENSEMBLE_DATA } from './ensemble-data';
import {
	LABELS,
	MAX_POINTS_1D,
	bestStumps,
	constantSplitPoint,
	datasetOf,
	formatData1D,
	highlightData1D,
	learnStump,
	outOfBag,
	parseData1D,
	sampleFromX,
	sortSample,
	stumpErrors,
	stumpPredict,
	stumpText
} from './stumps';

const data = parseData1D(ENSEMBLE_DATA).data!;

describe('the 1-D data text format', () => {
	it('reads the slide 19 table', () => {
		expect(data.x).toEqual([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]);
		expect(data.y).toEqual([1, 1, 1, -1, -1, -1, -1, 1, 1, 1]);
		expect(parseData1D('X: 1, 2\nY: −1 1').data).toEqual({ x: [1, 2], y: [-1, 1] });
	});

	it('reports problems with spans', () => {
		const missing = parseData1D('x: 1 2');
		expect(missing.data).toBeNull();
		expect(missing.diagnostics[0].message).toMatch(/y line/);
		const label = parseData1D('x: 1 2\ny: 1 2');
		expect(label.diagnostics[0].message).toBe('y must be 1 or -1, not “2”.');
		expect(label.diagnostics[0].span).toEqual({ start: 12, end: 13, source: null });
		expect(parseData1D('x: 1 a\ny: 1 1').diagnostics[0].message).toBe('“a” is not a number.');
		expect(parseData1D('x: 1 2 3\ny: 1 1').diagnostics[0].message).toBe(
			'3 x values but 2 y values.'
		);
		expect(parseData1D('x: 1\ny: 1').diagnostics[0].message).toMatch(/at least 2/);
		expect(parseData1D('x: 1 2\nx: 3\ny: 1 1').diagnostics[0].message).toBe('A second x line.');
		expect(parseData1D('z: 1\nx: 1 2\ny: 1 1').diagnostics[0].message).toMatch(/Expected/);
		const many = Array.from({ length: MAX_POINTS_1D + 1 }, (_, i) => i);
		expect(
			parseData1D(`x: ${many.join(' ')}\ny: ${many.map(() => 1).join(' ')}`).diagnostics[0].message
		).toMatch(/At most/);
		expect(parseData1D('x'.repeat(5000)).data).toBeNull();
	});

	it('formats and highlights', () => {
		expect(formatData1D(data, 'c')).toBe(
			'# c\nx: 0.1 0.2 0.3 0.4 0.5 0.6 0.7 0.8 0.9 1\ny: 1 1 1 -1 -1 -1 -1 1 1 1'
		);
		expect(parseData1D(formatData1D(data)).data).toEqual(data);
		const tokens = highlightData1D('# c\nx: 0.5\ny: -1');
		expect(tokens.map((t) => t.className)).toEqual([
			'hl-comment',
			'hl-keyword',
			'hl-number',
			'hl-keyword',
			'hl-tok-2'
		]);
		expect(highlightData1D('x'.repeat(5000))).toEqual([]);
	});

	it('is a table for the trees engine', () => {
		const table = datasetOf(data);
		expect(table.classes).toEqual(LABELS.map(String));
		expect(table.attributes[0]).toMatchObject({ name: 'x', kind: 'numeric' });
		expect(table.training[3].label).toBe('-1');
	});
});

describe('decision stumps (slides 19–22)', () => {
	it('round 1 learns If x <= 0.35 then y = 1 (slide 21)', () => {
		const sample = sampleFromX(data, [0.1, 0.2, 0.2, 0.3, 0.4, 0.4, 0.5, 0.6, 0.9, 0.9])!;
		const stump = learnStump(data, sample);
		expect(stumpText(stump)).toEqual(['If x <= 0.35 then y = 1', 'If x > 0.35 then y = -1']);
		expect(stump.weighted).toBeCloseTo(0.551, 4);
		expect(stump.candidates.map((c) => c.threshold)).toEqual([0.15, 0.25, 0.35, 0.45, 0.55, 0.75]);
		expect(stump.candidates[2]).toMatchObject({ left: [4, 0], right: [2, 4] });
		expect(stump.ties).toEqual([]);
	});

	it('round 5 ties 0.35 with 0.8 and takes the smaller split point', () => {
		const stump = learnStump(
			data,
			sampleFromX(data, [0.1, 0.1, 0.2, 0.5, 0.6, 0.6, 0.6, 1, 1, 1])!
		);
		expect(stump.threshold).toBe(0.35);
		expect(stump.candidates[stump.ties[0]].threshold).toBe(0.8);
		expect(stump.weighted).toBeCloseTo(0.6897, 4);
	});

	it('a sample with one class gives a constant stump written at 0.05', () => {
		const stump = learnStump(data, sampleFromX(data, [0.1, 0.1, 0.3, 0.8, 0.9])!);
		expect(stump).toMatchObject({ constant: true, left: 1, right: 1, threshold: 0.05 });
		expect(stumpText(stump)[1]).toBe('If x > 0.05 then y = 1');
		expect(constantSplitPoint([3])).toBe(2.5);
		expect(constantSplitPoint([])).toBe(0);
	});

	it('predicts, and counts errors', () => {
		const rule = { threshold: 0.75, left: -1 as const, right: 1 as const, constant: false };
		expect(stumpPredict(rule, 0.75)).toBe(-1);
		expect(stumpPredict(rule, 0.8)).toBe(1);
		expect(stumpErrors(rule, data)).toEqual([0, 1, 2]);
	});

	it('the best single stump: x <= 0.35 or x <= 0.75, 70% (slide 19)', () => {
		const best = bestStumps(data);
		expect(best.accuracy).toBe(0.7);
		expect(best.stumps.map((s) => [s.threshold, s.left, s.right])).toEqual([
			[0.35, 1, -1],
			[0.75, -1, 1]
		]);
		expect(bestStumps({ x: [1, 2], y: [1, 1] }).stumps[0].constant).toBe(false);
		expect(bestStumps({ x: [1, 1], y: [1, -1] })).toMatchObject({ accuracy: 0.5 });
	});

	it('samples written as x values, sorted, and out of bag', () => {
		expect(sampleFromX(data, [0.35])).toBeNull();
		expect(sortSample(data, [3, 0, 3, 1])).toEqual([0, 1, 3, 3]);
		expect(outOfBag(5, [0, 0, 2])).toEqual([1, 3, 4]);
	});
});
