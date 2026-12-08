import { describe, expect, it } from 'vitest';
import {
	BURGLARY_NET,
	CAR_NET,
	CAR_ROLES,
	CHAIN_NET,
	COINS_NET,
	COMMON_CAUSE_NET,
	COMMON_EFFECT_NET,
	DENTIST_NET,
	MJABE_NET,
	NAIVE_BAYES_NET
} from './builtins';
import {
	MAX_NETWORK_TEXT,
	MAX_NET_NODES,
	MAX_PARENTS,
	ancestorsOf,
	childrenOf,
	cptEntryText,
	cptHeading,
	cptNumber,
	cptRow,
	descendantsOf,
	formatNetwork,
	highlightNetwork,
	isQuantified,
	nodeNames,
	nodeOf,
	nodeProbability,
	nonDescendantsOf,
	parameterCounts,
	parseNetwork,
	rowParentValues,
	topologicalOrder,
	valueText,
	variableText
} from './network';

const net = (text: string) => {
	const r = parseNetwork(text);
	if (!r.net) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
	return r.net;
};
const burglary = net(BURGLARY_NET);
const errors = (text: string) =>
	parseNetwork(text)
		.diagnostics.filter((d) => d.severity === 'error')
		.map((d) => d.message);

describe('parseNetwork', () => {
	it('reads the burglar alarm network with the slide 19 CPTs', () => {
		const r = parseNetwork(BURGLARY_NET);
		expect(r.diagnostics).toEqual([]);
		expect(nodeNames(burglary)).toEqual([
			'Burglary',
			'Earthquake',
			'Alarm',
			'JohnCalls',
			'MaryCalls'
		]);
		expect(nodeOf(burglary, 'Alarm')).toEqual({
			name: 'Alarm',
			short: 'A',
			parents: ['Burglary', 'Earthquake'],
			cpt: [0.95, 0.94, 0.29, 0.001],
			cptText: ['.95', '.94', '.29', '.001'],
			at: { x: 1.1, y: 1 }
		});
		expect(nodeOf(burglary, 'JohnCalls')!.cptText).toEqual(['.90', '.05']);
		expect(nodeOf(burglary, 'Burglary')!.cpt).toEqual([0.001]);
		expect(isQuantified(burglary)).toBe(true);
	});

	it('reads every built-in network', () => {
		for (const t of [
			MJABE_NET,
			DENTIST_NET,
			COINS_NET,
			NAIVE_BAYES_NET,
			CHAIN_NET,
			COMMON_CAUSE_NET,
			COMMON_EFFECT_NET,
			CAR_NET
		]) {
			const r = parseNetwork(t);
			expect(r.diagnostics).toEqual([]);
			expect(r.net!.nodes.every((n) => n.at)).toBe(true);
			expect(isQuantified(r.net!)).toBe(false);
		}
		const car = net(CAR_NET);
		expect(car.nodes).toHaveLength(16);
		expect(car.nodes.reduce((s, n) => s + n.parents.length, 0)).toBe(17);
		expect(Object.keys(CAR_ROLES).sort()).toEqual(nodeNames(car).sort());
		expect(nodeOf(car, "car won't start")!.parents).toHaveLength(5);
	});

	it('makes parents mentioned without a line into nodes (info)', () => {
		const r = parseNetwork('Toothache | Cavity\nCatch | Cavity');
		expect(nodeNames(r.net!)).toEqual(['Toothache', 'Cavity', 'Catch']);
		expect(r.diagnostics).toEqual([
			expect.objectContaining({
				severity: 'info',
				message: expect.stringMatching(/Cavity has no line/)
			})
		]);
	});

	it('warns about partial CPTs and partial positions', () => {
		const r = parseNetwork('A: .5\nB | A\nat: A 0 0');
		expect(r.net!.nodes.every((n) => n.at === null)).toBe(true);
		expect(r.diagnostics.map((d) => d.severity)).toEqual(['info', 'warning']);
		const moved = parseNetwork('A\nat: A 0 0\nat: A 1 1\nat: Q 0 0');
		expect(moved.net!.nodes[0].at).toEqual({ x: 1, y: 1 });
		expect(moved.diagnostics.map((d) => d.message)).toEqual([
			'A later position for A replaces this one.',
			'Q is not a node; its position is ignored.'
		]);
	});

	it('reports errors with spans', () => {
		expect(errors('')[0]).toMatch(/one node per line/);
		expect(errors('A | B, C: .1 .2 .3')[0]).toMatch(
			/2 parents, so its CPT has 2² = 4 rows: give 4 numbers.*found 3/
		);
		expect(errors('A: .1 .2')[0]).toMatch(/no parents: give one number/);
		expect(errors('A: 1.2')[0]).toMatch(/at most 1/);
		expect(errors('A: x')[0]).toMatch(/not a probability/);
		expect(errors('A\nA')[0]).toMatch(/declared twice/);
		expect(errors('A | A')[0]).toMatch(/its own parent/);
		expect(errors('A | B, B')[0]).toMatch(/listed twice/);
		expect(errors('A | B\nB | A')[0]).toMatch(/cycle: (A → B → A|B → A → B)/);
		expect(errors('A | B\nB | C\nC | A')[0]).toMatch(/cycle/);
		expect(errors('A |')[0]).toMatch(/List the parents/);
		expect(errors('A (b')[0]).toMatch(/short name in parentheses/);
		expect(errors('A (B)\nC (B)')[0]).toMatch(/same short name B/);
		expect(errors('"unclosed')[0]).toMatch(/Unclosed quote/);
		expect(errors('A ; B')[0]).toMatch(/Unexpected character/);
		expect(errors('A B')[0]).toMatch(/Unexpected “B”/);
		expect(errors('| A')[0]).toMatch(/starts with a node name/);
		expect(errors('at: A 1')[0]).toMatch(/two numbers/);
		expect(errors('at: 1')[0]).toMatch(/at: Name x y/);
		expect(errors('A (VERYLONGSHORT)')[0]).toMatch(/Short names/);
		expect(errors(`${'x'.repeat(40)}`)[0]).toMatch(/Node names/);
		expect(errors('x'.repeat(MAX_NETWORK_TEXT + 1))[0]).toMatch(/too long/);
		const many = Array.from({ length: MAX_NET_NODES + 1 }, (_, i) => `N${i}`).join('\n');
		expect(errors(many)[0]).toMatch(`At most ${MAX_NET_NODES} nodes`);
		const wide = `X | ${Array.from({ length: MAX_PARENTS + 1 }, (_, i) => `P${i}`).join(', ')}`;
		expect(errors(wide)[0]).toMatch(`At most ${MAX_PARENTS} parents`);
		expect(parseNetwork('A: 1.2').diagnostics[0].span).toEqual({ start: 3, end: 6, source: null });
	});
});

