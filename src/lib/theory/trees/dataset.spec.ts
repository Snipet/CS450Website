import { describe, expect, it } from 'vitest';
import {
	attributeIndex,
	classCounts,
	classTone,
	countsText,
	formatMeasure,
	majority,
	majorityTied,
	makeDataset,
	numberText,
	valueText
} from './dataset';

describe('number formatting', () => {
	it('numberText trims zeros and writes a minus sign', () => {
		expect(numberText(97.5)).toBe('97.5');
		expect(numberText((0.3 + 0.4) / 2)).toBe('0.35');
		expect(numberText(125)).toBe('125');
		expect(numberText(-0.5)).toBe('−0.5');
		expect(numberText(Infinity)).toBe('∞');
		expect(numberText(-Infinity)).toBe('−∞');
		expect(numberText(NaN)).toBe('–');
	});

	it('formatMeasure prints 3 decimals unless fewer are exact (slides 35, 47, 49)', () => {
		expect(formatMeasure(0.940285958)).toBe('0.940');
		expect(formatMeasure(0.24675)).toBe('0.247');
		expect(formatMeasure(0.5)).toBe('0.5');
		expect(formatMeasure(1)).toBe('1');
		expect(formatMeasure(0)).toBe('0');
		expect(formatMeasure(0.32)).toBe('0.32');
		expect(formatMeasure(0.0817042, 4)).toBe('0.0817');
		expect(formatMeasure(NaN)).toBe('–');
	});
});

describe('values and classes', () => {
	const d = makeDataset({
		attributes: ['Outlook', { name: 'Income', unit: 'K' }],
		className: 'Play?',
		classes: ['Yes'],
		training: [
			{ values: ['Sunny', 125], label: 'No' },
			{ values: ['Rain', 90], label: 'Yes' },
			{ values: ['Rain', null], label: 'Yes' }
		],
		test: [{ id: 't', values: ['Sunny', 80], label: null }]
	});

	it('makeDataset infers kinds, values, classes, ids, and order', () => {
		expect(d.attributes).toEqual([
			{ name: 'Outlook', kind: 'categorical', values: ['Sunny', 'Rain'], unit: '' },
			{ name: 'Income', kind: 'numeric', values: [], unit: 'K' }
		]);
		expect(d.classes).toEqual(['Yes', 'No']);
		expect(d.training.map((e) => e.id)).toEqual(['1', '2', '3']);
		expect(d.test[0].id).toBe('t');
		expect(d.order).toEqual([0, 1]);
		expect(attributeIndex(d, 'Income')).toBe(1);
		expect(attributeIndex(d, 'Nope')).toBe(-1);
		expect(() =>
			makeDataset({ attributes: ['A'], training: [{ values: [1, 2], label: 'x' }] })
		).toThrow();
		expect(() =>
			makeDataset({
				attributes: [{ name: 'A', kind: 'numeric' }],
				training: [{ values: ['x'], label: 'x' }]
			})
		).toThrow();
		expect(() => makeDataset({ attributes: ['A'], order: ['B'], training: [] })).toThrow();
		expect(makeDataset({ attributes: ['A', 'B'], order: ['B'], training: [] }).order).toEqual([
			1, 0
		]);
	});

	it('valueText writes units and ?', () => {
		expect(valueText(d.attributes[1], 125)).toBe('125K');
		expect(valueText(d.attributes[0], 'Rain')).toBe('Rain');
		expect(valueText(d.attributes[0], null)).toBe('?');
		expect(valueText(undefined, 3)).toBe('3');
	});

	it('class counts, weighted counts, and the majority with ties to the first class', () => {
		expect(classCounts(d.classes, d.training)).toEqual([2, 1]);
		expect(classCounts(d.classes, d.training, [1, 2, 0.5])).toEqual([2.5, 1]);
		expect(classCounts(d.classes, d.test)).toEqual([0, 0]);
		expect(majority(['Yes', 'No'], [2, 2])).toBe('Yes');
		expect(majority(['Yes', 'No'], [1, 3])).toBe('No');
		expect(majority(['Yes', 'No'], [0, 0])).toBeNull();
		expect(majorityTied([2, 2])).toBe(true);
		expect(majorityTied([1, 2])).toBe(false);
		expect(majorityTied([0, 0])).toBe(false);
		expect(countsText(['Yes', 'No'], [9, 5])).toBe('9 Yes, 5 No');
	});

	it('class tones: green, orange, then the rest of the palette', () => {
		expect([0, 1, 2, 3, 4, 5, 6].map(classTone)).toEqual([1, 2, 0, 3, 4, 5, 1]);
		expect(classTone(-1)).toBe(0);
	});
});
