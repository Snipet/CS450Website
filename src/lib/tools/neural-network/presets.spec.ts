import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import { crossEntropy, softmax, trainMlp } from '$lib/theory/neural';
import { networkFromWeights, truthRows, computesXor } from './forward';
import { NETWORK_PRESETS, TAB_FIELDS, matchTab, matchesPreset, presetById } from './presets';
import { completeNetworkState, defaultNetworkScenario, isSavedNetworkState } from './state';
import { shapeOf, trainingData } from './training';

const scenarioOf = (id: string) => ({
	...defaultNetworkScenario(),
	...presetById(id)!.value,
	tab: presetById(id)!.tab
});

function runOf(id: string) {
	const s = scenarioOf(id);
	const data = trainingData(s).dataset!;
	const run = trainMlp(shapeOf(s, data.classes), data.points, {
		alpha: s.alpha,
		batchSize: Math.min(s.batch, data.points.length),
		epochs: s.epochs,
		seed: s.seed
	});
	return {
		run,
		last: run.losses[run.losses.length - 1],
		acc: run.accuracies[run.accuracies.length - 1]
	};
}

describe('neural-network presets', () => {
	it('have unique ids, set only their tab’s fields, and cite the deck', () => {
		const ids = NETWORK_PRESETS.map((p) => p.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const p of NETWORK_PRESETS) {
			for (const k of Object.keys(p.value)) expect(TAB_FIELDS[p.tab]).toContain(k);
			expect(isSavedNetworkState({ ...p.value, preset: p.id })).toBe(true);
			expect(p.cite?.deck).toBe('neural-nets');
			const s = p.cite!.slide!;
			const [a, b] = typeof s === 'number' ? [s, s] : s;
			expect(a).toBeGreaterThanOrEqual(1);
			expect(b).toBeLessThanOrEqual(decks['neural-nets'].slides);
		}
	});

	it('match the default page and themselves', () => {
		const d = defaultNetworkScenario();
		expect(matchTab('forward', d)?.id).toBe('slide-9');
		expect(matchTab('activations', d)?.id).toBe('vanishing');
		expect(matchTab('softmax', d)?.id).toBe('cat-dog-truck');
		expect(matchTab('training', d)?.id).toBe('train-xor');
		for (const p of NETWORK_PRESETS) {
			expect(matchesPreset(p, scenarioOf(p.id))).toBe(true);
			expect(completeNetworkState({ preset: p.id })).toMatchObject({ ...p.value, tab: p.tab });
		}
	});

	it('forward presets: XOR with sigmoid, not without activations', () => {
		const rows = (id: string) => {
			const s = scenarioOf(id);
			return truthRows(networkFromWeights(s.weights, s.activation), s.round);
		};
		expect(computesXor(rows('truth-table'))).toBe(true);
		expect(rows('full-precision')[2].output).toBeCloseTo(0.764519, 6);
		expect(rows('no-activation').every((r) => r.yes)).toBe(true);
	});

	it('softmax presets give the numbers in their descriptions', () => {
		const p = (id: string) => {
			const s = scenarioOf(id);
			return softmax(s.scores, s.temperature).rows.map((r) => r.probability.toFixed(3));
		};
		expect(p('cat-dog-truck')).toEqual(['0.705', '0.259', '0.035']);
		expect(p('cold')).toEqual(['0.879', '0.119', '0.002']);
		expect(p('hot')).toEqual(['0.547', '0.331', '0.122']);
		const wrong = scenarioOf('wrong-class');
		expect(crossEntropy(softmax(wrong.scores).rows[wrong.correct].probability).toFixed(2)).toBe(
			'3.35'
		);
	});

	it('training presets end as their descriptions say', () => {
		const xor = runOf('train-xor');
		expect(xor.last.toFixed(3)).toBe('0.003');
		expect(xor.acc).toBe(1);
		const stuck = runOf('xor-stuck');
		expect(stuck.last.toFixed(2)).toBe('0.35');
		expect(stuck.acc).toBe(0.5);
		const linear = runOf('xor-linear');
		expect(linear.last.toFixed(2)).toBe('0.69');
		expect(linear.acc).toBe(0.5);
		expect(runOf('xor-small-alpha').last.toFixed(2)).toBe('0.60');
		const circle = runOf('circle');
		expect(circle.last.toFixed(3)).toBe('0.005');
		expect(circle.acc).toBe(1);
		expect(runOf('circle-no-hidden').last.toFixed(2)).toBe('0.69');
		expect(runOf('circle-no-hidden').acc).toBeLessThan(0.6);
		expect(runOf('circle-big-alpha').acc).toBe(0.5);
		expect(runOf('circle-full-batch').last.toFixed(2)).toBe('0.22');
		const spiral = runOf('spiral');
		expect(spiral.acc).toBe(0.98);
		expect(spiral.run.stopped).toBeNull();
		expect(runOf('three-classes').acc).toBe(1);
	});
});
