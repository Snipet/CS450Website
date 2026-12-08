import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { booleanExamples, checkPoints, neuronOutput, trainPerceptron } from '$lib/theory/neural';
import { NEURON_PRESETS, SECTION_FIELDS, matchSection, matchesPreset, presetById } from './presets';
import { completeNeuronState, defaultNeuronScenario, isSavedNeuronState } from './state';

const byId = (id: string) => presetById(id)!;
const scenarioOf = (id: string) => ({ ...defaultNeuronScenario(), ...byId(id).value });

describe('neuron presets', () => {
	it('have unique ids, set only their section’s fields, and cite the deck', () => {
		const ids = NEURON_PRESETS.map((p) => p.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const p of NEURON_PRESETS) {
			for (const k of Object.keys(p.value)) expect(SECTION_FIELDS[p.section]).toContain(k);
			expect(isSavedNeuronState({ ...p.value, preset: p.id })).toBe(true);
			expect(p.cite?.deck).toBe('neural-nets');
			const s = p.cite!.slide!;
			const [a, b] = typeof s === 'number' ? [s, s] : s;
			expect(a).toBeGreaterThanOrEqual(1);
			expect(b).toBeLessThanOrEqual(decks['neural-nets'].slides);
		}
	});

	it('match the default page and themselves', () => {
		const d = defaultNeuronScenario();
		expect(matchSection('neuron', d)?.id).toBe('hidden-1');
		expect(matchSection('line', d)?.id).toBe('and');
		expect(matchSection('learn', d)?.id).toBe('learn-and');
		for (const p of NEURON_PRESETS) {
			expect(matchesPreset(p, scenarioOf(p.id))).toBe(true);
			expect(completeNeuronState({ preset: p.id })).toMatchObject(p.value);
		}
		expect(matchSection('neuron', { ...d, b: 0 })).toBeUndefined();
		expect(presetById(null)).toBeUndefined();
	});

	it('reproduce slide 9 and the descriptions’ numbers', () => {
		const out = (id: string) => {
			const s = scenarioOf(id);
			return neuronOutput({ w: s.w, b: s.b, activation: s.activation }, s.x);
		};
		expect(out('hidden-1').output.toFixed(2)).toBe('0.90');
		expect(out('hidden-2').output.toFixed(2)).toBe('0.17');
		expect(out('output').total.toFixed(2)).toBe('1.17');
		expect(out('output').output.toFixed(2)).toBe('0.76');
		expect(out('relu').output).toBe(0);
		expect(out('umbrella').total).toBe(1);
		expect(out('umbrella').output).toBe(1);
	});

	it('line presets: AND and OR right everywhere, XOR wrong once', () => {
		const right = (id: string) => {
			const s = scenarioOf(id);
			return checkPoints(booleanExamples(s.table), [s.lineW1, s.lineW2], s.lineB).filter(
				(c) => c.correct
			).length;
		};
		expect(right('and')).toBe(4);
		expect(right('or')).toBe(4);
		expect(right('xor')).toBe(3);
	});

	it('learn presets: AND in 6 epochs, OR in 4, XOR never', () => {
		const run = (id: string) => {
			const s = scenarioOf(id);
			return trainPerceptron({
				examples: booleanExamples(s.table),
				w: [s.startW1, s.startW2],
				b: s.startB,
				alpha: s.alpha
			});
		};
		expect(run('learn-and').epochs).toHaveLength(6);
		expect(run('learn-or').epochs).toHaveLength(4);
		expect(run('learn-xor').stop).toBe('cycle');
	});
});
