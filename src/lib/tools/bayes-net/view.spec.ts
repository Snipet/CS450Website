import { describe, expect, it } from 'vitest';
import {
	BURGLARY_NET,
	MJABE_NET,
	constructNetwork,
	enumerate,
	networkPaths,
	parseNetwork,
	tripleStatus
} from '$lib/theory/probability';
import { presetById } from './presets';
import {
	constructionAt,
	constructionSteps,
	equationText,
	factorText,
	inferenceSteps,
	jointView,
	knownPositions,
	listText,
	normalizeNetChoices,
	pathArcs,
	queryText,
	questionText,
	termAssignment,
	tripleText,
	usableTab,
	usedRows,
	valuesText
} from './view';

const net = parseNetwork(BURGLARY_NET).net!;
const B = 'Burglary';
const E = 'Earthquake';
const A = 'Alarm';
const J = 'JohnCalls';
const M = 'MaryCalls';

describe('usableTab', () => {
	it('opens a structure-only network on the independence tab instead of joint or inference', () => {
		const burglary = parseNetwork(BURGLARY_NET).net!;
		const mjabe = parseNetwork(MJABE_NET).net!;
		expect(usableTab(burglary, 'inference')).toBe('inference');
		expect(usableTab(mjabe, 'inference')).toBe('independence');
		expect(usableTab(mjabe, 'joint')).toBe('independence');
		expect(usableTab(mjabe, 'ordering')).toBe('ordering');
	});
});

describe('normalizeNetChoices', () => {
	it('drops unknown names and fills in defaults', () => {
		const base = presetById('burglary')!.value;
		const s = normalizeNetChoices(net, {
			...base,
			xs: ['Nope'],
			ys: [B, 'x'],
			given: [B, A],
			assignment: { [A]: false },
			query: 'Nope',
			evidence: { [M]: true, Nope: false },
			ordering: [M]
		});
		expect(s).toMatchObject({
			xs: [B],
			ys: [M],
			given: [A],
			assignment: { [B]: true, [E]: true, [A]: false, [J]: true, [M]: true },
			query: B,
			evidence: { [M]: true },
			ordering: [B, E, A, J, M]
		});
		const q = normalizeNetChoices(net, { ...base, query: M, evidence: { [M]: true, [J]: false } });
		expect([q.query, q.evidence]).toEqual([M, { [J]: false }]);
	});
});

describe('notation (slides 9–20)', () => {
	it('writes the slide 20 factorization', () => {
		const v = jointView(net, { [B]: false, [E]: false, [A]: true, [J]: true, [M]: true });
		expect(v.symbolic).toBe('P(¬b) P(¬e) P(a | ¬b, ¬e) P(j | a) P(m | a)');
		expect(v.numeric).toBe('.999 × .998 × .001 × .90 × .70');
		expect(factorText(net, v.factors[2])).toBe('P(a | ¬b, ¬e)');
		expect(usedRows(v.factors).get(A)).toEqual({ row: 3, value: true });
		expect(valuesText(net, { [J]: true, [B]: false })).toBe('¬b, j');
		expect(queryText(net, B, { [J]: true, [M]: true })).toBe('P(B | j, m)');
		expect(queryText(net, B, {})).toBe('P(B)');
	});

	it('phrases the questions as the slides do', () => {
		expect(questionText([J], [B], [A])).toBe(
			'Is JohnCalls conditionally independent of Burglary given Alarm?'
		);
		expect(questionText(['X'], ['Z'], [])).toBe('Are X and Z independent?');
		expect(questionText([J, M], [B, E], [A])).toBe(
			'Are JohnCalls and MaryCalls conditionally independent of Burglary and Earthquake given Alarm?'
		);
		expect(equationText(['John'], ['Burglary'], ['Alarm'], true)).toBe(
			'P(John | Alarm, Burglary) = P(John | Alarm)'
		);
		expect(equationText(['Burglary'], ['Earthquake'], ['Alarm'], false)).toBe(
			'P(Burglary | Alarm, Earthquake) != P(Burglary | Alarm)'
		);
		expect(equationText(['X'], ['Z'], [], false)).toBe('P(X | Z) != P(X)');
		expect(listText([])).toBe('');
		expect(listText(['a', 'b', 'c'])).toBe('a, b and c');
	});

	it('explains each triple', () => {
		expect(tripleText(tripleStatus(net, B, A, E, new Set([A])))).toBe(
			'Alarm: common effect, observed: active'
		);
		expect(tripleText(tripleStatus(net, B, A, E, new Set([J])))).toBe(
			'Alarm: common effect; its descendant JohnCalls is observed: active'
		);
		expect(tripleText(tripleStatus(net, B, A, E, new Set()))).toBe(
			'Alarm: common effect, not observed: blocked'
		);
		expect(tripleText(tripleStatus(net, B, A, J, new Set([A])))).toBe(
			'Alarm: causal chain, observed: blocked'
		);
		expect(tripleText(tripleStatus(net, J, A, M, new Set()))).toBe(
			'Alarm: common cause, not observed: active'
		);
	});

	it('marks the arcs of a path', () => {
		const p = networkPaths(net, [B], [E], [A]).paths[0];
		expect([...pathArcs(p)]).toEqual([
			['Burglary→Alarm', 'active'],
			['Earthquake→Alarm', 'active']
		]);
		expect(pathArcs(null).size).toBe(0);
	});
});

describe('inference steps', () => {
	it('lists the terms for b, their sum, the terms for ¬b, their sum, then normalizes', () => {
		const e = enumerate(net, B, { [J]: true, [M]: true }).result!;
		const steps = inferenceSteps(e);
		expect(steps).toHaveLength(11);
		expect(steps[4]).toEqual({ kind: 'sum', value: true });
		expect(steps[5]).toEqual({ kind: 'term', term: 4 });
		expect(steps.at(-1)).toEqual({ kind: 'normalize' });
		expect(termAssignment(e, 1)).toEqual({
			[J]: true,
			[M]: true,
			[B]: true,
			[E]: true,
			[A]: false
		});
	});
});

describe('construction steps', () => {
	it('adds a node, then its arcs (slides 25–32)', () => {
		const c = constructNetwork(net, [M, J, A, B, E]);
		expect(constructionSteps(c)).toHaveLength(10);
		const at = constructionAt(c, 4);
		expect(at.view).toEqual({ index: 2, kind: 'add' });
		expect([...at.added]).toEqual([M, J, A]);
		expect([...at.arcsFor]).toEqual([M, J]);
		expect(at.total).toBe(3);
		expect(constructionAt(c, 99).total).toBe(13);
	});

	it('reuses a known drawing for the same structure', () => {
		const mjabe = parseNetwork(MJABE_NET).net!;
		const c = constructNetwork(net, [M, J, A, B, E]);
		expect(knownPositions(c.net, net, [mjabe])?.get(M)).toEqual({ x: 0, y: 0 });
		expect(knownPositions(constructNetwork(net, [B, E, A, J, M]).net, net, [])?.get(A)).toEqual({
			x: 1.1,
			y: 1
		});
		expect(knownPositions(constructNetwork(net, [M, J, E, B, A]).net, net, [mjabe])).toBeNull();
	});
});
