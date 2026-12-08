import { describe, expect, it } from 'vitest';
import { BURGLARY_NET, CAR_NET, DENTIST_NET, MJABE_NET, NAIVE_BAYES_NET } from './builtins';
import { domainParameterCounts } from './counts';
import { parameterCounts, parseNetwork } from './network';

const net = (text: string) => {
	const r = parseNetwork(text);
	if (!r.net) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
	return r.net;
};

describe('domainParameterCounts', () => {
	it('gives the slide 23 and slide 33 counts for Boolean variables', () => {
		const c = domainParameterCounts(net(BURGLARY_NET));
		expect(c.nodes.map((n) => n.numbers)).toEqual([1, 1, 4, 2, 2]);
		expect(c.nodes.map((n) => n.rows)).toEqual([1, 1, 4, 2, 2]);
		expect(c.total).toBe(10);
		expect(c.entries).toBe(32);
		expect(c.fullJoint).toBe(31);
		expect(domainParameterCounts(net(MJABE_NET)).total).toBe(13);
	});

	it('agrees with parameterCounts when every variable is Boolean', () => {
		for (const text of [BURGLARY_NET, MJABE_NET, CAR_NET, NAIVE_BAYES_NET, DENTIST_NET]) {
			const n = net(text);
			const a = domainParameterCounts(n);
			const b = parameterCounts(n);
			expect(a.total).toBe(b.total);
			expect(a.fullJoint).toBe(b.fullJoint);
			expect(a.nodes.map((x) => x.numbers)).toEqual(b.nodes.map((x) => x.numbers));
		}
	});

	it('counts d − 1 numbers per row for a variable with d values', () => {
		// Slide 3's network with Weather's four values (Probability Review slide 10).
		const c = domainParameterCounts(net(DENTIST_NET), { Weather: 4 });
		expect(c.nodes.map((n) => [n.name, n.rows, n.numbers])).toEqual([
			['Weather', 1, 3],
			['Cavity', 1, 1],
			['Toothache', 2, 2],
			['Catch', 2, 2]
		]);
		expect(c.total).toBe(8);
		expect(c.entries).toBe(32);
		expect(c.fullJoint).toBe(31);
	});

	it('multiplies the parents’ sizes for the rows', () => {
		const n = net('A\nB\nC | A, B\n');
		const c = domainParameterCounts(n, { A: 2, B: 4, C: 3 });
		expect(c.nodes.find((x) => x.name === 'C')).toEqual({
			name: 'C',
			parents: ['A', 'B'],
			size: 3,
			rows: 8,
			numbers: 16
		});
		expect(c.total).toBe(1 + 3 + 16);
		expect(c.fullJoint).toBe(2 * 4 * 3 - 1);
	});

	it('treats a one-value variable as needing no numbers', () => {
		const c = domainParameterCounts(net('A\nB | A\n'), { A: 1 });
		expect(c.nodes.map((x) => x.numbers)).toEqual([0, 1]);
	});

	it('rejects sizes that are not whole numbers ≥ 1', () => {
		expect(() => domainParameterCounts(net('A\n'), { A: 0 })).toThrow(RangeError);
		expect(() => domainParameterCounts(net('A\n'), { A: 2.5 })).toThrow(RangeError);
	});
});
