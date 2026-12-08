import { describe, expect, it } from 'vitest';
import { BURGLARY_NET, isIndependent, parseNetwork } from '$lib/theory/probability';
import {
	MAX_PATHS,
	MAX_TRIPLES,
	candidateQuestions,
	explain,
	gradeIndependence,
	independenceDrill,
	independenceFeedback,
	pathArcs,
	pathText,
	questionTexts,
	type IndependenceDrill
} from './independence-drill';
import { adjacent } from './random-network';

const SEEDS = Array.from({ length: 120 }, (_, i) => i + 1);
const burglaryDrills = SEEDS.map((s) => independenceDrill(s, 'burglary'));
const generatedDrills = SEEDS.map((s) => independenceDrill(s, 'generated'));
const all = [...burglaryDrills, ...generatedDrills];

const burglary = parseNetwork(BURGLARY_NET).net!;

/** The burglar alarm drill with this question (X and Y in either order). */
function findQuestion(x: string, y: string, given: string[]): IndependenceDrill {
	for (let seed = 1; seed <= 2000; seed++) {
		const d = independenceDrill(seed, 'burglary');
		const q = d.question;
		const pair = (q.x === x && q.y === y) || (q.x === y && q.y === x);
		if (pair && q.given.join() === given.join()) return d;
	}
	throw new Error(`no drill asks ${x}, ${y} | ${given.join(', ')}`);
}

describe('candidateQuestions', () => {
	it('lists the non-adjacent pairs of the burglar alarm network with up to two observed nodes', () => {
		const qs = candidateQuestions(burglary, 2);
		// 6 non-adjacent pairs × (1 + 3 + 3) observed sets.
		expect(qs).toHaveLength(42);
		for (const q of qs) {
			expect(adjacent(burglary, q.x, q.y)).toBe(false);
			expect(q.given).not.toContain(q.x);
			expect(q.given).not.toContain(q.y);
		}
	});
});

describe('independenceDrill', () => {
	it('is reproducible from the seed', () => {
		expect(independenceDrill(9, 'generated')).toEqual(independenceDrill(9, 'generated'));
		expect(independenceDrill(9, 'burglary')).toEqual(independenceDrill(9, 'burglary'));
	});

	it('asks exam-sized questions and agrees with the engine', () => {
		for (const d of all) {
			const { x, y, given } = d.question;
			expect(adjacent(d.net, x, y)).toBe(false);
			expect(given.length).toBeLessThanOrEqual(2);
			expect(d.paths.length).toBeGreaterThan(0);
			expect(d.paths.length).toBeLessThanOrEqual(MAX_PATHS);
			expect(d.triples.length).toBeGreaterThan(0);
			expect(d.triples.length).toBeLessThanOrEqual(MAX_TRIPLES);
			expect(d.independent).toBe(isIndependent(d.net, [x], [y], given));
			// Independent exactly when every path is blocked.
			expect(d.independent).toBe(d.paths.every((p) => !p.active));
			for (const p of d.paths) {
				expect(p.nodes[0]).toBe(x);
				expect(p.nodes[p.nodes.length - 1]).toBe(y);
			}
		}
	});

	it('gives Yes and No answers in similar numbers', () => {
		for (const list of [burglaryDrills, generatedDrills]) {
			const yes = list.filter((d) => d.independent).length;
			expect(yes).toBeGreaterThan(list.length * 0.3);
			expect(yes).toBeLessThan(list.length * 0.7);
		}
	});

	it('asks about every pattern, blocked and active', () => {
		const seen = new Set(all.flatMap((d) => d.triples.map((t) => `${t.pattern}:${t.blocked}`)));
		for (const p of ['chain', 'common-cause', 'common-effect'])
			for (const b of [true, false]) expect(seen.has(`${p}:${b}`)).toBe(true);
	});

	it('does not repeat the previous burglar alarm question', () => {
		for (let i = 1; i < burglaryDrills.length; i++)
			expect(burglaryDrills[i].question).not.toEqual(burglaryDrills[i - 1].question);
	});

	it('keeps the network text parseable for the Bayesian networks tool', () => {
		for (const d of generatedDrills) {
			const parsed = parseNetwork(d.text);
			expect(parsed.net).not.toBeNull();
			expect(parsed.net!.nodes.map((n) => n.name).sort()).toEqual(
				d.net.nodes.map((n) => n.name).sort()
			);
		}
	});
});

