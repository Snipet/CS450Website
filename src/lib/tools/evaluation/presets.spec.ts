import { describe, expect, it } from 'vitest';
import { richProblems } from '$lib/components/ui/rich-text';
import { decks } from '$lib/lectures';
import { hasErrors } from '$lib/theory/diagnostics';
import { parseRecords } from '$lib/theory/learning';
import {
	EVALUATION_PRESETS,
	M1_RECORDS,
	baseEvaluationScenario,
	matchPreset,
	presetById,
	threeClassRecords
} from './presets';

describe('evaluation presets', () => {
	it('have unique ids, valid records, and citations within their decks', () => {
		const ids = EVALUATION_PRESETS.map((p) => p.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const p of EVALUATION_PRESETS) {
			expect(hasErrors(parseRecords(p.value.records).diagnostics)).toBe(false);
			const c = p.cite!;
			const last = typeof c.slide === 'number' ? c.slide : c.slide![1];
			expect(last).toBeLessThanOrEqual(decks[c.deck].slides);
		}
	});
	it('are matched back from their own scenarios', () => {
		for (const p of EVALUATION_PRESETS) expect(matchPreset(p.value)?.id).toBe(p.id);
	});
	it('stop matching after an edit', () => {
		expect(matchPreset({ ...presetById('kfold-5')!.value, folds: 3 })).toBeUndefined();
		expect(matchPreset({ ...presetById('m1-test')!.value, records: 'a b' })).toBeUndefined();
		expect(matchPreset({ ...presetById('cycle-tree')!.value, seed: 9 })).toBeUndefined();
	});
	it('write the mammal records with Class = 1 = Yes', () => {
		expect(M1_RECORDS.split('\n').slice(0, 2)).toEqual(['classes: Yes, No', 'Human: Yes No']);
		expect(baseEvaluationScenario().records).toBe(M1_RECORDS);
	});
	it('write 102 three-class records', () => {
		const data = parseRecords(threeClassRecords()).data!;
		expect(data.classes).toEqual(['red', 'green', 'blue']);
		expect(data.records).toHaveLength(102);
	});
	it('write notation in the inline markup', () => {
		for (const p of EVALUATION_PRESETS) {
			expect(richProblems(p.label), p.id).toEqual([]);
			expect(richProblems(p.description ?? ''), p.id).toEqual([]);
		}
	});
});
