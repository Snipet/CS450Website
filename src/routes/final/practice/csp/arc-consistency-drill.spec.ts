import { describe, expect, it } from 'vitest';
import {
	checkAssignment,
	findSupport,
	parseCspText,
	seededRandom,
	solveAll
} from '$lib/theory/csp';
import {
	AC_KINDS,
	MAX_TRACE_CHECKS,
	MAX_TRACE_CHECKS_ALL,
	acDrill,
	acFeedback,
	acKindForSeed,
	arcKey,
	arcLabel,
	diagramLayout,
	drawable,
	gradeAc,
	networkText,
	randomNetwork,
	removedValues,
	solutionText,
	traceRows,
	type AcAnswers,
	type AcDrill
} from './arc-consistency-drill';

/** Answers that are all right. */
const rightAnswers = (d: AcDrill): AcAnswers => ({
	deleted: removedValues(d),
	arcDeleted: d.arcRemoved,
	revisit: d.revisitArcs.map(arcKey),
	outcome: d.outcome
});

describe('randomNetwork', () => {
	it('makes connected networks of 3–5 variables with 2–4 values and one constraint per pair', () => {
		const rand = seededRandom(3);
		for (let k = 0; k < 300; k++) {
			const style = (['mixed', 'different', 'triangle'] as const)[k % 3];
			const spec = randomNetwork(rand, style);
			const n = spec.domains.length;
			expect(n).toBeGreaterThanOrEqual(3);
			expect(n).toBeLessThanOrEqual(5);
			for (const d of spec.domains) {
				expect(d.length).toBeGreaterThanOrEqual(2);
				expect(d.length).toBeLessThanOrEqual(4);
				expect([...d].sort((x, y) => x - y)).toEqual(d);
				for (const x of d) expect([1, 2, 3, 4]).toContain(x);
			}
			const pairs = spec.constraints.map((c) => [Math.min(c.a, c.b), Math.max(c.a, c.b)].join());
			expect(new Set(pairs).size).toBe(pairs.length);
			// Connected: every variable reachable from A.
			const seen = new Set([0]);
			for (let changed = true; changed;) {
				changed = false;
				for (const c of spec.constraints)
					if (seen.has(c.a) !== seen.has(c.b)) {
						seen.add(c.a).add(c.b);
						changed = true;
					}
			}
			expect(seen.size).toBe(n);
		}
	});

	it('plants three variables with the same two values, pairwise ≠ (triangle style)', () => {
		const spec = randomNetwork(seededRandom(8), 'triangle');
		const ne = spec.constraints.filter((c) => c.rel === '≠');
		expect(ne).toHaveLength(3);
		const tri = [...new Set(ne.flatMap((c) => [c.a, c.b]))];
		expect(tri).toHaveLength(3);
		expect(new Set(tri.map((v) => spec.domains[v].join()))).toHaveProperty('size', 1);
	});

	it('writes CSP text the parser reads back, in the order written', () => {
		const text = networkText({
			domains: [
				[1, 2, 3],
				[2, 4],
				[1, 2]
			],
			constraints: [
				{ a: 1, b: 0, rel: '<' },
				{ a: 0, b: 2, rel: '≠' },
				{ a: 1, b: 2, rel: '=' }
			]
		});
		expect(text.split('\n').slice(1)).toEqual([
			'A in {1, 2, 3}',
			'B in {2, 4}',
			'C in {1, 2}',
			'B < A',
			'A != C',
			'B = C'
		]);
		const { csp, diagnostics } = parseCspText(text);
		expect(diagnostics).toEqual([]);
		expect(csp!.constraints.map((c) => c.label)).toEqual(['B < A', 'A ≠ C', 'B = C']);
	});
});

