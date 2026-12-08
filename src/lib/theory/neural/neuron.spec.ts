import { describe, expect, it } from 'vitest';
import { MAX_INPUTS, checkNeuron, cleanSum, neuronOutput } from './neuron';

describe('a single neuron', () => {
	it('computes Hidden 1 of slide 9: sigmoid(2.2) = 0.90', () => {
		const r = neuronOutput({ w: [3.7, 3.7], b: -1.5, activation: 'sigmoid' }, [1.0, 0.0]);
		expect(r.products).toEqual([3.7, 0]);
		expect(r.dot).toBeCloseTo(3.7, 12);
		expect(r.total).toBeCloseTo(2.2, 12);
		expect(r.output.toFixed(2)).toBe('0.90');
	});

	it('computes Hidden 2 and the output of slide 9', () => {
		const h2 = neuronOutput({ w: [2.9, 2.9], b: -4.5, activation: 'sigmoid' }, [1.0, 0.0]);
		expect(h2.total).toBeCloseTo(-1.6, 12);
		expect(h2.output.toFixed(2)).toBe('0.17');
		const o = neuronOutput({ w: [4.5, -5.2], b: -2.0, activation: 'sigmoid' }, [0.9, 0.17]);
		expect(o.products[0]).toBeCloseTo(4.05, 12);
		expect(o.products[1]).toBeCloseTo(-0.884, 12);
		expect(o.total).toBeCloseTo(1.166, 12);
		expect(o.total.toFixed(2)).toBe('1.17');
		expect(o.output.toFixed(2)).toBe('0.76');
		expect(o.slope).toBeCloseTo(o.output * (1 - o.output), 12);
	});

	it('fires +1 only when the total is above 0 (slide 3)', () => {
		const umbrella = { w: [1, 3, 0.5], b: -2, activation: 'sgn' as const };
		expect(neuronOutput(umbrella, [0, 1, 0]).output).toBe(1);
		expect(neuronOutput(umbrella, [1, 0, 1]).total).toBe(-0.5);
		expect(neuronOutput(umbrella, [1, 0, 1]).output).toBe(-1);
		expect(neuronOutput({ ...umbrella, b: -1.5 }, [1, 0, 1]).output).toBe(-1); // total 0
		expect(neuronOutput(umbrella, [0, 1, 0]).slope).toBe(0);
	});

	it('reads a total that is 0 in decimals as 0, so sgn gives −1', () => {
		// 0.1×1 + 0.2×1 − 0.3 is 5.6e−17 in floating point.
		expect(0.1 + 0.2 - 0.3).toBeGreaterThan(0);
		const r = neuronOutput({ w: [0.1, 0.2], b: -0.3, activation: 'sgn' }, [1, 1]);
		expect(r.dot).toBe(0.3);
		expect(r.total).toBe(0);
		expect(r.output).toBe(-1);
		expect(neuronOutput({ w: [0.1, 0.2], b: -0.3, activation: 'relu' }, [1, 1]).output).toBe(0);
		expect(neuronOutput({ w: [0.1], b: 0, activation: 'sgn' }, [3]).products).toEqual([0.3]);
	});

	it('cleans floating-point noise from sums', () => {
		expect(cleanSum(0.1 + 0.2)).toBe(0.3);
		expect(cleanSum(0.1 + 0.2 - 0.3)).toBe(0);
		expect(Object.is(cleanSum(-1e-17), -0)).toBe(false);
		expect(cleanSum(-1.6000000000000003)).toBe(-1.6);
		expect(cleanSum(1.234567891234)).toBe(1.234567891);
		expect(cleanSum(12345678.9)).toBe(12345678.9);
		expect(cleanSum(Infinity)).toBe(Infinity);
		expect(cleanSum(NaN)).toBeNaN();
	});

	it('treats missing inputs as 0 and uses ReLU', () => {
		const r = neuronOutput({ w: [2, -1], b: 0.5, activation: 'relu' }, [1]);
		expect(r.total).toBe(2.5);
		expect(r.output).toBe(2.5);
		expect(neuronOutput({ w: [2], b: -3, activation: 'relu' }, [1]).output).toBe(0);
	});

	it('reports bad neurons as diagnostics', () => {
		expect(checkNeuron({ w: [1, 2], b: 0, activation: 'sgn' }, [1, 0])).toEqual([]);
		expect(checkNeuron({ w: [], b: 0, activation: 'sgn' }, [])[0].message).toMatch(/no inputs/);
		expect(checkNeuron({ w: [1, 2], b: 0, activation: 'sgn' }, [1])[0].message).toMatch(
			/1 inputs but 2 weights/
		);
		const many = Array.from({ length: MAX_INPUTS + 1 }, () => 1);
		expect(checkNeuron({ w: many, b: 0, activation: 'sgn' }, many)[0].message).toMatch(/At most/);
		expect(checkNeuron({ w: [NaN], b: 0, activation: 'sgn' }, [1])).toHaveLength(1);
		expect(checkNeuron({ w: [1], b: 5000, activation: 'sgn' }, [1])[0].severity).toBe('error');
	});
});
