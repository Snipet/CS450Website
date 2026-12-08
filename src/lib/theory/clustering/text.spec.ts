import { describe, expect, it } from 'vitest';
import { SIX_DISTANCES, SIX_NAMES, SIX_POINTS } from './lecture-data';
import {
	MAX_CENTROIDS,
	MAX_TEXT,
	coordText,
	formatPointsText,
	highlightPointsText,
	parseNumber,
	parsePointsText,
	pointName,
	pointTag
} from './text';

const errors = (text: string, options = {}) =>
	parsePointsText(text, options)
		.diagnostics.filter((d) => d.severity === 'error')
		.map((d) => d.message);

describe('parsePointsText', () => {
	it('reads named and unnamed points, commas, parentheses and comments', () => {
		const { data, diagnostics } = parsePointsText(
			'# data\nA: 1 2\n(3, 4)  # unnamed\n-0.5,.25\nB:5 −6\n\n'
		);
		expect(diagnostics).toEqual([]);
		expect(data!.points).toEqual([
			[1, 2],
			[3, 4],
			[-0.5, 0.25],
			[5, -6]
		]);
		expect(data!.names).toEqual(['A', null, null, 'B']);
		expect(data!.matrix).toBeNull();
	});

	it('reads axis names and centroid lines (when allowed)', () => {
		const { data } = parsePointsText(
			'x-axis: Age (years)\nY-Axis: Income ($)\ncentroid: 1 1\nCentroid: 2, 2\n1 1\n2 2',
			{ centroids: true }
		);
		expect(data!.xLabel).toBe('Age (years)');
		expect(data!.yLabel).toBe('Income ($)');
		expect(data!.centroids).toEqual([
			[1, 1],
			[2, 2]
		]);
		expect(errors('centroid: 1 1\n0 0')).toEqual(['This tool does not use centroid: lines.']);
	});

	it('reports problems with spans', () => {
		const r = parsePointsText('A: 1\nB: 1 2 3\nC: x 2\nA: 1 1\nbad name: 1 2\n1 2e9');
		expect(r.data).toBeNull();
		expect(r.diagnostics.map((d) => d.message)).toEqual([
			'Point A needs two coordinates: x and y.',
			'Point B has 3 numbers; it needs two (x and y).',
			'“x” is not a number.',
			"“bad name” is not a name: use letters, digits and _ . ' -.",
			'Coordinates are limited to ±1,000,000.'
		]);
		const span = r.diagnostics[2].span!;
		expect('A: 1\nB: 1 2 3\nC: x 2'.slice(span.start, span.end)).toBe('x');
		expect(errors('A: 1 1\nA: 2 2')[0]).toMatch(/already used/);
		expect(errors('a/b: 1 1')[0]).toMatch(/not a name/);
		expect(errors('abcdefghijklmnopqrstuvwxyz: 1 1')[0]).toMatch(/limited to 20/);
		expect(errors('x-axis:')[0]).toMatch(/needs an axis name/);
		expect(errors('# nothing')).toEqual(['The text has no points.']);
		expect(errors('x'.repeat(MAX_TEXT + 1))[0]).toMatch(/too long/);
	});

	it('limits points and centroids', () => {
		expect(errors('1 1\n2 2\n3 3', { maxPoints: 2 })).toEqual(['At most 2 points.']);
		const many =
			Array.from({ length: MAX_CENTROIDS + 1 }, () => 'centroid: 0 0').join('\n') + '\n1 1';
		expect(errors(many, { centroids: true })).toEqual([`At most ${MAX_CENTROIDS} centroids.`]);
	});

	it('warns about a repeated axis line', () => {
		const r = parsePointsText('x-axis: a\nx-axis: b\n1 1');
		expect(r.data!.xLabel).toBe('b');
		expect(r.diagnostics[0].severity).toBe('warning');
	});

	describe('matrix block', () => {
		const text = formatPointsText({
			points: SIX_POINTS,
			names: SIX_NAMES,
			matrix: SIX_DISTANCES.map((r) => [...r])
		});

		it('reads full rows next to the points (slide 41)', () => {
			const r = parsePointsText(text, { matrix: true });
			expect(r.diagnostics).toEqual([]);
			expect(r.data!.matrix).toEqual(SIX_DISTANCES);
			expect(r.data!.points).toEqual(SIX_POINTS);
			expect(errors(text)).toEqual(['This tool does not use a matrix: block.']);
		});

		it('reads a lower triangle without points, names from the rows', () => {
			const r = parsePointsText('matrix:\na: 0\nb: 3 0\nc: 4, 5, 0', { matrix: true });
			expect(r.data!.points).toEqual([]);
			expect(r.data!.names).toEqual(['a', 'b', 'c']);
			expect(r.data!.matrix).toEqual([
				[0, 3, 4],
				[3, 0, 5],
				[4, 5, 0]
			]);
			expect(parsePointsText('matrix:\n0\n1 0', { matrix: true }).data!.names).toEqual([
				null,
				null
			]);
		});

		it('reports shape, symmetry, sign and name problems', () => {
			const m = { matrix: true };
			expect(errors('matrix:\n0 1\n1 0 2', m)[0]).toMatch(/Row 2 has 3 values/);
			expect(errors('matrix:\n0 1\n2 0', m)[0]).toMatch(/symmetric: d\(row 1, row 2\) = 1/);
			expect(errors('matrix:\n0\n-1 0', m)[0]).toBe('Distances cannot be negative.');
			expect(errors('matrix:\n0\nx 0', m)[0]).toBe('“x” is not a number.');
			expect(errors('matrix:', m)[0]).toBe('The matrix has no rows.');
			expect(errors('matrix: 0', m)[0]).toMatch(/on the lines after/);
			expect(errors('A: 0 0\nB: 1 1\nmatrix:\n0', m)[0]).toMatch(/1 row but there are 2 points/);
			expect(errors('A: 0 0\nB: 1 1\nmatrix:\nA: 0\nC: 1 0', m)[0]).toBe(
				'Row 2 is named C but point 2 is B.'
			);
			expect(errors('matrix:\na: 0\na: 1 0', m)[0]).toMatch(/already used/);
			// Row names follow the point-name rules.
			expect(errors('matrix:\n<b>: 0\nb: 1 0', m)[0]).toMatch(/is not a name/);
			expect(errors(`matrix:\n${'n'.repeat(21)}: 0\nb: 1 0`, m)[0]).toMatch(/limited to 20/);
			expect(errors('matrix:\n0\n1 0\n1 1 0', { matrix: true, maxPoints: 2 })[0]).toMatch(
				/more than 2 rows/
			);
			const diag = parsePointsText('matrix:\n1\n2 0', m);
			expect(diag.diagnostics[0]).toMatchObject({ severity: 'warning' });
			expect(diag.data!.matrix![0][0]).toBe(0);
		});
	});
});