describe('diagramLayout and drawable', () => {
	const csp = (lines: string[]) => parseCspText(lines.join('\n')).csp!;
	it('puts the variables on a circle, A–E too, and each box on its constraint’s line', () => {
		const five = csp(['A, B, C, D, E in {1, 2}', 'A != B', 'A < C', 'D = E']);
		const { variables, constraints } = diagramLayout(five);
		const cx = variables.reduce((s, p) => s + p.x, 0) / 5;
		const cy = variables.reduce((s, p) => s + p.y, 0) / 5;
		const radii = variables.map((p) => Math.hypot(p.x - cx, p.y - cy));
		for (const r of radii) expect(r).toBeCloseTo(radii[0], 0);
		five.constraints.forEach((c, id) => {
			const [p, q] = c.scope.map((v) => variables[v]);
			const b = constraints[id];
			// On the segment p–q: the cross product is ~0 and b lies between p and q.
			expect(Math.abs((q.x - p.x) * (b.y - p.y) - (q.y - p.y) * (b.x - p.x))).toBeLessThan(
				1e-6 * Math.hypot(q.x - p.x, q.y - p.y) ** 2 + 1
			);
			expect(Math.min(p.x, q.x) - 1e-6).toBeLessThanOrEqual(b.x);
			expect(b.x).toBeLessThanOrEqual(Math.max(p.x, q.x) + 1e-6);
		});
	});

	it('accepts a triangle, a path and the square with one diagonal', () => {
		expect(drawable(csp(['A, B, C in {1, 2}', 'A != B', 'B != C', 'A != C']))).toBe(true);
		expect(drawable(csp(['A, B, C in {1, 2}', 'A != B', 'B < C']))).toBe(true);
		expect(
			drawable(csp(['A, B, C, D in {1, 2}', 'A != B', 'B != C', 'C != D', 'A != D', 'A < C']))
		).toBe(true);
	});

	it('rejects both diagonals of the square (a line runs through the other box)', () => {
		expect(drawable(csp(['A, B, C, D in {1, 2}', 'A < C', 'B < D', 'A != B']))).toBe(false);
	});
});

describe('acDrill', () => {
	it('picks every kind, the same one for the same seed', () => {
		const kinds = Array.from({ length: 40 }, (_, seed) => acKindForSeed(seed));
		expect(new Set(kinds)).toEqual(new Set(AC_KINDS));
		expect(acKindForSeed(17)).toBe(acKindForSeed(17));
	});

	it('gives a network of the asked kind whose answers the engine confirms', () => {
		for (let seed = 1; seed <= 120; seed++) {
			const d = acDrill(seed);
			const all = acDrill(seed, 'all');
			expect(d.kind).toBe(acKindForSeed(seed));
			expect(all.text).toBe(d.text);
			// The rule changes the trace, not the domains.
			expect(all.final).toEqual(d.final);
			expect(d.run.checks).toBeLessThanOrEqual(MAX_TRACE_CHECKS);
			expect(all.run.checks).toBeLessThanOrEqual(MAX_TRACE_CHECKS_ALL);
			expect(drawable(d.csp)).toBe(true);

			// Outcome per slide 15, and the kind's solution count (solveAll searches independently).
			const count = solveAll(d.csp).count;
			if (d.kind === 'empty') {
				expect(d.outcome).toBe('empty');
				expect(count).toBe(0);
			}
			if (d.kind === 'unique') {
				expect(d.outcome).toBe('unique');
				expect(count).toBe(1);
				expect(checkAssignment(d.csp, d.solutions[0]).solution).toBe(true);
			}
			if (d.kind === 'several-solvable') {
				expect(d.outcome).toBe('several');
				expect(d.solutions.length).toBe(count);
				expect(count).toBeGreaterThan(0);
			}
			if (d.kind === 'several-unsolvable') {
				expect(d.outcome).toBe('several');
				expect(count).toBe(0);
			}

			// The final domains are arc consistent and lose no value of a solution.
			d.final.forEach((dom, v) => {
				for (const x of dom) {
					expect(d.start[v]).toContain(x);
					for (const c of d.csp.constraints)
						if (c.scope.includes(v))
							expect(findSupport(c, c.scope.indexOf(v), x, d.final)).not.toBeNull();
				}
			});
			for (const s of solveAll(d.csp).solutions)
				s.forEach((x, v) => expect(d.final[v]).toContain(x));

			// The question arc deletes some values, keeps others, and has arcs to revisit.
			expect(d.arcRemoved.length).toBeGreaterThan(0);
			expect(d.arcKept.length).toBeGreaterThan(0);
			expect(d.revisitArcs.length).toBeGreaterThan(0);
			expect(all.revisitArcs.length).toBe(d.revisitArcs.length + 1);
			for (const a of d.revisitArcs) {
				expect(a.constraint).not.toBe(d.arc.constraint);
				expect(d.csp.constraints[a.constraint].scope).toContain(d.arc.variable);
				expect(a.variable).not.toBe(d.arc.variable);
			}
		}
	});

	it('is reproducible', () => {
		expect(acDrill(9).text).toBe(acDrill(9).text);
		expect(acDrill(9).arc).toEqual(acDrill(9).arc);
		expect(acDrill(9).text).not.toBe(acDrill(10).text);
	});
});

