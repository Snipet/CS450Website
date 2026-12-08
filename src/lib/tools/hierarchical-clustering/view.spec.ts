import { describe, expect, it } from 'vitest';
import { parsePointsText } from '$lib/theory/clustering';
import { presetById } from './presets';
import { PARSE_OPTIONS } from './state';
import {
	clusterDepths,
	exactDigits,
	headerOf,
	hierInput,
	labelOf,
	matrixDigits,
	matrixMarks,
	mergeSegments,
	runHier,
	stepDigits
} from './view';

const runOf = (id: string, linkage = presetById(id)!.value.linkage) =>
	runHier(parsePointsText(presetById(id)!.value.points, PARSE_OPTIONS).data!, linkage);

describe('runHier', () => {
	const run = runOf('slide-41-min');
	it('reads the matrix and the points; names and short names', () => {
		expect(run.source).toBe('matrix');
		expect(run.names).toEqual(['p1', 'p2', 'p3', 'p4', 'p5', 'p6']);
		expect(run.short).toEqual(['1', '2', '3', '4', '5', '6']);
		expect(runOf('slide-41-min', 'ward').source).toBe('coordinates');
		expect(runOf('twenty-min').source).toBe('points');
		const only = parsePointsText('matrix:\n0\n1 0', PARSE_OPTIONS).data!;
		expect(hierInput(only).points).toBeNull();
		expect(runHier(only, 'min').names).toEqual(['1', '2']);
	});
	it('labels and headers', () => {
		const m = run.result.merges[2];
		expect(labelOf(run, m.cluster)).toBe('{2,3,5,6}');
		expect(headerOf(run, 0)).toBe('p1');
		expect(headerOf(run, m.cluster)).toBe('{2,3,5,6}');
	});
	it('matrixMarks: the smallest entry and its tie at a merge step, the new row at an update step', () => {
		const at = run.result.steps.findIndex((s) => s.kind === 'merge' && s.merge === 2);
		// Matrix order {1}, {2,5}, {3,6}, {4}: the pick is ({2,5}, {3,6}), the tie ({3,6}, {4}).
		expect(matrixMarks(run, at)).toEqual({ pair: [1, 2], ties: [[2, 3]], fresh: null });
		expect(matrixMarks(run, at + 1)).toEqual({ pair: null, ties: [], fresh: 1 });
		expect(matrixMarks(run, 0)).toEqual({ pair: null, ties: [], fresh: null });
	});
	it('mergeSegments: closest pair (MIN), farthest pair (MAX), all pairs, centroids', () => {
		const min = mergeSegments(run, 2).lines;
		expect(min).toEqual([[run.input.points![2], run.input.points![1]]]);
		const max = runOf('slide-41-max');
		const last = mergeSegments(max, 4).lines;
		expect(last).toHaveLength(1);
		const avg = runOf('slide-41-average');
		expect(mergeSegments(avg, 2).lines).toHaveLength(2);
		const ward = runOf('slide-41-ward');
		expect(mergeSegments(ward, 0).centroids).toHaveLength(2);
		expect(mergeSegments(run, 99)).toEqual({ lines: [], centroids: [] });
	});
	it('clusterDepths', () => {
		expect(clusterDepths(run.result).slice(6)).toEqual([1, 1, 2, 3, 4]);
	});
	it('matrixDigits keeps exact values and three significant digits', () => {
		expect(matrixDigits([0.11, 0.2, 0.15])).toBe(2);
		expect(matrixDigits([0.185, 0.26])).toBe(3);
		expect(matrixDigits([0.10198, 0.5])).toBe(3);
		expect(matrixDigits([0.0052, 0.06643])).toBe(5);
		expect(matrixDigits([0, 12])).toBe(0);
		expect(matrixDigits([])).toBe(2);
		expect(exactDigits([0.15, 0.22])).toBe(2);
		expect(exactDigits([0.185, 12])).toBe(3);
		expect(exactDigits([12.8817, 14.6])).toBe(4);
		expect(exactDigits([Math.SQRT2])).toBe(6);
		expect(stepDigits(run, 0)).toBe(2);
		expect(stepDigits(runOf('slide-41-average'), 6)).toBe(3);
		expect(stepDigits(run, 999)).toBe(2);
	});
});
