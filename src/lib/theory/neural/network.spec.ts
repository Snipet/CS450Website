import { describe, expect, it } from 'vitest';
import {
	XOR_NETWORK,
	checkNetwork,
	collapseLinear,
	forward,
	inputName,
	layerSizes,
	neuronName,
	parameterCount,
	parseLayerSizes,
	roundTo,
	withActivation,
	type Network
} from './network';

const INPUTS = [
	[0, 0],
	[0, 1],
	[1, 0],
	[1, 1]
];

describe('the slide 9 forward pass', () => {
	it('reproduces the slide for input (1, 0), rounding hidden outputs to 2 decimals', () => {
		const t = forward(XOR_NETWORK, [1, 0], { round: 2 });
		const [h1, h2] = t.layers[0];
		expect(h1.name).toBe('H1');
		expect(h1.products).toEqual([3.7, 0]);
		expect(h1.total).toBeCloseTo(2.2, 12);
		expect(h1.passed).toBe(0.9);
		expect(h2.total).toBeCloseTo(-1.6, 12);
		expect(h2.passed).toBe(0.17);
		const o = t.layers[1][0];
		expect(o.name).toBe('O');
		expect(o.inputs).toEqual([0.9, 0.17]);
		expect(o.products[0]).toBeCloseTo(4.05, 12);
		expect(o.products[1]).toBeCloseTo(-0.884, 12);
		expect(o.total).toBeCloseTo(1.166, 12);
		expect(o.total.toFixed(2)).toBe('1.17');
		expect(o.output).toBeCloseTo(0.762421, 6);
		expect(o.passed).toBe(0.76);
		expect(t.output[0]).toBe(o.output);
	});

	it('computes XOR: the rounded path and full precision (map E4)', () => {
		const rounded = INPUTS.map((x) => forward(XOR_NETWORK, x, { round: 2 }).output[0]);
		const exact = INPUTS.map((x) => forward(XOR_NETWORK, x).output[0]);
		[0.224088, 0.762421, 0.762421, 0.166866].forEach((v, i) =>
			expect(rounded[i]).toBeCloseTo(v, 6)
		);
		[0.225095, 0.764519, 0.764519, 0.168172].forEach((v, i) => expect(exact[i]).toBeCloseTo(v, 6));
		expect(exact.map((v) => (v > 0.5 ? 1 : 0))).toEqual([0, 1, 1, 0]);
		expect(forward(XOR_NETWORK, [1, 0]).layers[1][0].total).toBeCloseTo(1.177618, 6);
		// Notes: (0,0) ≈ 0.22, (1,1) ≈ 0.17.
		expect(rounded[0].toFixed(2)).toBe('0.22');
		expect(rounded[3].toFixed(2)).toBe('0.17');
	});

	it('rounds halves away from zero', () => {
		expect(roundTo(0.90025, 2)).toBe(0.9);
		expect(roundTo(0.125, 2)).toBe(0.13);
		expect(roundTo(-0.125, 2)).toBe(-0.13);
		expect(roundTo(1.005, 2)).toBe(1.01);
		expect(roundTo(2.5, 0)).toBe(3);
	});
});

