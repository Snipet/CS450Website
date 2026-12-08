import { describe, expect, it } from 'vitest';
import { CHART_ACTIVATIONS, CHART_SPECS, depthRows, readingsAt } from './activation-view';

describe('activation readings', () => {
	it('gives value and slope at z', () => {
		expect(CHART_ACTIVATIONS).toEqual(['sgn', 'sigmoid', 'relu']);
		expect(readingsAt(0).map((r) => [r.name, r.valueText, r.slopeText])).toEqual([
			['sgn', '−1', '0'],
			['sigmoid', '0.5000', '0.2500'],
			['ReLU', '0', '0']
		]);
		expect(readingsAt(2.2)[1].valueText).toBe('0.9002');
		expect(readingsAt(4)[1].slopeText).toBe('0.0177');
		expect(readingsAt(3)[2]).toMatchObject({ value: 3, slope: 1 });
	});

	it('draws sigmoid with ticks 0, 0.5, 1', () => {
		expect(CHART_SPECS.sigmoid.ticks).toEqual([0, 0.5, 1]);
		expect(CHART_SPECS.sgn.jumps).toEqual([0]);
	});

	it('multiplies the steepest slopes over n layers', () => {
		const rows = depthRows(10);
		expect(rows.map((r) => [r.name, r.power, r.productText, r.note])).toEqual([
			['sgn', '0¹⁰', '0', 'no signal at all'],
			['sigmoid', '0.25¹⁰', '9.54 × 10⁻⁷', '1 in 1,048,576'],
			['ReLU', '1¹⁰', '1', 'the signal survives (positive inputs)']
		]);
		expect(depthRows(30)[1].note).toBe('1 in 1.15 × 10¹⁸');
		expect(depthRows(1)[1].productText).toBe('0.25');
	});
});
