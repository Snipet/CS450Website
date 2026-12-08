import { describe, expect, it } from 'vitest';
import { XOR_NETWORK } from '$lib/theory/neural';
import {
	SLIDE_WEIGHTS,
	collapseOf,
	computedAt,
	computesXor,
	describeForwardStep,
	forwardSteps,
	inputIndex,
	longName,
	networkFromWeights,
	neuronFormula,
	rowsDoneAt,
	totalText,
	truthRows,
	valueText
} from './forward';

const net = networkFromWeights(SLIDE_WEIGHTS, 'sigmoid');

describe('the slide 9 network from nine weights', () => {
	it('is the engine’s XOR network', () => {
		expect(net.layers.map((l) => [l.weights, l.biases])).toEqual(
			XOR_NETWORK.layers.map((l) => [l.weights, l.biases])
		);
		expect(networkFromWeights(SLIDE_WEIGHTS, 'relu').layers[1].activation).toBe('relu');
		expect(networkFromWeights([], 'linear').layers[0].weights).toEqual([
			[0, 0],
			[0, 0]
		]);
		expect(inputIndex('x10')).toBe(2);
	});
});

describe('forward-pass steps', () => {
	it('has the inputs and three neurons per input', () => {
		const one = forwardSteps(net, 'x10', true);
		expect(one.map((s) => [s.kind, s.layer, s.index])).toEqual([
			['input', -1, -1],
			['neuron', 0, 0],
			['neuron', 0, 1],
			['neuron', 1, 0]
		]);
		const all = forwardSteps(net, 'all', true);
		expect(all).toHaveLength(16);
		expect(all.map((s) => s.input)).toEqual([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]);
	});

	it('writes each step as the slide does', () => {
		const s = forwardSteps(net, 'x10', true);
		expect(describeForwardStep(s[0], net, 'sigmoid', true)).toBe(
			'Input (1, 0): x1 = 1.0, x2 = 0.0. The constant input 1 carries each neuron’s bias.'
		);
		expect(describeForwardStep(s[1], net, 'sigmoid', true)).toBe(
			'Hidden 1: sigmoid(1.0×3.7 + 0.0×3.7 + 1×(−1.5)) = sigmoid(2.2) = 0.90. The next layer uses 0.90 (rounded, as on the slide).'
		);
		expect(describeForwardStep(s[2], net, 'sigmoid', true)).toMatch(
			/^Hidden 2: sigmoid\(1\.0×2\.9 \+ 0\.0×2\.9 \+ 1×\(−4\.5\)\) = sigmoid\(−1\.6\) = 0\.17\./
		);
		expect(describeForwardStep(s[3], net, 'sigmoid', true)).toBe(
			'Output: sigmoid(0.90×4.5 + 0.17×(−5.2) + 1×(−2.0)) = sigmoid(1.17) = 0.76. Input (1, 0) → 0.76: above 0.5, “yes”.'
		);
	});

	it('shows full precision with four decimals', () => {
		const s = forwardSteps(net, 'x10', false);
		expect(describeForwardStep(s[1], net, 'sigmoid', false)).toBe(
			'Hidden 1: sigmoid(1.0×3.7 + 0.0×3.7 + 1×(−1.5)) = sigmoid(2.2) = 0.9002.'
		);
		const out = s[3].trace.layers[1][0];
		expect(neuronFormula(out, 'sigmoid', false)).toBe(
			'sigmoid(0.9002×4.5 + 0.1680×(−5.2) + 1×(−2.0)) = sigmoid(1.1776) = 0.7645'
		);
		expect(describeForwardStep(forwardSteps(net, 'x11', false)[3], net, 'sigmoid', false)).toMatch(
			/= 0\.1682\. Input \(1, 1\) → 0\.1682: not above 0\.5, “no”\.$/
		);
	});

	it('writes a linear neuron as its weighted sum', () => {
		const lin = networkFromWeights(SLIDE_WEIGHTS, 'linear');
		const s = forwardSteps(lin, 'x00', true);
		expect(neuronFormula(s[1].trace.layers[0][0], 'linear', true)).toBe(
			'0.0×3.7 + 0.0×3.7 + 1×(−1.5) = −1.5'
		);
	});

	it('names neurons and formats values', () => {
		const t = forward0();
		expect(longName(t.layers[0][1], net)).toBe('Hidden 2');
		expect(longName(t.layers[1][0], net)).toBe('Output');
		expect(valueText(0.90025, true)).toBe('0.90');
		expect(valueText(0.90025, false)).toBe('0.9002');
		expect(totalText(1.166, true)).toBe('1.17');
		expect(totalText(1.177618, false)).toBe('1.1776');
	});

	it('tracks what is known at a step and which rows are done', () => {
		const all = forwardSteps(net, 'all', true);
		expect([...computedAt(all, 0)]).toEqual([]);
		expect([...computedAt(all, 2)].sort()).toEqual(['1:0', '1:1']);
		expect([...computedAt(all, 4)]).toEqual([]);
		expect([...computedAt(all, 99)]).toEqual([]);
		expect([...rowsDoneAt(all, 2)]).toEqual([]);
		expect([...rowsDoneAt(all, 3)]).toEqual([0]);
		expect([...rowsDoneAt(all, 15)]).toEqual([0, 1, 2, 3]);
	});
});

function forward0() {
	return forwardSteps(net, 'x00', true)[0].trace;
}

describe('truth table and collapse', () => {
	it('computes XOR with the slide weights', () => {
		const rows = truthRows(net, true);
		expect(rows.map((r) => valueText(r.output, true))).toEqual(['0.22', '0.76', '0.76', '0.17']);
		expect(rows.map((r) => r.hidden.map((h) => valueText(h, true)))).toEqual([
			['0.18', '0.01'],
			['0.90', '0.17'],
			['0.90', '0.17'],
			['1.00', '0.79']
		]);
		expect(computesXor(rows)).toBe(true);
		expect(computesXor(truthRows(networkFromWeights(SLIDE_WEIGHTS, 'linear'), true))).toBe(false);
	});

	it('collapses the linear network into 1.57·x1 + 1.57·x2 + 14.65', () => {
		const c = collapseOf(SLIDE_WEIGHTS)!;
		expect(c.w[0]).toBeCloseTo(1.57, 12);
		expect(c.w[1]).toBeCloseTo(1.57, 12);
		expect(c.b).toBeCloseTo(14.65, 12);
		expect(c.wTerms[0]).toBe('4.5×3.7 + (−5.2)×2.9');
		expect(c.bTerm).toBe('4.5×(−1.5) + (−5.2)×(−4.5) + (−2.0)');
		const lin = truthRows(networkFromWeights(SLIDE_WEIGHTS, 'linear'), false);
		expect(lin.map((r) => Number(r.output.toFixed(2)))).toEqual([14.65, 16.22, 16.22, 17.79]);
	});
});
