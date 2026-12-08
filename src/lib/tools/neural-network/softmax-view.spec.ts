import { describe, expect, it } from 'vitest';
import { expText, lossCurve, lossText, softmaxView } from './softmax-view';

describe('softmax table', () => {
	it('prints the slide 12 table', () => {
		const v = softmaxView(['Cat', 'Dog', 'Truck'], [2, 1, -1], 1);
		expect(v.rows.map((r) => [r.name, r.score, r.exp, r.probability, r.chart])).toEqual([
			['Cat', '2.0', '7.39', '0.705', '0.71'],
			['Dog', '1.0', '2.72', '0.259', '0.26'],
			['Truck', '−1.0', '0.37', '0.035', '0.04']
		]);
		expect(v.total).toBe('10.48');
		expect(v.roundedSum).toBe('0.999');
		expect(v.winner).toBe('Cat');
	});

	it('shows z / T and very small or large numbers', () => {
		const v = softmaxView(['', 'b'], [50, -50], 0.1);
		expect(v.rows[0].name).toBe('Class 1');
		expect(v.rows[0].scaled).toBe('500');
		expect(v.rows[0].exp).toMatch(/× 10²¹⁷$/);
		expect(v.rows[1].exp).toMatch(/× 10⁻²¹⁸$/);
		expect(v.rows[1].probability).toBe('0.000');
		expect(expText(0)).toBe('0.00');
		expect(expText(0.004)).toBe('0.004');
		expect(expText(0.0004)).toBe('4.00 × 10⁻⁴');
	});

	it('writes the loss and draws the −ln p curve', () => {
		expect(lossText(0.7053845126982412)).toBe('−ln(0.705) = 0.35');
		expect(lossText(0.035119)).toBe('−ln(0.035) = 3.35');
		expect(lossText(0)).toBe('−ln(0.000) = ∞');
		expect(lossText(0.0001)).toBe('−ln(1.0 × 10⁻⁴) = 9.21');
		const c = lossCurve();
		expect(c).toHaveLength(99);
		expect(c[0][0]).toBe(0.02);
		expect(c[0][1]).toBeCloseTo(3.912023, 6);
		expect(c[98]).toEqual([1, 0]);
	});
});
