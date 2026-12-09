import { describe, expect, it } from 'vitest';
import { plainText, richProblems } from '$lib/components/ui/rich-text';
import {
	BOOLEAN_INPUTS,
	booleanExamples,
	checkPoints,
	neuronOutput,
	seededRandom,
	sigmoid
} from '$lib/theory/neural';
import {
	DRILL_ACTIVATIONS,
	SEPARABLE_TABLES,
	activationForSeed,
	blankNeuronAnswer,
	functionProblem,
	functionRows,
	functionText,
	gradeNeuron,
	gradeWeights,
	lineKindForSeed,
	neuronDrill,
	neuronFeedback,
	pointsByOutput,
	productTexts,
	sigmoidWork,
	totalWork,
	weightsText,
	type FunctionChoice,
	type NeuronAnswer,
	type NeuronDrill
} from './neuron-drill';

const twoDecimals = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6;
const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

/** The right answer to every part, typed as a student would. */
function rightAnswer(d: NeuronDrill): NeuronAnswer {
	const a = blankNeuronAnswer();
	const r = d.output.result;
	a.total = String(r.total).replace('-', '−');
	a.output = d.output.activation === 'sigmoid' ? r.output.toFixed(2) : String(r.output);
	if (d.line.kind === 'separable') {
		a.separable = d.line.separable;
		if (d.line.line) [a.w1, a.w2, a.b] = [...d.line.line.w, d.line.line.b].map(String);
	} else {
		a.outputs = [...d.line.outputs];
		a.fn = d.line.answer;
	}
	return a;
}

describe('neuronDrill, part 1: neuron output', () => {
	it('picks every activation and both kinds of part 2, the same for the same seed', () => {
		expect(new Set(SEEDS.slice(0, 40).map(activationForSeed))).toEqual(new Set(DRILL_ACTIVATIONS));
		expect(new Set(SEEDS.slice(0, 40).map(lineKindForSeed))).toEqual(
			new Set(['separable', 'function'])
		);
		expect(neuronDrill(12)).toEqual(neuronDrill(12));
		expect(neuronDrill(12, 'relu', 'function')).toEqual(neuronDrill(12, 'relu', 'function'));
	});

	it('makes exam-size problems whose totals have at most two decimals', () => {
		for (const activation of DRILL_ACTIVATIONS) {
			let zero = 0;
			let positive = 0;
			for (const seed of SEEDS) {
				const { output } = neuronDrill(seed, activation);
				const { x, w, b, result } = output;
				expect(output.activation).toBe(activation);
				expect([2, 3]).toContain(x.length);
				expect(w).toHaveLength(x.length);
				expect(x.some((v) => v !== 0)).toBe(true);
				for (const v of x) expect([-1, -0.5, 0, 0.5, 1, 1.5, 2]).toContain(v);
				for (const v of [...w, b]) {
					expect(Math.abs(v)).toBeLessThanOrEqual(5);
					expect(Math.abs(v * 10 - Math.round(v * 10))).toBeLessThan(1e-9);
				}
				expect(twoDecimals(result.total)).toBe(true);
				// The neuron tool computes the same.
				expect(neuronOutput({ w, b, activation }, x)).toEqual(result);
				const size = Math.abs(result.total);
				if (activation === 'sigmoid') {
					expect(size).toBeGreaterThanOrEqual(0.2);
					expect(size).toBeLessThanOrEqual(4);
					expect(result.output).toBeCloseTo(sigmoid(result.total), 12);
				} else expect(size).toBeLessThanOrEqual(8);
				if (result.total === 0) {
					zero++;
					expect(activation).toBe('sgn');
					expect(result.output).toBe(-1);
				}
				if (result.total > 0) positive++;
				if (activation === 'sgn') expect(result.output).toBe(result.total > 0 ? 1 : -1);
				if (activation === 'relu') expect(result.output).toBe(Math.max(0, result.total));
			}
			if (activation === 'sgn') expect(zero).toBeGreaterThan(20);
			else expect(zero).toBe(0);
			expect(positive).toBeGreaterThan(SEEDS.length * 0.3);
			expect(positive).toBeLessThan(SEEDS.length * 0.7);
		}
	});
});

