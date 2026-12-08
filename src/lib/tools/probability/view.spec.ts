import { describe, expect, it } from 'vitest';
import { CAVITY_TOOTHACHE, DENTIST, TWO_DICE, parseJointText } from '$lib/theory/probability';
import { presetById } from './presets';
import {
	assignmentText,
	conditionalTitle,
	conditionalView,
	evidenceText,
	freeValuesText,
	normalizeChoices,
	rowMarks,
	rowText,
	selectTitle,
	sizeText,
	sumText,
	tableCounts,
	tableTitle
} from './view';

const ct = parseJointText(CAVITY_TOOTHACHE);
const dentist = parseJointText(DENTIST).joint!;
const dice = parseJointText(TWO_DICE);

describe('normalizeChoices', () => {
	it('drops unknown names and fills in defaults', () => {
		const base = presetById('marginals')!.value;
		const s = normalizeChoices(ct.joint!, {
			...base,
			keep: ['Nope'],
			query: ['Toothache', 'Cavity'],
			evidence: { Cavity: 'true', Toothache: 'maybe', Nope: 'x' },
			a: [3, 3, 1, 9],
			x: 'Nope',
			y: 'Cavity',
			given: ['Cavity', 'Nope'],
			order: ['Cavity'],
			row: 7
		});
		expect(s).toMatchObject({
			keep: ['Cavity'],
			query: ['Cavity', 'Toothache'],
			evidence: {},
			a: [1, 3],
			x: 'Cavity',
			y: 'Toothache',
			given: [],
			order: ['Cavity', 'Toothache'],
			row: 0
		});
		const ev = normalizeChoices(ct.joint!, {
			...base,
			query: ['Cavity'],
			evidence: { Cavity: 'true', Toothache: 'false' }
		});
		expect([ev.query, ev.evidence]).toEqual([['Cavity'], { Toothache: 'false' }]);
		const all = normalizeChoices(ct.joint!, {
			...base,
			query: [],
			evidence: { Cavity: 'true', Toothache: 'true' }
		});
		expect([all.query, all.evidence]).toEqual([['Cavity'], { Toothache: 'true' }]);
	});
});

describe('text helpers', () => {
	it('writes titles, sums and sizes as the slides do', () => {
		const j = ct.joint!;
		expect(tableTitle(j.variables)).toBe('P(Cavity, Toothache)');
		expect(assignmentText(j.variables, ['true', 'false'])).toBe('Cavity = true, Toothache = false');
		expect(sumText(ct.texts, [0, 1])).toBe('0.8 + 0.1');
		expect(sumText(ct.texts, [])).toBe('0');
		expect(sumText(dice.texts, [0, 1, 2, 3, 4, 5, 6, 7, 8])).toBe(
			'1/36 + 1/36 + 1/36 + … + 1/36 (9 terms)'
		);
		expect(sizeText(j)).toBe('2² = 4 atomic events, 3 independent numbers');
		expect(sizeText(dentist)).toBe('2³ = 8 atomic events, 7 independent numbers');
		expect(sizeText(parseJointText('A B\nx p 0.5\ny q 0.5\nz p 0').joint!)).toBe(
			'3 × 2 = 6 atomic events, 5 independent numbers'
		);
		expect(sizeText(parseJointText('X P\na 0.5\nb 0.5').joint!)).toBe(
			'2 atomic events, 1 independent number'
		);
		expect(sizeText(parseJointText('X P\na 1').joint!)).toBe(
			'1 atomic event, 0 independent numbers'
		);
		expect(rowText(j, 2)).toBe('true, false');
		expect(freeValuesText(j, { Cavity: 'false' }, 1)).toBe('Toothache = true');
		expect(freeValuesText(j, { Cavity: 'false', Toothache: 'true' }, 1)).toBe('the entry');
	});

	it('titles the slide 22 tables', () => {
		const { dist, stages } = conditionalView(ct.joint!, ['Toothache'], { Cavity: 'false' });
		expect(stages).toEqual(['select', 'total', 'renormalize']);
		expect(selectTitle(ct.joint!, dist)).toBe('Toothache, Cavity = false');
		expect(conditionalTitle(dist)).toBe('P(Toothache | Cavity = false)');
		expect(evidenceText(dist)).toBe('P(Cavity = false)');
		const none = conditionalView(ct.joint!, ['Cavity'], {});
		expect([conditionalTitle(none.dist), evidenceText(none.dist)]).toEqual([
			'P(Cavity)',
			'P(True)'
		]);
		expect(conditionalView(dentist, ['Cavity'], { Toothache: 'true' }).stages).toEqual([
			'select',
			'sum-out',
			'total',
			'renormalize'
		]);
	});
});

describe('rowMarks', () => {
	it('marks the atomic events summed, selected or chosen', () => {
		const j = ct.joint!;
		const m = presetById('marginals')!.value;
		expect(rowMarks(j, m, 0)).toEqual(['active', 'active', null, null]);
		expect(rowMarks(j, m, 1)).toEqual([null, null, 'active', 'active']);
		expect(rowMarks(j, presetById('normalization')!.value, 2)).toEqual([
			'selected',
			'selected',
			null,
			null
		]);
		expect(rowMarks(j, { ...m, tab: 'chain', row: 3 }, 0)).toEqual([null, null, null, 'active']);
		expect(rowMarks(j, { ...m, tab: 'events' }, 0)).toEqual([null, null, null, null]);
	});
});

describe('tableCounts (slides 26, 29)', () => {
	it('counts 7 against 1 + 2 × (1 + 1) = 5 for the dentist variables', () => {
		expect(tableCounts(dentist, 'Toothache', 'Catch', ['Cavity'])).toEqual({
			full: 7,
			fullText: '2 × 2 × 2 − 1 = 7',
			factored: 5,
			factoredText: '1 + 2 × (1 + 1) = 5'
		});
		const w = parseJointText(presetById('toothache-weather')!.value.table).joint!;
		expect(tableCounts(w, 'Toothache', 'Weather', [])).toMatchObject({
			fullText: '2 × 4 − 1 = 7',
			factoredText: '1 + 3 = 4'
		});
	});
});
