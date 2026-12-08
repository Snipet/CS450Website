import { describe, expect, it } from 'vitest';
import { parsePointsText } from '$lib/theory/clustering';
import { describeStep, linkageName, proximityText, updateText } from './describe';
import { presetById } from './presets';
import { PARSE_OPTIONS } from './state';
import { runHier, stepDigits } from './view';

const runOf = (id: string) => {
	const p = presetById(id)!.value;
	return runHier(parsePointsText(p.points, PARSE_OPTIONS).data!, p.linkage);
};

describe('describeStep (golden, slides 41–42)', () => {
	const run = runOf('slide-41-min');
	const say = (i: number) => describeStep(run, i, stepDigits(run, i));
	it('MIN', () => {
		expect(say(0)).toBe(
			'Compute the proximity matrix (the distances given) and let each of the 6 points be a cluster.'
		);
		expect(say(1)).toBe(
			'Merge the two closest clusters: MIN({3},{6}) = 0.11 is the smallest entry.'
		);
		expect(say(2)).toBe(
			'Update the proximity matrix with the distances from {3,6}: MIN({3,6},{1}) = min(0.22, 0.23) = 0.22; MIN({3,6},{2}) = min(0.15, 0.25) = 0.15; MIN({3,6},{4}) = min(0.15, 0.22) = 0.15; MIN({3,6},{5}) = min(0.28, 0.39) = 0.28.'
		);
		expect(say(3)).toBe(
			'Merge the two closest clusters: MIN({2},{5}) = 0.14 is the smallest entry.'
		);
		expect(say(5)).toBe(
			'Merge the two closest clusters: MIN({3,6},{2,5}) = 0.15 is the smallest entry (tied with MIN({3,6},{4}) = 0.15; the pair that comes first in the matrix is merged).'
		);
		expect(say(11)).toBe('Only a single cluster remains: stop after 5 merges.');
		expect(describeStep(run, 99, 2)).toBe('No steps.');
	});
	it('the other linkages', () => {
		const avg = runOf('slide-41-average');
		expect(describeStep(avg, 6, stepDigits(avg, 6))).toBe(
			'Update the proximity matrix with the distances from {3,4,6}: AVG({3,4,6},{1}) = (0.22 + 0.37 + 0.23) / 3 = 0.273; AVG({3,4,6},{2,5}) = (0.15 + 0.28 + 0.20 + 0.29 + 0.25 + 0.39) / 6 = 0.260.'
		);
		const ward = runOf('slide-41-ward');
		expect(describeStep(ward, 0, 5)).toMatch(
			/^Compute the proximity matrix \(Ward: the increase in SSE/
		);
		expect(describeStep(ward, 1, stepDigits(ward, 1))).toBe(
			'Merge the two closest clusters: ΔSSE({3},{6}) = 0.00520 is the smallest entry.'
		);
		const cen = runOf('slide-41-centroid');
		expect(describeStep(cen, 1, stepDigits(cen, 1))).toBe(
			'Merge the two closest clusters: d(c{3}, c{6}) = 0.102 is the smallest entry.'
		);
		const twenty = runOf('twenty-min');
		expect(describeStep(twenty, 0, 2)).toMatch(/Euclidean distances of the points/);
		expect(describeStep(twenty, 2, 2)).toMatch(/; and \d+ more\.$/);
	});
	it('helpers', () => {
		expect(proximityText('max', '{1}', '{2}')).toBe('MAX({1},{2})');
		expect(linkageName('average')).toBe('Group average');
		const ward = runOf('slide-41-ward');
		const u = ward.result.steps[2].updates![0];
		expect(updateText(ward, ward.result.merges[0].cluster, u, 5)).toMatch(
			/^ΔSSE\(\{3,6\},\{1\}\) = 0\.\d{5}$/
		);
	});
	it('writes MIN parts with the decimals of the value (large distances too)', () => {
		// Regression: parts were cut to three significant digits ("min(12.9, 14.6) = 12.88").
		const twenty = runOf('twenty-min');
		let checked = 0;
		twenty.result.steps.forEach((s, i) => {
			if (s.kind !== 'update') return;
			const d = stepDigits(twenty, i);
			const cluster = twenty.result.merges[s.merge!].cluster;
			for (const u of s.updates ?? []) {
				const m = /= min\(([^)]*)\) = (\S+)$/.exec(updateText(twenty, cluster, u, d))!;
				const parts = m[1].split(', ');
				expect(parts).toContain(m[2]);
				expect(Math.min(...parts.map(Number))).toBe(Number(m[2]));
				checked++;
			}
		});
		expect(checked).toBeGreaterThan(100);
	});
});
