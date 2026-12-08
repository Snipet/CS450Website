import { describe, expect, it } from 'vitest';
import { TENNIS_DATA, growForest, parseDataset } from '$lib/theory/trees';
import { describeForestStep } from './describe';
import { defaultRandomForestState } from './state';
import { buildTrace, chosenM, forestOptions, recordName, treeAtStep, treeStart } from './view';

const data = parseDataset(TENNIS_DATA).data!;

describe('random forest view helpers', () => {
	it('m from the subset choice (slides 41–42)', () => {
		expect(chosenM('sqrt', 1, 4)).toBe(2);
		expect(chosenM('log2', 1, 4)).toBe(3);
		expect(chosenM('all', 1, 4)).toBe(4);
		expect(chosenM('custom', 9, 4)).toBe(4);
		const s = defaultRandomForestState();
		expect(forestOptions(s, data)).toMatchObject({ trees: 5, m: 2, topK: null, bootstrap: true });
		expect(forestOptions({ ...s, randomize: 'top-k', topK: 3 }, data)).toMatchObject({
			m: null,
			topK: 3
		});
	});

	it('the build trace: a sample step, then a step per node, per tree', () => {
		const forest = growForest(data, { trees: 2, m: 2, seed: 1 });
		const trace = buildTrace(forest);
		expect(trace[0]).toEqual({ tree: 0, kind: 'sample' });
		expect(trace).toHaveLength(2 + forest.trees.reduce((s, t) => s + t.result.steps.length, 0));
		expect(trace[treeStart(trace, 1)]).toEqual({ tree: 1, kind: 'sample' });
		expect(treeStart(trace, 9)).toBe(0);
		const atRoot = treeAtStep(forest, trace[1]);
		expect(atRoot.current).toBe(0);
		expect(
			[...atRoot.pending].every((id) => forest.trees[0].result.tree.nodes[id].parent === 0)
		).toBe(true);
		expect(treeAtStep(forest, trace[0]).pending.has(0)).toBe(true);
		expect(treeAtStep(forest, undefined).current).toBeNull();
		expect(recordName(data, 2)).toBe('3');
	});

	it('step sentences', () => {
		const forest = growForest(data, { trees: 2, m: 2, seed: 1 });
		const trace = buildTrace(forest);
		expect(describeForestStep(forest, data, trace[0])).toMatch(
			/^Tree 1 of 2: draw a bootstrap sample of 14 records with replacement: \d+ distinct records; out of bag: /
		);
		expect(describeForestStep(forest, data, trace[1])).toMatch(
			/^Tree 1, node 1 \(14 records: \d+ Yes, \d+ No\): draw m = 2 of 4 features: \w+ and \w+; best: /
		);
		const leaf = trace.find(
			(s) => s.kind === 'node' && forest.trees[s.tree].result.steps[s.node].kind === 'leaf'
		);
		expect(describeForestStep(forest, data, leaf)).toMatch(/a leaf (Yes|No)\.$/);
		const single = trace.find(
			(s) => s.kind === 'node' && forest.trees[s.tree].result.steps[s.node].rows.length === 1
		);
		if (single) expect(describeForestStep(forest, data, single)).toMatch(/\(1 record: /);
		const all = growForest(data, { trees: 1, bootstrap: false, topK: 2, seed: 1 });
		const t2 = buildTrace(all);
		expect(describeForestStep(all, data, t2[0])).toBe(
			'Tree 1 of 1: all 14 records, without a bootstrap sample.'
		);
		expect(describeForestStep(all, data, t2[1])).toMatch(
			/choose one of the top 2 splits at random/
		);
		expect(describeForestStep(all, data, undefined)).toBe('No trees.');
	});
});
