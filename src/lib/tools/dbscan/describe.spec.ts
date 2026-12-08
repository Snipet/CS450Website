import { describe, expect, it } from 'vitest';
import { parsePointsText } from '$lib/theory/clustering';
import { describeResult, describeStep } from './describe';
import { presetById } from './presets';
import { PARSE_OPTIONS } from './state';
import { runDb } from './view';

const runOf = (id: string, patch = {}) => {
	const p = { ...presetById(id)!.value, ...patch };
	return runDb(parsePointsText(p.points, PARSE_OPTIONS).data!, p);
};

describe('describeStep (golden, slide 46)', () => {
	const run = runOf('slide-46');
	const say = (i: number) => describeStep(run, i);
	it('every kind of step', () => {
		expect(say(0)).toBe(
			'A: 4 points within Eps = 1 (A, B, C and D), itself included; at least MinPts = 4: core.'
		);
		expect(say(8)).toBe(
			'Bd: 2 points within Eps = 1 (H and Bd), itself included; fewer than MinPts = 4: not core.'
		);
		expect(say(11)).toBe('Bd is not core, but within Eps of core point H (distance 0.92): border.');
		expect(say(12)).toBe('N1 is not core and no core point is within Eps: noise.');
		expect(say(14)).toBe(
			'Link core points within Eps: cluster 1 is the connected group A, B, C, D, E, F, G and H (8 core points).'
		);
		expect(say(15)).toBe('Attach border point Bd to cluster 1 (through core point H).');
		expect(say(16)).toBe('1 cluster; noise: N1 and N2 (discarded).');
		expect(say(99)).toBe('No points.');
		expect(describeResult(run)).toBe(
			'8 core points, 1 border point, 2 noise; 1 cluster of 9 points.'
		);
	});
	it('no clusters and no noise', () => {
		const none = runOf('slide-46', { eps: 0.1 });
		expect(describeStep(none, none.result.steps.length - 1)).toMatch(/^No clusters; noise:/);
		expect(describeResult(none)).toMatch(/0 clusters\.$/);
		const all = runOf('slide-46', { eps: 10, minPts: 1 });
		expect(describeStep(all, all.result.steps.length - 1)).toBe('1 cluster; no noise.');
	});
});
