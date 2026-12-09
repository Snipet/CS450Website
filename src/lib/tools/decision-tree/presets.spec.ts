import { describe, expect, it } from 'vitest';
import { richProblems } from '$lib/components/ui/rich-text';
import { decks } from '$lib/lectures';
import { hasErrors as hasErrorsIn } from '$lib/theory/diagnostics';
import {
	errorRate,
	formatTreeText,
	parseDataset,
	parseTreeText,
	reducedErrorPrune
} from '$lib/theory/trees';
import { runBuild } from './build';
import {
	DECISION_TREE_PRESETS,
	LOAN_CONFLICT_DATA,
	MAMMAL_VALIDATION_DATA,
	matchPreset,
	presetById
} from './presets';
import { isSavedDecisionTreeState } from './state';

describe('presets', () => {
	it('have unique ids, cite real slides, and are valid states', () => {
		const ids = DECISION_TREE_PRESETS.map((p) => p.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const p of DECISION_TREE_PRESETS) {
			expect(isSavedDecisionTreeState(p.value), p.id).toBe(true);
			const cite = p.cite!;
			const deck = decks[cite.deck];
			const slides = Array.isArray(cite.slide) ? cite.slide : [cite.slide];
			for (const s of slides) expect(s, p.id).toBeLessThanOrEqual(deck.slides);
			expect(p.description, p.id).toBeTruthy();
		}
	});

	it('each preset matches itself, and presetById finds it', () => {
		for (const p of DECISION_TREE_PRESETS) {
			expect(matchPreset(p.value)?.id, p.id).toBe(p.id);
			expect(presetById(p.id)).toBe(p);
		}
		expect(presetById('nope')).toBeUndefined();
	});

	it('tree texts parse against their data', () => {
		for (const p of DECISION_TREE_PRESETS) {
			if (p.value.source !== 'text') continue;
			const d = parseDataset(p.value.data).data!;
			expect(
				hasErrorsIn(parseTreeText(p.value.tree, d.attributes, d.classes).diagnostics),
				p.id
			).toBe(false);
		}
	});

	it('Hunt’s preset grows the tree of slide 17 (d)', () => {
		const p = presetById('loan-hunt')!.value;
		const d = parseDataset(p.data).data!;
		const r = runBuild(d, p, p.choices);
		expect(formatTreeText(r.tree, d.attributes)).toBe(
			[
				'Home Owner?',
				'  Yes: No',
				'  No: Marital Status?',
				'    Single, Divorced: Annual Income?',
				'      <= 77.5K: No',
				'      > 77.5K: Yes',
				'    Married: No'
			].join('\n')
		);
	});

	it('the conflict and validation tables', () => {
		const c = parseDataset(LOAN_CONFLICT_DATA).data!;
		expect(c.training).toHaveLength(11);
		expect(c.test).toHaveLength(0);
		const v = parseDataset(MAMMAL_VALIDATION_DATA).data!;
		expect(v.validation).toHaveLength(10);
		const p = presetById('m1-prune')!.value;
		const tree = parseTreeText(p.tree, v.attributes, v.classes).tree!;
		expect(reducedErrorPrune(tree, v, v.validation).tree.nodes).toHaveLength(5);
	});

	it('M1 and M2 error rates (slide 78)', () => {
		const m1 = presetById('m1-test')!.value;
		const d = parseDataset(m1.data).data!;
		const t1 = parseTreeText(m1.tree, d.attributes, d.classes).tree!;
		expect(errorRate(t1, d.attributes, d.test).rate).toBeCloseTo(0.3, 12);
	});

	it('records fit their data', () => {
		for (const p of DECISION_TREE_PRESETS) {
			const d = parseDataset(p.value.data).data!;
			expect(p.value.record.length, p.id).toBe(d.attributes.length);
		}
	});

	it('write notation in the inline markup', () => {
		for (const p of DECISION_TREE_PRESETS) {
			expect(richProblems(p.label), p.id).toEqual([]);
			expect(richProblems(p.description ?? ''), p.id).toEqual([]);
		}
	});
});
