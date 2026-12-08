import { describe, expect, it } from 'vitest';
import {
	LOAN_DATA,
	LOAN_MODEL_1,
	MAMMAL_DATA,
	MAMMAL_TREE,
	MODEL_M1,
	MODEL_M2
} from './lecture-data';
import { postorderInternal, pruneNodes, reducedErrorPrune, removedBelow } from './prune';
import { parseDataset } from './text';
import { annotateTree } from './tree';
import { formatTreeText, parseTreeText } from './tree-text';

// The slide 76 records as the validation set.
const mammals = parseDataset(MAMMAL_DATA.replace('\ntest:\n', '\nvalidation:\n')).data!;
const tree = (text: string) => parseTreeText(text, mammals.attributes, mammals.classes).tree!;

describe('reduced-error pruning (Decision Trees, slide 85)', () => {
	it('prunes M1 to M2: the 4 legged node becomes Yes and validation accuracy rises from 7 to 9 of 10', () => {
		const result = reducedErrorPrune(tree(MODEL_M1), mammals, mammals.validation);
		expect(result.total).toBe(10);
		expect(result.initial).toBe(7);
		expect(result.steps).toEqual([
			{ node: 2, label: 'Yes', before: 7, after: 9, kept: true, pruned: [2] },
			{ node: 1, label: 'No', before: 9, after: 6, kept: false, pruned: [2] },
			{ node: 0, label: 'No', before: 9, after: 6, kept: false, pruned: [2] }
		]);
		expect(formatTreeText(result.tree, mammals.attributes)).toBe(
			formatTreeText(tree(MODEL_M2), mammals.attributes)
		);
		expect(result.diagnostics).toEqual([]);
	});

	it('keeps the slide 58 tree: replacing either node loses validation accuracy', () => {
		const result = reducedErrorPrune(tree(MAMMAL_TREE), mammals, mammals.validation);
		expect(result.steps.map((s) => [s.node, s.label, s.before, s.after, s.kept])).toEqual([
			[1, 'Yes', 7, 6, false],
			[0, 'No', 7, 6, false]
		]);
	});

	it('keeps a change that leaves the accuracy unchanged', () => {
		const loan = parseDataset(
			LOAN_DATA.replace(
				'\ntest:\nTest, No, Married, 80K, ?',
				'\nvalidation:\nv1, No, Married, 80K, No'
			)
		).data!;
		const model = parseTreeText(LOAN_MODEL_1, loan.attributes, loan.classes).tree!;
		const result = reducedErrorPrune(model, loan, loan.validation);
		expect(result.steps.every((s) => s.kept)).toBe(true);
		expect(result.tree.nodes).toHaveLength(1);
		expect(result.tree.nodes[0].label).toBe('No');
	});

	it('warns and prunes nothing without validation examples', () => {
		const result = reducedErrorPrune(tree(MODEL_M1), mammals, []);
		expect(result.steps).toEqual([]);
		expect(result.diagnostics[0].severity).toBe('warning');
		expect(result.tree.nodes).toHaveLength(7);
	});
});

describe('pruning helpers', () => {
	const m1 = annotateTree(tree(MODEL_M1), mammals, mammals.training);

	it('visits internal nodes children first', () => {
		expect(postorderInternal(m1)).toEqual([2, 1, 0]);
	});

	it('replaces subtrees by leaves with their most popular class', () => {
		const pruned = pruneNodes(m1, [1]);
		expect(formatTreeText(pruned, mammals.attributes)).toBe('Body Temp.?\n  Warm: No\n  Cold: No');
		expect(pruned.nodes[1].counts).toEqual([2, 3]);
		expect([...removedBelow(m1, [1])]).toEqual([2, 3, 4, 5]);
		expect([...removedBelow(m1, [])]).toEqual([]);
	});
});
