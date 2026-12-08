import { describe, expect, it } from 'vitest';
import { backtrack, checkAssignment, parseCspText, seededRandom } from '$lib/theory/csp';
import {
	MAP_COLUMNS,
	MAP_ROWS,
	gradeOrdering,
	gridMapBorders,
	gridMapText,
	mrvTieForSeed,
	orderingDrill,
	orderingFeedback,
	parseValueOrder,
	partialText,
	randomGridMap,
	toolStep,
	variableName,
	type OrderingAnswers,
	type OrderingDrill
} from './ordering-drill';

const rightAnswers = (d: OrderingDrill): OrderingAnswers => ({
	mrv: d.mrvSet,
	degree: d.state.degree.variable,
	mrvDegree: d.state.mrvDegree.variable,
	left: d.lcvValues.map((v) => String(d.lcv.find((r) => r.value === v)!.left)),
	order: d.lcv.map((r) => r.value).join(', ')
});

describe('randomGridMap', () => {
	it('grows connected regions of two cells or more, named in reading order', () => {
		const rand = seededRandom(6);
		let maps = 0;
		for (let k = 0; k < 200; k++) {
			const map = randomGridMap(rand, 7);
			if (!map) continue;
			maps++;
			expect(map.cells).toHaveLength(MAP_COLUMNS * MAP_ROWS);
			expect(map.names).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
			// Reading order: each region's first cell comes after the previous region's.
			const firsts = map.names.map((_, r) => map.cells.indexOf(r));
			expect([...firsts].sort((a, b) => a - b)).toEqual(firsts);
			for (let r = 0; r < 7; r++) {
				const mine = map.cells.flatMap((x, i) => (x === r ? [i] : []));
				expect(mine.length).toBeGreaterThanOrEqual(2);
				// Connected through cell sides.
				const seen = new Set([mine[0]]);
				const queue = [mine[0]];
				while (queue.length) {
					const c = queue.shift()!;
					const col = c % MAP_COLUMNS;
					const next = [c - MAP_COLUMNS, c + MAP_COLUMNS];
					if (col > 0) next.push(c - 1);
					if (col < MAP_COLUMNS - 1) next.push(c + 1);
					for (const o of next)
						if (map.cells[o] === r && !seen.has(o)) {
							seen.add(o);
							queue.push(o);
						}
				}
				expect(seen.size).toBe(mine.length);
				// The label sits on one of the region's cells.
				const { x, y } = map.labels[r];
				expect(map.cells[Math.floor(y) * MAP_COLUMNS + Math.floor(x)]).toBe(r);
			}
		}
		expect(maps).toBeGreaterThan(20);
	});

	it('lists exactly the pairs of regions that share a cell side, and draws those sides', () => {
		const map = randomGridMap(seededRandom(2), 6)!;
		const pairs = new Set<string>();
		let sides = 0;
		for (let i = 0; i < map.cells.length; i++) {
			const right = i % MAP_COLUMNS < MAP_COLUMNS - 1 ? i + 1 : -1;
			const below = i + MAP_COLUMNS < map.cells.length ? i + MAP_COLUMNS : -1;
			for (const o of [right, below])
				if (o >= 0 && map.cells[o] !== map.cells[i]) {
					sides++;
					const [a, b] = [map.cells[i], map.cells[o]].sort();
					pairs.add(`${a},${b}`);
				}
		}
		expect(map.edges.map((e) => e.join())).toEqual([...pairs].sort());
		expect(gridMapBorders(map).inner.match(/M/g)).toHaveLength(sides);
		expect(gridMapBorders(map).outer).toBe(`M0,0H${MAP_COLUMNS}V${MAP_ROWS}H0Z`);
		const { csp, diagnostics } = parseCspText(gridMapText(map));
		expect(diagnostics).toEqual([]);
		expect(csp!.constraints).toHaveLength(map.edges.length);
		expect(csp!.variables[0].domain).toEqual(['red', 'green', 'blue']);
	});
});