describe('traceRows', () => {
	it('lists TDA’s start, one row per arc check, and the outcome (the tool’s sentences)', () => {
		const d = acDrill(2);
		const rows = traceRows(d);
		expect(rows[0].check).toBeNull();
		expect(rows[0].text).toBe(
			`TDA starts with all ${d.arcs.length} arcs ⟨X, c⟩ of the network, in constraint order.`
		);
		expect(rows[0].todo).toEqual(d.arcs.map((a) => arcLabel(d, a)));
		expect(rows.filter((r) => r.check !== null)).toHaveLength(d.run.checks);
		expect(rows.at(-1)!.text).toMatch(/^TDA is empty\./);
		expect(rows.at(-1)!.todo).toEqual([]);
		expect(rows.filter((r) => r.removes).length).toBeGreaterThanOrEqual(2);
	});
});

describe('gradeAc and acFeedback', () => {
	const d = acDrill(4);

	it('grades right answers right', () => {
		const g = gradeAc(d, rightAnswers(d));
		expect(g).toMatchObject({
			domains: 'right',
			wrongVariables: [],
			outcome: 'right'
		});
		expect(g.arc.status).toBe('right');
		expect(g.revisit.status).toBe('right');
		expect(acFeedback(d, g).every((l) => l.status === 'right')).toBe(true);
	});

	it('marks blank parts as not answered', () => {
		const g = gradeAc(d, { deleted: [], arcDeleted: [], revisit: [], outcome: null });
		expect([g.domains, g.arc.status, g.revisit.status, g.outcome]).toEqual([
			'blank',
			'blank',
			'blank',
			'blank'
		]);
		expect(acFeedback(d, g)[0].text).toBe(
			'Final domains: not answered. Press the values arc consistency deletes.'
		);
	});

	it('names what is wrong without the answer', () => {
		const right = rightAnswers(d);
		const deleted = right.deleted.map((x) => [...x]);
		// Delete every value of the first variable that keeps some: that variable is wrong.
		const v = d.final.findIndex((dom) => dom.length > 0);
		deleted[v] = [...d.start[v]];
		const extraArc = d.arcs.find((a) => !d.revisitArcs.some((r) => arcKey(r) === arcKey(a)))!;
		const g = gradeAc(d, {
			deleted,
			arcDeleted: d.arcKept.map((k) => k.value),
			revisit: [...right.revisit.slice(1), arcKey(extraArc)],
			outcome: d.outcome === 'empty' ? 'unique' : 'empty'
		});
		expect(g.wrongVariables).toEqual([v]);
		const lines = acFeedback(d, g).map((l) => l.text);
		expect(lines[0]).toBe(`Final domains: 1 of ${d.start.length} wrong (outlined in red).`);
		expect(lines[1]).toContain('wrong (');
		expect(lines[2]).toBe(
			'Arcs to revisit: wrong (1 arc missing; 1 arc that does not need revisiting).'
		);
		expect(lines[3]).toBe('Outcome: wrong.');
		for (const line of lines.slice(1))
			for (const a of d.revisitArcs) expect(line).not.toContain(arcLabel(d, a));
	});

	it('writes a solution as assignments in variable order', () => {
		expect(
			solutionText(
				d,
				d.csp.variables.map((_, i) => i + 1)
			)
		).toMatch(/^A = 1, B = 2, C = 3/);
	});
});
