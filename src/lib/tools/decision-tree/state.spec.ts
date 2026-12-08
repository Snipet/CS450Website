import { describe, expect, it } from 'vitest';
import { TENNIS_DATA, TENNIS_TREE } from '$lib/theory/trees';
import { decode, encode } from '$lib/url-state';
import {
	type DecisionTreeScenario,
	type DecisionTreeState,
	completeDecisionTreeState,
	defaultDecisionTreeState,
	defaultRegions,
	isSavedDecisionTreeState,
	isValidDataText,
	numberIn,
	wholeIn
} from './state';

describe('decision tree tool state', () => {
	it('opens on Play Tennis in the Build view', () => {
		const d = defaultDecisionTreeState();
		expect(d).toMatchObject({
			view: 'build',
			data: TENNIS_DATA,
			tree: TENNIS_TREE,
			measure: 'entropy'
		});
		expect(isSavedDecisionTreeState(d)).toBe(true);
		expect(defaultRegions().source).toBe('box');
	});

	it('accepts the LinkStates shape', () => {
		expect(isSavedDecisionTreeState({})).toBe(true);
		expect(isSavedDecisionTreeState({ preset: 'tennis-id3' })).toBe(true);
		expect(isSavedDecisionTreeState({ data: 'A, Class\nx, p', view: 'classify', tree: 'p' })).toBe(
			true
		);
		const s = completeDecisionTreeState({ data: 'A, Class\nx, p', measure: 'gini' });
		expect(s).toEqual({ ...defaultDecisionTreeState(), data: 'A, Class\nx, p', measure: 'gini' });
	});

	it('a link with a tree shows that tree', () => {
		expect(completeDecisionTreeState({ tree: 'Yes' }).source).toBe('text');
		expect(completeDecisionTreeState({ tree: 'Yes', source: 'learned' }).source).toBe('learned');
	});

	it('starts from a base scenario (a preset) and keeps saved fields', () => {
		const full: Partial<DecisionTreeState> = {
			...defaultDecisionTreeState(),
			view: 'impurity',
			counts: [3, 3]
		};
		delete full.steps;
		const base = full as DecisionTreeScenario;
		const s = completeDecisionTreeState({ steps: { build: 2 }, regions: { n: 50 } }, base);
		expect(s.view).toBe('impurity');
		expect(s.counts).toEqual([3, 3]);
		expect(s.steps).toEqual({ build: 2, classify: 0, prune: 0 });
		expect(s.regions.n).toBe(50);
	});

	it('rejects bad shapes and values', () => {
		for (const bad of [
			null,
			[],
			'x',
			{ view: 'nope' },
			{ data: 5 },
			{ data: 'A, Class\nx, ?' },
			{ algorithm: 'c45' },
			{ measure: 'chi' },
			{ criterion: 'ratio' },
			{ nominal: 'ternary' },
			{ thresholds: 'some' },
			{ maxDepth: -1 },
			{ maxDepth: 99 },
			{ minSplit: 1 },
			{ minLeaf: 0 },
			{ minGain: -0.1 },
			{ choices: [] },
			{ choices: { a: 5 } },
			{ decimals: 2 },
			{ open: 'x' },
			{ source: 'file' },
			{ tree: 7 },
			{ record: 'x' },
			{ record: [1] },
			{ regions: { n: 5 } },
			{ regions: { source: 'circle' } },
			{ regions: { noise: 0.9 } },
			{ regions: { depth: 1.5 } },
			{ regions: 'box' },
			{ counts: [1] },
			{ counts: [1, -1] },
			{ counts: [1, 2, 3, 4, 5, 6, 7] },
			{ uniform: 0 },
			{ steps: { build: -1 } },
			{ steps: 3 },
			{ preset: 7 }
		])
			expect(isSavedDecisionTreeState(bad), JSON.stringify(bad)).toBe(false);
	});

	it('survives the URL round trip', () => {
		const d = defaultDecisionTreeState();
		expect(decode(encode(d), isSavedDecisionTreeState)).toEqual(d);
		expect(decode('#v1.garbage', isSavedDecisionTreeState)).toBeNull();
	});

	it('clamps numbers', () => {
		expect(isValidDataText('A, Class\nx, p')).toBe(true);
		expect(isValidDataText(3)).toBe(false);
		expect(wholeIn(3.6, 0, 5)).toBe(4);
		expect(wholeIn(NaN, 1, 5)).toBe(1);
		expect(wholeIn(Infinity, 1, 5)).toBe(5);
		expect(wholeIn(-Infinity, 1, 5)).toBe(1);
		expect(numberIn(0.55, 0, 0.4)).toBe(0.4);
		expect(numberIn(NaN, 0, 1)).toBe(0);
	});
});
