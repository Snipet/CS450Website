import { describe, expect, it } from 'vitest';
import { DRILL_IDS, DRILL_LIST, DRILLS, practiceTitle, type DrillId } from '.';

describe('DRILLS', () => {
	it('lists every drill once, by its own id', () => {
		const ids = DRILL_LIST.map((d) => d.id);
		expect(new Set(ids).size).toBe(ids.length);
		expect(ids).toEqual([...DRILL_IDS]);
		expect(Object.keys(DRILLS)).toEqual(ids);
		for (const [id, d] of Object.entries(DRILLS)) expect(d.id).toBe(id);
	});

	it('gives every drill a "Practice:" title, a description, and a component that loads', async () => {
		for (const d of DRILL_LIST) {
			expect(d.title, d.id).toMatch(/^Practice: \S/);
			expect(d.description.length, d.id).toBeGreaterThan(20);
			expect(typeof (await d.load()).default, d.id).toBe('function');
		}
		// Compiling 17 drill components takes seconds on a busy machine.
	}, 30_000);

	it('titles one drill by its own title and several drills together', () => {
		expect(practiceTitle(['bayes-rule'])).toBe(DRILLS['bayes-rule'].title);
		const both: DrillId[] = ['clustering-k-means', 'clustering-linkage'];
		expect(practiceTitle(both)).toBe(
			`Practice: ${DRILLS['clustering-k-means'].title.slice(10)}; ${DRILLS['clustering-linkage'].title.slice(10)}`
		);
	});
});
