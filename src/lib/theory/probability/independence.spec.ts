import { describe, expect, it } from 'vitest';
import {
	BURGLARY_NET,
	CAR_NET,
	CHAIN_NET,
	COMMON_CAUSE_NET,
	COMMON_EFFECT_NET,
	DENTIST_NET
} from './builtins';
import {
	isIndependent,
	networkPaths,
	nonDescendantRule,
	triplePattern,
	tripleStatus
} from './independence';
import { posteriorTrue } from './network-inference';
import { parseNetwork, type BayesNet } from './network';

const net = (t: string) => parseNetwork(t).net!;
const burglary = net(BURGLARY_NET);
const car = net(CAR_NET);
const B = 'Burglary';
const E = 'Earthquake';
const A = 'Alarm';
const J = 'JohnCalls';
const M = 'MaryCalls';

describe('triple patterns (slides 21–22)', () => {
	it('names the three patterns', () => {
		expect(triplePattern(net(CHAIN_NET), 'X', 'Y', 'Z')).toBe('chain');
		expect(triplePattern(net(CHAIN_NET), 'Z', 'Y', 'X')).toBe('chain');
		expect(triplePattern(net(COMMON_CAUSE_NET), 'X', 'Y', 'Z')).toBe('common-cause');
		expect(triplePattern(net(COMMON_EFFECT_NET), 'X', 'Y', 'Z')).toBe('common-effect');
	});

	it('answers the slide questions', () => {
		const ind = (t: string, given: string[]) => isIndependent(net(t), ['X'], ['Z'], given);
		// Slide 21 (not answered on the slide): No, then Yes.
		expect(ind(CHAIN_NET, [])).toBe(false);
		expect(ind(CHAIN_NET, ['Y'])).toBe(true);
		// Slide 22: common cause No / Yes; common effect Yes / No.
		expect(ind(COMMON_CAUSE_NET, [])).toBe(false);
		expect(ind(COMMON_CAUSE_NET, ['Y'])).toBe(true);
		expect(ind(COMMON_EFFECT_NET, [])).toBe(true);
		expect(ind(COMMON_EFFECT_NET, ['Y'])).toBe(false);
	});

	it('opens a common effect when a descendant is observed', () => {
		const t = tripleStatus(burglary, B, A, E, new Set([J]));
		expect(t).toEqual({
			node: A,
			pattern: 'common-effect',
			observed: false,
			observedDescendant: J,
			blocked: false
		});
		expect(tripleStatus(burglary, B, A, E, new Set()).blocked).toBe(true);
		expect(tripleStatus(burglary, B, A, J, new Set([A])).blocked).toBe(true);
	});
});

describe('the burglar alarm statements (slides 9–16)', () => {
	const cases: [string, string[], string[], string[], boolean][] = [
		['9: P(John | Alarm, Burglary) = P(John | Alarm)', [J], [B], [A], true],
		['10: P(Mary | Alarm, John) = P(Mary | Alarm)', [M], [J], [A], true],
		['11: P(Burglary | Alarm, Earthquake) != P(Burglary | Alarm)', [B], [E], [A], false],
		['12: P(Alarm | Burglary, John) != P(Alarm | Burglary)', [A], [J], [B], false],
		['13: John and Mary ⟂ Burglary and Earthquake given Alarm', [J, M], [B, E], [A], true],
		['14: John ⟂ Mary given Alarm', [J], [M], [A], true],
		['15: Burglary, Earthquake not ⟂ given Alarm', [B], [E], [A], false],
		['16: Alarm not ⟂ John and Mary given Burglary and Earthquake', [A], [J, M], [B, E], false]
	];
	for (const [name, xs, ys, zs, expected] of cases)
		it(`slide ${name}`, () => {
			expect(isIndependent(burglary, xs, ys, zs)).toBe(expected);
			expect(isIndependent(burglary, ys, xs, zs)).toBe(expected);
		});

	it('agrees with the full table of the map (all pairs, all conditioning sets)', () => {
		const golden: Record<string, string> = {
			'B,E': 'indep: {} only',
			'B,J': 'indep iff A in Z',
			'B,M': 'indep iff A in Z',
			'E,J': 'indep iff A in Z',
			'E,M': 'indep iff A in Z',
			'J,M': 'indep iff A in Z'
		};
		const names: Record<string, string> = { B, E, A, J, M };
		for (const [pair, rule] of Object.entries(golden)) {
			const [x, y] = pair.split(',');
			const rest = ['B', 'E', 'A', 'J', 'M'].filter((n) => n !== x && n !== y);
			for (let mask = 0; mask < 1 << rest.length; mask++) {
				const z = rest.filter((_, i) => mask & (1 << i));
				const expected = rule === 'indep: {} only' ? z.length === 0 : z.includes('A');
				expect(
					isIndependent(
						burglary,
						[names[x]],
						[names[y]],
						z.map((n) => names[n])
					)
				).toBe(expected);
			}
		}
		// Adjacent nodes are never independent.
		expect(isIndependent(burglary, [B], [A], [E, J, M])).toBe(false);
	});

	it('matches the numbers where the graph says independent', () => {
		const p = (q: string, e: Record<string, boolean>) => posteriorTrue(burglary, q, e);
		for (const a of [true, false])
			for (const b of [true, false])
				expect(p(J, { [A]: a, [B]: b })).toBeCloseTo(p(J, { [A]: a }), 12);
		expect(p(B, { [A]: true, [E]: true })).not.toBeCloseTo(p(B, { [A]: true }), 3);
	});
});

