import { describe, expect, it } from 'vitest';
import { hasErrors } from '$lib/theory/diagnostics';
import { TWENTY_GROUPINGS, cutAssignment, parsePointsText } from '$lib/theory/clustering';
import { HIER_PRESETS, matchPreset, presetById, presetWithText } from './presets';
import { PARSE_OPTIONS } from './state';
import { labelOf, runHier } from './view';

const runOf = (id: string) => {
	const p = presetById(id)!.value;
	return runHier(parsePointsText(p.points, PARSE_OPTIONS).data!, p.linkage);
};
const heights = (id: string, d: number) => runOf(id).result.merges.map((m) => m.height.toFixed(d));
const canon = (a: readonly number[]) => {
	const m = new Map<number, string>();
	return a.map((x) => (m.has(x) ? m.get(x)! : (m.set(x, 'ABCDEFGH'[m.size]), m.get(x)!))).join('');
};
const canonLetters = (s: string) => canon([...s].map((c) => c.charCodeAt(0)));

describe('hierarchical presets', () => {
	it('parse, cite, and match', () => {
		expect(new Set(HIER_PRESETS.map((p) => p.id)).size).toBe(HIER_PRESETS.length);
		for (const p of HIER_PRESETS) {
			expect(hasErrors(parsePointsText(p.value.points, PARSE_OPTIONS).diagnostics)).toBe(false);
			expect(p.cite).toBeDefined();
			expect(matchPreset(p.value)?.id).toBe(p.id);
		}
		expect(presetWithText(HIER_PRESETS[0].value.points)?.id).toBe('slide-41-min');
		expect(presetWithText('1 1')).toBeUndefined();
	});
	it('the numbers in the descriptions', () => {
		expect(heights('slide-41-min', 2)).toEqual(['0.11', '0.14', '0.15', '0.15', '0.22']);
		const min = runOf('slide-41-min');
		expect(min.result.order.map((i) => min.short[i]).join(' ')).toBe('3 6 2 5 4 1');
		expect(heights('slide-41-max', 2)).toEqual(['0.11', '0.14', '0.22', '0.34', '0.39']);
		expect(heights('slide-41-average', 3)).toEqual(['0.110', '0.140', '0.185', '0.260', '0.280']);
		expect(heights('slide-41-centroid', 3)).toEqual(['0.102', '0.143', '0.184', '0.239', '0.246']);
		expect(heights('slide-41-ward', 4)).toEqual(['0.0052', '0.0103', '0.0227', '0.0523', '0.0664']);
		const ward = runOf('slide-41-ward').result.merges;
		expect(ward.reduce((a, m) => a + m.height, 0).toFixed(4)).toBe('0.1569');
		const max = runOf('slide-41-max');
		expect(labelOf(max, max.result.merges[3].cluster)).toBe('{1,2,5}');
	});
	it('slides 7–8: MIN gives the two and four clusters, Ward the six', () => {
		const min = runOf('twenty-min').result;
		expect(canon(cutAssignment(min, 2))).toBe(canonLetters(TWENTY_GROUPINGS[2]));
		expect(canon(cutAssignment(min, 4))).toBe(canonLetters(TWENTY_GROUPINGS[4]));
		const ward = runOf('twenty-ward').result;
		expect(canon(cutAssignment(ward, 6))).toBe(canonLetters(TWENTY_GROUPINGS[6]));
	});
});
