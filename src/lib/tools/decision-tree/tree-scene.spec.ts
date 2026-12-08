import { describe, expect, it } from 'vitest';
import {
	LOAN_DATA,
	LOAN_MODEL_1,
	annotateTree,
	parseDataset,
	parseTreeText
} from '$lib/theory/trees';
import { NODE_H, NODE_H_COUNTS, V_GAP, textWidth, treeScene } from './tree-scene';

const loan = parseDataset(LOAN_DATA).data!;
const model1 = parseTreeText(LOAN_MODEL_1, loan.attributes, loan.classes).tree!;

describe('treeScene', () => {
	it('places every node level by level with edges and labels', () => {
		const scene = treeScene(model1, loan.attributes);
		expect(scene.nodes).toHaveLength(7);
		expect(scene.edges).toHaveLength(6);
		const root = scene.byId.get(0)!;
		const child = scene.byId.get(2)!;
		expect(child.y - root.y).toBe(NODE_H + V_GAP);
		expect(root.kind).toBe('internal');
		expect(scene.byId.get(1)!).toMatchObject({ kind: 'leaf', label: 'No', classIndex: 1 });
		expect(scene.edges.map((e) => e.label)).toEqual([
			'Yes',
			'No',
			'Single, Divorced',
			'< 80K',
			'> 80K',
			'Married'
		]);
		const e = scene.edges[0];
		expect(e.y1).toBe(root.y + root.h / 2);
		expect(e.lx).toBeCloseTo(e.x1 + (e.x2 - e.x1) * 0.72, 9);
		expect(scene.width).toBeGreaterThan(0);
		// Siblings do not overlap.
		const leaves = scene.nodes.filter((n) => n.kind === 'leaf').sort((a, b) => a.x - b.x);
		const sameRow = leaves.filter((n) => n.y === leaves[0].y);
		for (let i = 1; i < sameRow.length; i++)
			expect(sameRow[i].x - sameRow[i].w / 2).toBeGreaterThan(
				sameRow[i - 1].x + sameRow[i - 1].w / 2
			);
	});

	it('shows class counts on a second line', () => {
		const scene = treeScene(annotateTree(model1, loan, loan.training), loan.attributes, {
			counts: true
		});
		expect(scene.byId.get(0)!).toMatchObject({ sub: '3 Yes, 7 No', h: NODE_H_COUNTS });
		expect(textWidth('abcd', 10)).toBe(24);
	});
});