describe('formatPointsText', () => {
	it('round-trips points, names, axes and centroids', () => {
		const data = {
			points: [
				[1.5, -2],
				[0.001, 3]
			],
			names: ['A', null],
			centroids: [[1, 1]],
			xLabel: 'x',
			yLabel: 'y'
		};
		const text = formatPointsText(data, { comment: 'two points' });
		expect(text).toBe('# two points\nx-axis: x\ny-axis: y\ncentroid: 1 1\nA: 1.5 -2\n0.001 3');
		const back = parsePointsText(text, { centroids: true }).data!;
		expect(back.points).toEqual(data.points);
		expect(back.names).toEqual(data.names);
		expect(back.centroids).toEqual(data.centroids);
		expect(formatPointsText({ points: [[1, 2]], names: [null] }, { decimals: 2 })).toBe(
			'1.00 2.00'
		);
	});
	it('writes a matrix block with aligned names', () => {
		const t = formatPointsText({
			points: [],
			names: ['a', 'bb'],
			matrix: [
				[0, 1],
				[1, 0]
			]
		});
		expect(t).toBe('matrix:\na:  0.00 1.00\nbb: 1.00 0.00');
	});
});

describe('helpers', () => {
	it('parseNumber', () => {
		expect(parseNumber('−1.5')).toBe(-1.5);
		expect(parseNumber('.5')).toBe(0.5);
		expect(parseNumber('2e3')).toBe(2000);
		expect(parseNumber('1.2.3')).toBeNull();
		expect(parseNumber('')).toBeNull();
	});
	it('coordText, pointName, pointTag', () => {
		expect(coordText(-0)).toBe('0');
		expect(coordText(0.1 + 0.2)).toBe('0.30000000000000004');
		expect(pointName(['A', null], 1)).toBe('point 2');
		expect(pointName(['A', null], 0)).toBe('A');
		expect(pointTag(['A', null], 1)).toBe('2');
	});
	it('highlightPointsText marks directives, names, numbers, punctuation and comments', () => {
		const text = 'x-axis: Age\ncentroid: 1, 2\nA: (3 4) # c\nmatrix:\nA: 0';
		const tok = (cls: string) =>
			highlightPointsText(text)
				.filter((t) => t.className === cls)
				.map((t) => text.slice(t.from, t.to));
		expect(tok('hl-keyword')).toEqual(['x-axis', 'centroid', 'matrix']);
		expect(tok('hl-name')).toEqual(['A', 'A']);
		expect(tok('hl-number')).toEqual(['1', '2', '3', '4', '0']);
		expect(tok('hl-string')).toEqual(['Age']);
		expect(tok('hl-comment')).toEqual(['# c']);
		expect(tok('hl-punct')).toContain(',');
		expect(highlightPointsText('x'.repeat(MAX_TEXT + 1))).toEqual([]);
	});
});