describe('network shapes and names', () => {
	it('names neurons and inputs', () => {
		const net: Network = {
			inputs: 3,
			layers: [
				{ weights: [[1, 1, 1]], biases: [0], activation: 'relu' },
				{ weights: [[1]], biases: [0], activation: 'relu' },
				{ weights: [[1], [2]], biases: [0, 0], activation: 'sigmoid' }
			]
		};
		expect(neuronName(net, 0, 0)).toBe('H1.1');
		expect(neuronName(net, 1, 0)).toBe('H2.1');
		expect(neuronName(net, 2, 1)).toBe('O2');
		expect(neuronName(XOR_NETWORK, 0, 1)).toBe('H2');
		expect(inputName(net, 2)).toBe('x3');
		expect(inputName(XOR_NETWORK, 0)).toBe('x1');
		expect(layerSizes(net)).toEqual([3, 1, 1, 2]);
		expect(layerSizes(XOR_NETWORK)).toEqual([2, 2, 1]);
		const single: Network = {
			inputs: 1,
			layers: [{ weights: [[1]], biases: [0], activation: 'relu' }]
		};
		expect(neuronName(single, 0, 0)).toBe('O');
		const twoHidden: Network = {
			inputs: 1,
			layers: [
				{ weights: [[1], [1]], biases: [0, 0], activation: 'relu' },
				{ weights: [[1, 1]], biases: [0], activation: 'relu' }
			]
		};
		expect(neuronName(twoHidden, 0, 1)).toBe('H2');
	});

	it('counts the slide 7 network: 3×4 + 4×4 + 4×1 = 32 weights', () => {
		expect(parameterCount([3, 4, 4, 1])).toEqual({
			weights: 32,
			biases: 9,
			terms: [
				[3, 4],
				[4, 4],
				[4, 1]
			]
		});
		expect(parameterCount([2, 2, 1])).toMatchObject({ weights: 6, biases: 3 });
		expect(parameterCount([5])).toMatchObject({ weights: 0, biases: 0 });
	});

	it('parses typed layer sizes', () => {
		expect(parseLayerSizes('3 4 4 1').sizes).toEqual([3, 4, 4, 1]);
		expect(parseLayerSizes(' 3-4-4-1 ').sizes).toEqual([3, 4, 4, 1]);
		expect(parseLayerSizes('2, 2, 1').sizes).toEqual([2, 2, 1]);
		expect(parseLayerSizes('2x3x1').sizes).toEqual([2, 3, 1]);
		for (const bad of ['', '3', '3 0 1', '3 13 1', '3 a 1', '1 2 3 4 5 6 7 8 9', '2.5 1']) {
			const r = parseLayerSizes(bad);
			expect(r.sizes).toBeNull();
			expect(r.diagnostics[0].severity).toBe('error');
		}
	});

	it('replaces activations and checks shapes and numbers', () => {
		const lin = withActivation(XOR_NETWORK, 'linear');
		expect(lin.layers.map((l) => l.activation)).toEqual(['linear', 'linear']);
		expect(XOR_NETWORK.layers[0].activation).toBe('sigmoid');
		expect(checkNetwork(XOR_NETWORK)).toEqual([]);
		const bad: Network = {
			inputs: 2,
			layers: [{ weights: [[1]], biases: [0, 1], activation: 'relu' }]
		};
		expect(checkNetwork(bad)[0].message).toMatch(/wrong number/);
		const big = withActivation(XOR_NETWORK, 'relu');
		big.layers = [{ ...big.layers[0], biases: [5000, 0] }, big.layers[1]];
		expect(checkNetwork(big)[0].message).toMatch(/between/);
	});
});

describe('stacked linear layers collapse (slide 8)', () => {
	it('turns the slide 9 weights without activations into one weighted sum', () => {
		const lin = withActivation(XOR_NETWORK, 'linear');
		const one = collapseLinear(lin)!;
		expect(one.weights[0][0]).toBeCloseTo(1.57, 12);
		expect(one.weights[0][1]).toBeCloseTo(1.57, 12);
		expect(one.biases[0]).toBeCloseTo(14.65, 12);
		for (const x of INPUTS) {
			const direct = forward(lin, x).output[0];
			expect(one.weights[0][0] * x[0] + one.weights[0][1] * x[1] + one.biases[0]).toBeCloseTo(
				direct,
				12
			);
		}
		expect(collapseLinear(XOR_NETWORK)).toBeNull();
		expect(collapseLinear({ inputs: 2, layers: [] })).toBeNull();
	});

	it('collapses deeper networks with several outputs', () => {
		const net: Network = {
			inputs: 2,
			layers: [
				{
					weights: [
						[1, 2],
						[0, -1],
						[3, 1]
					],
					biases: [1, 0, -1],
					activation: 'linear'
				},
				{
					weights: [
						[1, 1, 1],
						[2, 0, -1]
					],
					biases: [0, 2],
					activation: 'linear'
				},
				{
					weights: [
						[1, -1],
						[0.5, 0.5]
					],
					biases: [1, 0],
					activation: 'linear'
				}
			]
		};
		const one = collapseLinear(net)!;
		for (const x of [
			[0.3, -2],
			[4, 1]
		]) {
			const direct = forward(net, x).output;
			direct.forEach((v, j) =>
				expect(one.weights[j][0] * x[0] + one.weights[j][1] * x[1] + one.biases[j]).toBeCloseTo(
					v,
					12
				)
			);
		}
	});
});
