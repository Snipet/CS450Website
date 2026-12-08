import { describe, expect, it } from 'vitest';
import { decks } from '$lib/lectures';
import {
	constructNetwork,
	enumerate,
	isIndependent,
	jointProbability,
	parseNetwork
} from '$lib/theory/probability';
import { BAYES_NET_PRESETS, matchPreset, presetById } from './presets';
import { normalizeNetChoices } from './view';

const load = (id: string) => {
	const v = presetById(id)!.value;
	const net = parseNetwork(v.network).net!;
	return { v: normalizeNetChoices(net, v), net };
};

describe('Bayesian network presets', () => {
	it('have unique ids, valid citations and networks, and are stored normalized', () => {
		expect(new Set(BAYES_NET_PRESETS.map((p) => p.id)).size).toBe(BAYES_NET_PRESETS.length);
		for (const p of BAYES_NET_PRESETS) {
			const c = p.cite!;
			const slides = typeof c.slide === 'number' ? [c.slide] : [...(c.slide as [number, number])];
			for (const n of slides) expect(n).toBeLessThanOrEqual(decks[c.deck].slides);
			const net = parseNetwork(p.value.network).net!;
			expect(net).not.toBeNull();
			const n = normalizeNetChoices(net, p.value);
			if (p.value.tab === 'independence')
				expect([n.xs, n.ys, n.given]).toEqual([p.value.xs, p.value.ys, p.value.given]);
			if (p.value.tab === 'inference') expect(n.evidence).toEqual(p.value.evidence);
			expect(
				matchPreset(
					{ ...p.value, ...(p.value.tab === 'joint' ? { assignment: n.assignment } : {}) },
					p.id
				)?.id
			).toBe(p.id);
		}
	});

	it('match the first of equal presets without a preferred one', () => {
		expect(matchPreset(presetById('slide-15')!.value)?.id).toBe('slide-11');
		expect(matchPreset(presetById('slide-15')!.value, 'nope')?.id).toBe('slide-11');
	});

	it('answer the independence questions as the slides do', () => {
		const answers: Record<string, boolean> = {
			'slide-9': true,
			'slide-10': true,
			'slide-11': false,
			'slide-12': false,
			'slide-13': true,
			'slide-14': true,
			'slide-15': false,
			'slide-16': false,
			chain: false,
			'chain-given': true,
			'common-cause': false,
			'common-cause-given': true,
			'common-effect': true,
			'common-effect-given': false,
			dentist: true,
			'naive-bayes': true,
			car: false
		};
		for (const [id, yes] of Object.entries(answers)) {
			const { v, net } = load(id);
			expect(isIndependent(net, v.xs, v.ys, v.given), id).toBe(yes);
		}
	});

	it('give the computed numbers', () => {
		const post = (id: string) => {
			const { v, net } = load(id);
			return enumerate(net, v.query, v.evidence).result!.posterior[0];
		};
		expect(post('mary-not-john')).toBeCloseTo(0.006876, 6);
		expect(post('john-calls')).toBeCloseTo(0.849, 12);
		expect(post('alarm-burglary')).toBeCloseTo(0.373551, 6);
		expect(post('john-and-mary')).toBeCloseTo(0.284172, 6);
		const j = load('joint');
		expect(jointProbability(j.net, j.v.assignment).product).toBeCloseTo(0.00062811126, 15);
		const total = (id: string) => {
			const { v, net } = load(id);
			return constructNetwork(net, v.ordering).total;
		};
		expect([total('ordering-mjabe'), total('ordering-causal'), total('ordering-mjeba')]).toEqual([
			13, 10, 31
		]);
	});
});