describe('structure', () => {
	it('knows children, descendants, ancestors and non-descendants', () => {
		expect(childrenOf(burglary, 'Alarm')).toEqual(['JohnCalls', 'MaryCalls']);
		expect([...descendantsOf(burglary, 'Burglary')].sort()).toEqual([
			'Alarm',
			'JohnCalls',
			'MaryCalls'
		]);
		expect([...ancestorsOf(burglary, 'JohnCalls')].sort()).toEqual([
			'Alarm',
			'Burglary',
			'Earthquake'
		]);
		expect(nonDescendantsOf(burglary, 'JohnCalls')).toEqual([
			'Burglary',
			'Earthquake',
			'Alarm',
			'MaryCalls'
		]);
		expect(nonDescendantsOf(burglary, 'Alarm')).toEqual(['Burglary', 'Earthquake']);
	});

	it('orders parents before children, listed order first', () => {
		expect(topologicalOrder(burglary)).toEqual([
			'Burglary',
			'Earthquake',
			'Alarm',
			'JohnCalls',
			'MaryCalls'
		]);
		expect(topologicalOrder(net('C | A, B\nB | A\nA'))).toEqual(['A', 'B', 'C']);
	});

	it('indexes CPT rows as on slide 19 (T T, T F, F T, F F)', () => {
		expect(cptRow([true, true])).toBe(0);
		expect(cptRow([true, false])).toBe(1);
		expect(cptRow([false, true])).toBe(2);
		expect(cptRow([false, false])).toBe(3);
		expect(cptRow([])).toBe(0);
		expect(rowParentValues(2, 2)).toEqual([false, true]);
		const alarm = nodeOf(burglary, 'Alarm')!;
		expect(nodeProbability(alarm, true, [false, false])).toBe(0.001);
		expect(nodeProbability(alarm, false, [true, false])).toBeCloseTo(0.06, 12);
		expect(nodeProbability({ ...alarm, cpt: null }, true, [])).toBeNaN();
	});

	it('counts the numbers: 1 + 1 + 4 + 2 + 2 = 10 vs 2⁵ − 1 = 31 (slide 23)', () => {
		const c = parameterCounts(burglary);
		expect(c.nodes.map((n) => n.numbers)).toEqual([1, 1, 4, 2, 2]);
		expect(c.total).toBe(10);
		expect(c.fullJoint).toBe(31);
		expect(parameterCounts(net(MJABE_NET)).nodes.map((n) => n.numbers)).toEqual([1, 2, 4, 2, 4]);
		expect(parameterCounts(net(MJABE_NET)).total).toBe(13);
		// Computed, not on the slides: the car network if every node is Boolean.
		expect(parameterCounts(net(CAR_NET))).toMatchObject({ total: 63, fullJoint: 65535 });
		expect(parameterCounts(net(NAIVE_BAYES_NET)).total).toBe(1 + 2 * 3);
		expect(parameterCounts(net(COINS_NET)).total).toBe(4);
	});
});