describe('the slide statements (golden)', () => {
	it('slide 9: P(John | Alarm, Burglary) = P(John | Alarm)', () => {
		const d = findQuestion('JohnCalls', 'Burglary', ['Alarm']);
		expect(d.independent).toBe(true);
		expect(d.triples).toEqual([{ path: 0, node: 'Alarm', pattern: 'chain', blocked: true }]);
		const e = explain(d);
		expect(e.paths[0].triples).toEqual(['Alarm: causal chain, observed: blocked']);
		expect(e.conclusion).toMatch(/^The only path is blocked/);
		expect(e.rule).toContain('The parents of JohnCalls are Alarm');
	});

	it('slide 11: P(Burglary | Alarm, Earthquake) != P(Burglary | Alarm)', () => {
		const d = findQuestion('Burglary', 'Earthquake', ['Alarm']);
		expect(d.independent).toBe(false);
		expect(d.triples).toEqual([
			{ path: 0, node: 'Alarm', pattern: 'common-effect', blocked: false }
		]);
		const e = explain(d);
		expect(e.equation).toMatch(/ != /);
		expect(e.paths[0].text).toMatch(/→ Alarm ←/);
		expect(e.conclusion).toContain('is active, so');
	});

	it('a common effect opened by an observed descendant', () => {
		const d = findQuestion('Burglary', 'Earthquake', ['JohnCalls']);
		expect(d.independent).toBe(false);
		expect(explain(d).paths[0].triples).toEqual([
			'Alarm: common effect; its descendant JohnCalls is observed: active'
		]);
	});

	it('slide 14: John and Mary given Alarm (common cause, observed)', () => {
		const d = findQuestion('JohnCalls', 'MaryCalls', ['Alarm']);
		expect(d.independent).toBe(true);
		expect(d.triples[0]).toMatchObject({ pattern: 'common-cause', blocked: true });
	});
});

describe('text', () => {
	it('writes paths with their arcs and the question in the slides’ form', () => {
		expect(pathText({ nodes: ['Burglary', 'Alarm', 'Earthquake'], forward: [true, false] })).toBe(
			'Burglary → Alarm ← Earthquake'
		);
		expect(questionTexts({ x: 'JohnCalls', y: 'Burglary', given: ['Alarm'] })).toEqual({
			question: 'Is JohnCalls conditionally independent of Burglary given Alarm?',
			equation: 'Is P(JohnCalls | Alarm, Burglary) = P(JohnCalls | Alarm)?'
		});
		expect(questionTexts({ x: 'A', y: 'B', given: [] })).toEqual({
			question: 'Are A and B independent?',
			equation: 'Is P(A | B) = P(A)?'
		});
	});

	it('marks the arcs of the paths, active over blocked', () => {
		const arcs = pathArcs([
			{ nodes: ['A', 'B', 'C'], forward: [true, true], active: false },
			{ nodes: ['A', 'B', 'D', 'C'], forward: [true, false, true], active: true }
		]);
		expect([...arcs.entries()]).toEqual([
			['A→B', 'active'],
			['B→C', 'blocked'],
			['D→B', 'active'],
			['D→C', 'active']
		]);
	});

	it('explains with a verdict for each kind of question', () => {
		for (const d of all) {
			const e = explain(d);
			expect(e.verdict.startsWith(d.independent ? 'Yes' : 'No')).toBe(true);
			expect(e.paths).toHaveLength(d.paths.length);
		}
	});
});

describe('grading', () => {
	const d = findQuestion('Burglary', 'Earthquake', ['Alarm']);

	it('grades the answer, the patterns and the blocked triples', () => {
		const right = gradeIndependence(d, {
			independent: false,
			patterns: ['common-effect'],
			blocked: [false]
		});
		expect(right).toEqual({
			independent: 'right',
			patterns: { status: 'right', wrong: [] },
			blocked: { status: 'right', wrong: [] }
		});
		const wrong = gradeIndependence(d, { independent: true, patterns: ['chain'], blocked: [null] });
		expect(wrong.independent).toBe('wrong');
		expect(wrong.patterns).toEqual({ status: 'wrong', wrong: [0] });
		expect(wrong.blocked).toEqual({ status: 'blank', wrong: [] });
	});

	it('words the feedback per part', () => {
		const lines = independenceFeedback(
			d,
			gradeIndependence(d, { independent: null, patterns: ['chain'], blocked: [false] })
		);
		expect(lines).toEqual([
			{ status: 'wrong', text: 'Pattern: wrong.' },
			{ status: 'right', text: 'Blocked or active: right.' },
			{ status: 'blank', text: 'Conditionally independent? not answered.' }
		]);
		const many = generatedDrills.find((x) => x.triples.length > 1)!;
		const [patterns] = independenceFeedback(
			many,
			gradeIndependence(many, {
				independent: null,
				patterns: many.triples.map(() => 'common-effect' as const),
				blocked: []
			})
		);
		if (patterns.status === 'wrong') expect(patterns.text).toMatch(/of \d+ wrong or not answered/);
	});
});