describe('orderingDrill', () => {
	it('starts the Australia map at the state of slide 25', () => {
		const d = orderingDrill(1, 'australia');
		expect(partialText(d)).toBe('WA = red, NT = green');
		expect(d.cite).toEqual({ deck: 'csp', slide: 25 });
		const names = (list: readonly number[]) => list.map((v) => variableName(d, v));
		expect(names(d.mrvSet)).toEqual(['SA']);
		// NSW and SA both have 3 unassigned neighbors; NSW is listed first.
		expect(names(d.state.degree.tied)).toEqual(['NSW', 'SA']);
		expect(variableName(d, d.state.degree.variable)).toBe('NSW');
		expect(variableName(d, d.state.mrvDegree.variable)).toBe('SA');
		expect(variableName(d, d.lcvVariable)).toBe('Q');
		expect(d.lcvValues).toEqual(['red', 'blue']);
		expect(d.lcv.map((r) => [r.value, r.left, r.ruledOut])).toEqual([
			['red', 3, 1],
			['blue', 2, 2]
		]);
		// "Allows 1 value for SA" / "Allows 0 values for SA".
		const sa = (value: string) =>
			d.lcv
				.find((r) => r.value === value)!
				.neighbors.find((n) => variableName(d, n.variable) === 'SA')!.kept;
		expect(sa('red')).toEqual(['blue']);
		expect(sa('blue')).toEqual([]);
		expect(d.lcvNeighbors.map((n) => [variableName(d, n.variable), n.legal])).toEqual([
			['NSW', ['red', 'green', 'blue']],
			['SA', ['blue']]
		]);
	});

	it('generates problems whose answers do not depend on tie rules, on both maps', () => {
		for (const source of ['australia', 'generated'] as const)
			for (let seed = 2; seed <= 60; seed++) {
				const d = orderingDrill(seed, source);
				expect(d.source).toBe(source);
				expect(d.map === null).toBe(source === 'australia');
				expect(checkAssignment(d.csp, d.values).consistent).toBe(true);
				expect(d.unassigned.length).toBeGreaterThanOrEqual(3);
				const fewest = Math.min(...d.state.candidates.map((c) => c.legal));
				expect(fewest).toBeGreaterThan(0);
				expect(d.mrvSet).toEqual(
					d.state.candidates.filter((c) => c.legal === fewest).map((c) => c.variable)
				);
				if (mrvTieForSeed(seed)) {
					expect(d.mrvSet.length).toBeGreaterThanOrEqual(2);
					expect(d.state.mrvDegree.tied).toEqual([]);
				} else expect(d.mrvSet).toHaveLength(1);
				expect(d.state.degree.tied).toEqual([]);
				// LCV: distinct counts, most values left first; left + ruled out is the same for every value.
				const lefts = d.lcv.map((r) => r.left);
				expect(new Set(lefts).size).toBe(lefts.length);
				expect([...lefts].sort((a, b) => b - a)).toEqual(lefts);
				const before = d.lcvNeighbors.reduce((s, n) => s + n.legal.length, 0);
				for (const r of d.lcv) expect(r.left + r.ruledOut).toBe(before);
				expect([...d.lcvValues].sort()).toEqual(d.lcv.map((r) => r.value).sort());
			}
	});

	it('is reproducible per seed and map', () => {
		expect(orderingDrill(5, 'generated').text).toBe(orderingDrill(5, 'generated').text);
		expect(partialText(orderingDrill(5, 'australia'))).toBe(
			partialText(orderingDrill(5, 'australia'))
		);
		expect(orderingDrill(5, 'generated').text).not.toBe(orderingDrill(6, 'generated').text);
	});
});

describe('toolStep', () => {
	it('is the backtracking tool’s step that selects the next variable after the assignments', () => {
		for (const seed of [1, 2, 3, 7]) {
			const d = orderingDrill(seed, seed % 2 ? 'australia' : 'generated');
			const run = backtrack(d.csp, {
				variableOrdering: 'mrv-degree',
				valueOrdering: 'lcv',
				inference: 'none',
				first: d.partial
			});
			const s = run.steps[toolStep(d)];
			expect(s.kind).toBe('select');
			if (s.kind === 'select') {
				expect(s.reason).toBe('mrv-degree');
				expect(s.variable).toBe(d.state.mrvDegree.variable);
			}
		}
	});
});

describe('parseValueOrder', () => {
	it('reads values in any case with commas, spaces or arrows, and lists unknown tokens', () => {
		expect(parseValueOrder('Red, blue', ['red', 'blue'])).toEqual({
			values: ['red', 'blue'],
			unknown: []
		});
		expect(parseValueOrder('blue → red', ['red', 'blue']).values).toEqual(['blue', 'red']);
		expect(parseValueOrder('green red', ['red', 'blue'])).toEqual({
			values: ['red'],
			unknown: ['green']
		});
	});
});

describe('gradeOrdering and orderingFeedback', () => {
	const d = orderingDrill(1, 'australia');

	it('grades right answers right', () => {
		const g = gradeOrdering(d, rightAnswers(d));
		const lines = orderingFeedback(d, g);
		expect(lines.every((l) => l.status === 'right')).toBe(true);
		expect(lines.map((l) => l.text)).toEqual([
			'Fewest legal values (MRV): right.',
			'Degree heuristic: right.',
			'MRV with the degree tie-breaker: right.',
			'Values left for each value of Q: right.',
			'LCV order for Q: right.'
		]);
	});

	it('marks blank and partial answers as not answered', () => {
		const g = gradeOrdering(d, { mrv: [], degree: null, mrvDegree: null, left: [], order: '' });
		expect([g.mrv.status, g.degree, g.mrvDegree, g.left, g.order]).toEqual([
			'blank',
			'blank',
			'blank',
			'blank',
			'blank'
		]);
		const partial = gradeOrdering(d, { ...rightAnswers(d), left: ['3', ''] });
		expect(partial.left).toBe('blank');
		expect(orderingFeedback(d, partial)[3].text).toBe(
			'Values left for each value of Q: not every value is answered.'
		);
	});

	it('says what is off without the answer', () => {
		const right = rightAnswers(d);
		const nt = d.unassigned.find((v) => !d.mrvSet.includes(v))!;
		const g = gradeOrdering(d, {
			mrv: [...right.mrv, nt],
			degree: d.state.mrvDegree.variable,
			mrvDegree: right.mrvDegree,
			left: ['2', '2'],
			order: 'blue, green'
		});
		const lines = orderingFeedback(d, g).map((l) => l.text);
		expect(lines[0]).toBe('Fewest legal values (MRV): wrong (1 marked variable has more).');
		expect(lines[1]).toBe('Degree heuristic: wrong.');
		expect(lines[3]).toBe(
			'Values left for each value of Q: wrong for 1 of 2 values (outlined in red).'
		);
		expect(g.wrongLeft).toEqual([0]);
		expect(lines[4]).toBe(
			'LCV order for Q: wrong: green is not among Q’s legal values (red, blue).'
		);
		expect(gradeOrdering(d, { ...right, order: 'blue, red' }).order).toBe('wrong');
		expect(gradeOrdering(d, { ...right, order: 'red' }).order).toBe('wrong');
	});
});