describe('neuronDrill, part 2: one straight line', () => {
	it('asks about XOR and XNOR and the separable functions, with a line for the latter', () => {
		const tables = new Set<string>();
		let inseparable = 0;
		for (const seed of SEEDS) {
			const { line } = neuronDrill(seed, 'sgn', 'separable');
			if (line.kind !== 'separable') throw new Error('kind');
			tables.add(line.table);
			if (!line.separable) {
				inseparable++;
				expect(['0110', '1001']).toContain(line.table);
				expect(line.line).toBeNull();
			} else {
				expect(SEPARABLE_TABLES).toContain(line.table);
				const checks = checkPoints(booleanExamples(line.table), line.line!.w, line.line!.b);
				expect(checks.every((c) => c.correct)).toBe(true);
			}
		}
		expect(inseparable).toBeGreaterThan(SEEDS.length * 0.2);
		expect(inseparable).toBeLessThan(SEEDS.length * 0.5);
		expect(tables.size).toBe(14);
	});

	it('gives sgn neurons computing AND, OR or neither, ties included', () => {
		const rand = seededRandom(5);
		const targets: FunctionChoice[] = ['and', 'or', 'neither'];
		const ties: Record<FunctionChoice, number> = { and: 0, or: 0, neither: 0 };
		for (const target of targets)
			for (let k = 0; k < 200; k++) {
				const p = functionProblem(rand, target);
				expect(p.answer).toBe(target);
				expect(p.table).toBe(target === 'and' ? '0001' : target === 'or' ? '0111' : p.table);
				if (target === 'neither') expect(['0001', '0111']).not.toContain(p.table);
				for (const v of [...p.w, p.b]) expect(Number.isInteger(v * 2)).toBe(true);
				expect(Math.abs(p.w[0])).toBeGreaterThan(0);
				p.totals.forEach((t, i) => {
					const [x1, x2] = BOOLEAN_INPUTS[i];
					expect(t).toBe(p.w[0] * x1 + p.w[1] * x2 + p.b);
					expect(p.outputs[i]).toBe(t > 0 ? 1 : -1);
					expect(p.table[i]).toBe(t > 0 ? '1' : '0');
				});
				if (p.totals.includes(0)) ties[target]++;
			}
		expect(ties.and).toBeGreaterThan(20);
		expect(ties.or).toBeGreaterThan(20);
	});

	it('names every function, the inputs subscripted', () => {
		expect(functionText('0001')).toBe('x_{1} and x_{2} (AND)');
		expect(functionText('0110')).toBe('x_{1} xor x_{2} (XOR)');
		expect(functionText('1000')).toBe('not (x_{1} or x_{2}) (NOR)');
		expect(functionText('1001')).toBe('x_{1} = x_{2} (XNOR)');
		expect(functionText('0010')).toBe('x_{1} and not x_{2}');
		expect(functionText('1101')).toBe('x_{2} or not x_{1}');
		expect(plainText(functionText('0001'))).toBe('x1 and x2 (AND)');
		for (let i = 0; i < 16; i++)
			expect(functionText(i.toString(2).padStart(4, '0'))).not.toMatch(/function/);
	});
});

describe('grading', () => {
	it('accepts the right answers', () => {
		for (const seed of SEEDS.slice(0, 60)) {
			const d = neuronDrill(seed);
			const g = gradeNeuron(d, rightAnswer(d));
			const lines = neuronFeedback(d, g);
			expect(lines.every((l) => l.status === 'right')).toBe(true);
			expect(lines.length).toBeGreaterThanOrEqual(3);
		}
	});

	it('grades each part on its own', () => {
		const d = neuronDrill(3, 'sigmoid', 'function');
		const a = rightAnswer(d);
		a.total = '';
		a.output = (d.output.result.output + 0.02).toFixed(2);
		a.outputs = [null, null, null, null];
		const lines = neuronFeedback(d, gradeNeuron(d, a)).map((l) => l.text);
		expect(lines).toEqual([
			'w·x + b: not answered.',
			'Output: wrong.',
			'Outputs: not answered.',
			'Function: right.'
		]);
		if (d.line.kind !== 'function') throw new Error('kind');
		a.outputs = d.line.outputs.map((o, i) => (i === 0 ? (o === 1 ? -1 : 1) : o));
		expect(gradeNeuron(d, a).outputs).toEqual({ status: 'wrong', wrong: [0] });
	});

	it('wants exactly +1 or −1 from sgn', () => {
		const d = neuronDrill(2, 'sgn');
		const a = rightAnswer(d);
		a.output = '0';
		expect(neuronFeedback(d, gradeNeuron(d, a))[1].text).toBe(
			'Output: wrong (sgn gives +1 or −1).'
		);
		a.output = d.output.result.output > 0 ? '+1' : '−1';
		expect(gradeNeuron(d, a).output.status).toBe('right');
	});

	it('checks typed weights on every input', () => {
		expect(gradeWeights('0001', { w1: '1', w2: '1', b: '−1.5' }).status).toBe('right');
		expect(gradeWeights('0001', { w1: '1', w2: '1', b: '−1' }).status).toBe('right');
		expect(gradeWeights('0001', { w1: '1', w2: '1', b: '-0.5' })).toEqual({
			status: 'wrong',
			incomplete: false,
			wrongInputs: [1, 2]
		});
		expect(gradeWeights('0001', { w1: '', w2: '', b: '' }).status).toBe('blank');
		expect(gradeWeights('0001', { w1: '1', w2: '', b: '1' }).incomplete).toBe(true);
		expect(gradeWeights('0110', { w1: '1', w2: '1', b: '−0.5' }).wrongInputs).toEqual([3]);
	});

	it('grades weights for XOR only when some were typed', () => {
		let seed = 1;
		let d = neuronDrill(seed, 'sgn', 'separable');
		while (d.line.kind !== 'separable' || d.line.separable)
			d = neuronDrill(++seed, 'sgn', 'separable');
		const a = rightAnswer(d);
		expect(gradeNeuron(d, a).weights).toBeUndefined();
		a.w1 = '1';
		a.w2 = '1';
		a.b = '−0.5';
		const lines = neuronFeedback(d, gradeNeuron(d, a)).map((l) => l.text);
		expect(lines[3]).toMatch(
			/^Weights: sgn\(w_\{1\}·x_\{1\} \+ w_\{2\}·x_\{2\} \+ b\) gets .* wrong\.$/
		);
		a.separable = true;
		expect(neuronFeedback(d, gradeNeuron(d, a))[2].text).toBe('Linearly separable: wrong.');
	});
});

