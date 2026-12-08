import { describe, expect, it } from 'vitest';
import { M1, M2, MAMMAL_TEST, MAMMAL_TRAINING } from '$lib/theory/learning';
import { layoutMammalTree, visitedIds } from './tree-layout';

describe('layoutMammalTree', () => {
	it('places M1’s 4 leaves left to right and its 3 tests above them', () => {
		const l = layoutMammalTree(M1);
		const leaves = l.nodes.filter((n) => n.leaf);
		expect(leaves.map((n) => n.leaf)).toEqual([
			'Mammals',
			'Non-mammals',
			'Non-mammals',
			'Non-mammals'
		]);
		expect(leaves.map((n) => n.x)).toEqual([...leaves.map((n) => n.x)].sort((a, b) => a - b));
		expect(l.nodes.filter((n) => !n.leaf)).toHaveLength(3);
		expect(l.links.map((x) => x.label)).toContain('Warm-blooded');
		const root = l.nodes.find((n) => n.id === 'r')!;
		expect(root.label).toBe('Body Temperature');
		for (const n of l.nodes) {
			expect(n.x).toBeGreaterThanOrEqual(0);
			expect(n.x).toBeLessThanOrEqual(l.width);
			expect(n.y).toBeLessThanOrEqual(l.height);
		}
	});
	it('centers a test over its children', () => {
		const l = layoutMammalTree(M2);
		const x = (id: string) => l.nodes.find((n) => n.id === id)!.x;
		expect(x('r.0')).toBe((x('r.0.0') + x('r.0.1')) / 2);
	});
});

describe('visitedIds', () => {
	it('follows a record to its leaf', () => {
		const human = MAMMAL_TEST[0];
		expect(visitedIds(M1, human)).toEqual(['r', 'r.0', 'r.0.0', 'r.0.0.1']);
		expect(visitedIds(M2, human)).toEqual(['r', 'r.0', 'r.0.0']);
		expect(visitedIds(M2, MAMMAL_TRAINING[4])).toEqual(['r', 'r.1']);
	});
});
