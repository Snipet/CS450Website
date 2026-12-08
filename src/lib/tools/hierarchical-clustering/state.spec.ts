import { describe, expect, it } from 'vitest';
import { HIER_PRESETS } from './presets';
import { completeHierState, defaultHierState, isSavedHierState, isValidHierText } from './state';

describe('hierarchical URL state', () => {
	it('defaults to the slide 41 MIN preset', () => {
		const d = defaultHierState();
		expect(d).toMatchObject({ linkage: 'min', k: 4, step: 0 });
		expect(isSavedHierState(d)).toBe(true);
	});
	it('accepts a preset link and overrides', () => {
		expect(completeHierState({ preset: 'slide-41-ward' })).toMatchObject({ linkage: 'ward', k: 2 });
		expect(completeHierState({ preset: 'slide-41-ward', linkage: 'max', k: 3 })).toMatchObject({
			linkage: 'max',
			k: 3,
			points: HIER_PRESETS.find((p) => p.id === 'slide-41-ward')!.value.points
		});
		expect(completeHierState({ points: 'a: 0 0\nb: 1 1' }).points).toBe('a: 0 0\nb: 1 1');
	});
	it('rejects garbage', () => {
		for (const bad of [
			null,
			7,
			{ preset: 'x' },
			{ points: 'centroid: 1 1\n1 1' },
			{ linkage: 'single' },
			{ k: 0 },
			{ k: 31 },
			{ step: 1.5 }
		])
			expect(isSavedHierState(bad)).toBe(false);
		expect(isValidHierText('matrix:\n0\n1 0')).toBe(true);
		const many = Array.from({ length: 31 }, (_, i) => `${i} 0`).join('\n');
		expect(isValidHierText(many)).toBe(false);
	});
});