describe('the worked solution', () => {
	it('writes the slide 9 Hidden 1 neuron step by step', () => {
		const p = { x: [1, 0], w: [3.7, 3.7], b: -1.5, activation: 'sigmoid' as const };
		const q = { ...p, result: neuronOutput(p, p.x) };
		expect(productTexts(q)).toEqual(['1.0×3.7 = 3.7', '0.0×3.7 = 0.0', '1×(−1.5) = −1.5']);
		expect(totalWork(q)).toBe('3.7 + 0.0 + (−1.5) = 2.2');
		const r = { x: [1, 0], w: [-1.5, 0.5], b: -3.8, activation: 'sgn' as const };
		expect(totalWork({ ...r, result: neuronOutput(r, r.x) })).toBe('−1.5 + 0.0 + (−3.8) = −5.3');
		expect(sigmoidWork(2.2)).toEqual({ z: '2.2', power: '−2.2', exp: '0.1108', output: '0.9002' });
		expect(sigmoidWork(-1.6)).toEqual({ z: '−1.6', power: '1.6', exp: '4.953', output: '0.1680' });
		expect(sigmoidWork(0).power).toBe('0');
	});

	it('writes the four rows of a sgn neuron on the Boolean inputs', () => {
		const rows = functionRows([1, 1], -1);
		expect(rows.map((r) => r.work)).toEqual([
			'0.0×1.0 + 0.0×1.0 + 1×(−1.0) = −1.0',
			'0.0×1.0 + 1.0×1.0 + 1×(−1.0) = 0.0',
			'1.0×1.0 + 0.0×1.0 + 1×(−1.0) = 0.0',
			'1.0×1.0 + 1.0×1.0 + 1×(−1.0) = 1.0'
		]);
		expect(rows.map((r) => r.output)).toEqual(['−1', '−1', '−1', '+1']);
		expect(rows.map((r) => r.value).join('')).toBe('0001');
		expect(rows[1].input).toBe('(0, 1)');
		expect(weightsText([1, 1], -1.5)).toBe('w_{1} = 1, w_{2} = 1, b = −1.5');
		expect(pointsByOutput('0110')).toEqual({
			ones: '(0, 1) and (1, 0)',
			zeros: '(0, 0) and (1, 1)'
		});
		expect(pointsByOutput('0111').ones).toBe('(0, 1), (1, 0) and (1, 1)');
	});
});

describe('notation', () => {
	/** Everything the drill prints as prose or a formula for one drill and answer. */
	function printed(d: NeuronDrill, a: NeuronAnswer): string[] {
		const texts = neuronFeedback(d, gradeNeuron(d, a)).map((l) => l.text);
		texts.push(...productTexts(d.output), totalWork(d.output));
		if (d.line.kind === 'separable') {
			texts.push(functionText(d.line.table));
			const groups = pointsByOutput(d.line.table);
			texts.push(groups.ones, groups.zeros);
			if (d.line.line) {
				texts.push(weightsText(d.line.line.w, d.line.line.b));
				texts.push(...functionRows(d.line.line.w, d.line.line.b).map((r) => r.work));
			}
		} else {
			texts.push(functionText(d.line.table), weightsText(d.line.w, d.line.b));
			texts.push(...functionRows(d.line.w, d.line.b).map((r) => r.work));
		}
		return texts;
	}

	it('prints every text in the inline markup, with no input or weight written flat', () => {
		const texts: string[] = [];
		for (let i = 0; i < 16; i++) texts.push(functionText(i.toString(2).padStart(4, '0')));
		for (const seed of SEEDS.slice(0, 40))
			for (const kind of ['separable', 'function'] as const) {
				const d = neuronDrill(seed, undefined, kind);
				texts.push(...printed(d, rightAnswer(d)), ...printed(d, blankNeuronAnswer()));
				const wrong = { ...blankNeuronAnswer(), total: 'x', w1: '1', w2: '1', b: '9' };
				texts.push(...printed(d, wrong), ...printed(d, { ...wrong, b: '' }));
			}
		expect(texts.some((t) => t.includes('w_{1}'))).toBe(true);
		expect(texts.some((t) => t.includes('x_{1}'))).toBe(true);
		for (const t of texts) {
			expect(richProblems(t), t).toEqual([]);
			expect(t).not.toMatch(/\b[xw][12n]\b/);
		}
	});
});