describe('networkPaths', () => {
	it('lists the paths between Burglary and Earthquake with their triples', () => {
		const r = networkPaths(burglary, [B], [E], [J]);
		expect(r.truncated).toBe(false);
		expect(r.paths).toHaveLength(1);
		expect(r.paths[0]).toMatchObject({ nodes: [B, A, E], forward: [true, false], active: true });
		expect(r.paths[0].triples[0]).toMatchObject({
			pattern: 'common-effect',
			observedDescendant: J
		});
		const none = networkPaths(burglary, [B], [E], []);
		expect(none.paths[0].active).toBe(false);
	});

	it('finds every path in the car network', () => {
		const r = networkPaths(car, ['lights'], ['no oil'], []);
		expect(r.paths.map((p) => p.nodes)).toEqual([
			['lights', 'battery flat', 'oil light', 'no oil'],
			['lights', 'battery flat', "car won't start", 'no oil'],
			['lights', 'battery flat', 'gas gauge', 'no gas', "car won't start", 'no oil']
		]);
		expect(r.paths.every((p) => !p.active)).toBe(true);
		expect(networkPaths(car, ['lights'], ['no oil'], ['oil light']).paths[0].active).toBe(true);
		const many = networkPaths(car, ['battery age'], ['dipstick'], [], 1);
		expect(many.paths).toHaveLength(1);
		expect(many.truncated).toBe(true);
		expect(networkPaths(burglary, [B], [B], []).paths).toEqual([]);
	});
});

describe('independence in the car network (computed, not on the slides)', () => {
	const ind = (x: string, y: string, z: string[]) => isIndependent(car, [x], [y], z);
	it('matches the map', () => {
		expect(ind('lights', 'no oil', [])).toBe(true);
		expect(ind('lights', 'no oil', ['oil light'])).toBe(false);
		expect(ind('lights', 'no oil', ['oil light', 'battery flat'])).toBe(true);
		expect(ind('no gas', 'no oil', [])).toBe(true);
		expect(ind('no gas', 'no oil', ["car won't start"])).toBe(false);
		expect(ind('lights', 'gas gauge', [])).toBe(false);
		expect(ind('lights', 'gas gauge', ['battery flat'])).toBe(true);
		expect(ind('alternator broken', 'fanbelt broken', [])).toBe(true);
		expect(ind('alternator broken', 'fanbelt broken', ['lights'])).toBe(false);
		expect(ind('battery age', 'lights', ['battery flat'])).toBe(true);
	});

	it('agrees with the path list on every pair and small conditioning set', () => {
		const names = car.nodes.map((n) => n.name);
		const check = (g: BayesNet, x: string, y: string, z: string[]) => {
			const viaPaths = networkPaths(g, [x], [y], z, 10_000).paths.every((p) => !p.active);
			expect(isIndependent(g, [x], [y], z)).toBe(viaPaths);
		};
		for (const x of names)
			for (const y of names) {
				if (x >= y) continue;
				check(car, x, y, []);
				for (const z of names) if (z !== x && z !== y) check(car, x, y, [z]);
			}
	});
});

describe('nonDescendantRule (slides 16–17)', () => {
	it('applies when the given set is the parents and the rest are non-descendants', () => {
		expect(nonDescendantRule(burglary, [J], [B, E], [A])).toEqual({
			node: J,
			parents: [A],
			nonDescendants: [B, E, A, M]
		});
		expect(nonDescendantRule(burglary, [B, E], [J], [A])?.node).toBe(J);
		expect(nonDescendantRule(burglary, [J], [M], [A])?.node).toBe(J);
		expect(nonDescendantRule(burglary, [B], [E], [])?.node).toBe(B);
		// Not the parents, or a descendant on the other side: the rule says nothing.
		expect(nonDescendantRule(burglary, [A], [J], [B, E])).toBeNull();
		expect(nonDescendantRule(burglary, [J], [B], [])).toBeNull();
		expect(nonDescendantRule(burglary, [J, M], [B], [A])).toBeNull();
		expect(nonDescendantRule(burglary, ['Nope'], [B], [])).toBeNull();
		expect(nonDescendantRule(net(DENTIST_NET), ['Weather'], ['Cavity'], [])?.node).toBe('Weather');
	});
});