describe('notation', () => {
	it('writes variables, values and CPT headings as the slides do', () => {
		const a = nodeOf(burglary, 'Alarm')!;
		expect(variableText(a)).toBe('A');
		expect(valueText(a, true)).toBe('a');
		expect(valueText(a, false)).toBe('¬a');
		expect(cptHeading(burglary, a)).toBe('P(A | B, E)');
		expect(cptHeading(burglary, nodeOf(burglary, 'Burglary')!)).toBe('P(B)');
		const car = net(CAR_NET);
		expect(valueText(nodeOf(car, 'lights')!, false)).toBe('¬lights');
		expect(cptNumber(0.95)).toBe('.95');
		expect(cptNumber(1)).toBe('1');
		expect(cptNumber(0)).toBe('0');
	});
});

describe('formatNetwork and highlightNetwork', () => {
	it('round-trips', () => {
		for (const t of [BURGLARY_NET, CAR_NET, MJABE_NET]) {
			const n = net(t);
			expect(net(formatNetwork(n))).toEqual(n);
		}
		expect(formatNetwork(net('A (A): .5\nB | A: .9 .1'))).toBe('A (A): .5\nB | A: .9 .1\n');
	});

	it('keeps CPT entries as typed (".90" as on slide 19)', () => {
		const n = net('A: .5\nB | A: .90 1/20');
		const b = n.nodes.find((x) => x.name === 'B')!;
		expect(b.cpt).toEqual([0.9, 0.05]);
		expect([cptEntryText(b, 0), cptEntryText(b, 1)]).toEqual(['.90', '1/20']);
		expect(formatNetwork(n)).toBe('A: .5\nB | A: .90 1/20\n');
		expect(cptEntryText({ ...b, cptText: null }, 0)).toBe('.9');
	});

	it('colors names, short names, operators, numbers and comments', () => {
		const text = 'Alarm (A) | "x y": .9 .1 # c\nat: Alarm 1 2';
		const tokens = highlightNetwork(text).map((t) => [text.slice(t.from, t.to), t.className]);
		expect(tokens).toEqual([
			['Alarm', 'hl-name'],
			['(', 'hl-punct'],
			['A', 'hl-special'],
			[')', 'hl-punct'],
			['|', 'hl-operator'],
			['"x y"', 'hl-string'],
			[':', 'hl-operator'],
			['.9', 'hl-number'],
			['.1', 'hl-number'],
			['# c', 'hl-comment'],
			['at', 'hl-keyword'],
			[':', 'hl-operator'],
			['Alarm', 'hl-name'],
			['1', 'hl-number'],
			['2', 'hl-number']
		]);
	});
});
