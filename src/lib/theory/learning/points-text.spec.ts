import { describe, expect, it } from 'vitest';
import { KNN_FIGURE, NN_TOY, SEISMIC } from './lecture-data';
import { MAX_CLASSES, MAX_POINTS, formatPoints, highlightPoints, parsePoints } from './points-text';

const errors = (text: string) =>
	parsePoints(text)
		.diagnostics.filter((d) => d.severity === 'error')
		.map((d) => d.message);

describe('parsePoints', () => {
	it('reads x y class lines with optional names, commas, and comments', () => {
		const { data, diagnostics } = parsePoints(
			'# toy\nS1: 44 36 "class 1"\n65, 37, "class 2" # C1\n'
		);
		expect(diagnostics).toEqual([]);
		expect(data).toEqual({
			points: [
				{ x: 44, y: 36, label: 'class 1', name: 'S1' },
				{ x: 65, y: 37, label: 'class 2' }
			],
			classes: ['class 1', 'class 2']
		});
	});
	it('keeps a classes: line order', () => {
		const { data } = parsePoints('classes: b, a\n1 1 a\n2 2 b');
		expect(data?.classes).toEqual(['b', 'a']);
	});
	it('reports errors with spans', () => {
		const { diagnostics } = parsePoints('1 x red');
		expect(diagnostics[0]).toMatchObject({
			severity: 'error',
			message: '“x” is not a number.',
			span: { start: 2, end: 3 }
		});
		expect(errors('1 2')).toEqual(['Expected x, y and a class, e.g. “2.5 4 red”.']);
		expect(errors('1 2 a b')).toEqual(['Unexpected “b” after the class.']);
		expect(errors('1 2 "a')).toEqual(['This quote is not closed.']);
		expect(errors('classes: a\n1 2 b')).toEqual(['“b” is not one of the listed classes (a).']);
		expect(errors('1 2 a\nclasses: a')).toEqual(['Put the “classes:” line before the points.']);
		expect(errors('classes: a\nclasses: b')[0]).toBe(
			'The classes are already listed on an earlier line.'
		);
		expect(errors('classes:')).toEqual(['List the class names after “classes:”.']);
		expect(errors('9999999 1 a')[0]).toMatch(/^Coordinates must be between/);
		expect(errors('')).toEqual(['No points yet: write one point per line as x y class.']);
		expect(errors('1 2 3 : 4')[0]).toMatch(/^Unexpected “:”/);
	});
	it('limits points and classes', () => {
		const many = Array.from({ length: MAX_POINTS + 5 }, (_, i) => `${i} 0 a`).join('\n');
		expect(errors(many)).toEqual([`At most ${MAX_POINTS} points.`]);
		const classes = Array.from({ length: MAX_CLASSES + 1 }, (_, i) => `0 0 c${i}`).join('\n');
		expect(errors(classes)).toEqual([`At most ${MAX_CLASSES} classes.`]);
	});
	it('warns about repeated names and classes', () => {
		const { data, diagnostics } = parsePoints('classes: a, a\nP: 0 0 a\nP: 1 1 a');
		expect(data?.points).toHaveLength(2);
		expect(diagnostics.map((d) => d.severity)).toEqual(['warning', 'warning']);
	});
});

describe('formatPoints', () => {
	it('round-trips the lecture sets', () => {
		for (const set of [NN_TOY, SEISMIC, KNN_FIGURE])
			expect(parsePoints(formatPoints(set)).data).toEqual(set);
	});
	it('writes a classes: line when needed', () => {
		const text = formatPoints({ points: [{ x: 1.5, y: -2, label: 'b' }], classes: ['a', 'b'] });
		expect(text).toBe('classes: a, b\n1.5 -2 b');
	});
});

describe('highlightPoints', () => {
	it('colors numbers, names, classes by order, and comments', () => {
		const text = 'S1: 1 2 a\n3 4 "b" # c';
		const tokens = highlightPoints(text).map((t) => [text.slice(t.from, t.to), t.className]);
		expect(tokens).toEqual([
			['S1', 'hl-name'],
			[':', 'hl-punct'],
			['1', 'hl-number'],
			['2', 'hl-number'],
			['a', 'hl-tok-0'],
			['3', 'hl-number'],
			['4', 'hl-number'],
			['"b"', 'hl-tok-1'],
			['# c', 'hl-comment']
		]);
	});
	it('colors the classes line', () => {
		const text = 'classes: x, y';
		expect(highlightPoints(text).map((t) => t.className)).toEqual([
			'hl-keyword',
			'hl-punct',
			'hl-tok-0',
			'hl-punct',
			'hl-tok-1'
		]);
	});
});
