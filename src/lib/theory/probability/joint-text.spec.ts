import { describe, expect, it } from 'vitest';
import { CAVITY_TOOTHACHE, DENTIST, TOOTHACHE_WEATHER, TWO_DICE } from './builtins';
import {
	MAX_ROWS,
	MAX_TABLE_TEXT,
	MAX_VALUES,
	MAX_VARIABLES,
	formatJointText,
	highlightJointText,
	parseJointText
} from './joint-text';

const errors = (text: string) =>
	parseJointText(text)
		.diagnostics.filter((d) => d.severity === 'error')
		.map((d) => d.message);

describe('parseJointText', () => {
	it('reads the slide 14 table', () => {
		const r = parseJointText(CAVITY_TOOTHACHE);
		expect(r.diagnostics).toEqual([]);
		expect(r.joint).toEqual({
			variables: [
				{ name: 'Cavity', values: ['false', 'true'] },
				{ name: 'Toothache', values: ['false', 'true'] }
			],
			p: [0.8, 0.1, 0.05, 0.05]
		});
		expect(r.lines.get(0)).toBe(3);
		expect(r.texts).toEqual(['0.8', '0.1', '0.05', '0.05']);
	});

	it('reads every built-in table', () => {
		for (const t of [DENTIST, TOOTHACHE_WEATHER, TWO_DICE]) {
			const r = parseJointText(t);
			expect(r.diagnostics).toEqual([]);
			expect(r.joint).not.toBeNull();
		}
		expect(parseJointText(TWO_DICE).joint!.p.every((x) => Math.abs(x - 1 / 36) < 1e-15)).toBe(true);
	});

	it('accepts commas, percentages, fractions, no P header and rows in any order', () => {
		const r = parseJointText('A, B\ny, n, 25%\nn, n, 1/4\ny, y, .25\nn, y, 0.25');
		expect(r.joint!.variables).toEqual([
			{ name: 'A', values: ['y', 'n'] },
			{ name: 'B', values: ['n', 'y'] }
		]);
		expect(r.joint!.p).toEqual([0.25, 0.25, 0.25, 0.25]);
	});

	it('warns about missing atomic events and takes them as 0', () => {
		const r = parseJointText('A B P\nt t 0.5\nf f 0.5');
		expect(r.joint!.p).toEqual([0.5, 0, 0, 0.5]);
		expect(r.texts).toEqual(['0.5', '0', '0', '0.5']);
		expect(r.diagnostics).toHaveLength(1);
		expect(r.diagnostics[0]).toMatchObject({ severity: 'warning' });
		expect(r.diagnostics[0].message).toMatch(/A = t ∧ B = f; A = f ∧ B = t/);
	});

	it('reports errors with spans', () => {
		expect(errors('')).toEqual([expect.stringMatching(/header line/)]);
		expect(errors('# only a comment')).toEqual([expect.stringMatching(/header line/)]);
		expect(errors('A B\nt 1')[0]).toMatch(/Expected 2 values \(A, B\) and a probability/);
		expect(errors('A A\nt t 1')[0]).toMatch(/listed twice/);
		expect(errors('A P B\nt t 1')[0]).toMatch(/probability column/);
		expect(errors('A\nt 0.5\nt 0.5')[0]).toMatch(/listed twice/);
		expect(errors('A\nt 0.5\nf 0.4')[0]).toMatch(/sum to 0\.9/);
		expect(errors('A\nt 1.5\nf 0')[0]).toMatch(/at most 1/);
		expect(errors('A\nt x\nf 0')[0]).toMatch(/not a probability/);
		expect(errors('A$\nt 1')[0]).toMatch(/not a variable name/);
		expect(errors('A\nt! 1')[0]).toMatch(/not a value/);
		expect(errors('A\n')[0]).toMatch(/List the atomic events/);
		expect(errors('A B C D E F\n')[0]).toMatch(`At most ${MAX_VARIABLES} variables`);
		const many = 'A\n' + Array.from({ length: MAX_VALUES + 1 }, (_, i) => `v${i} 0`).join('\n');
		expect(errors(many)[0]).toMatch(`At most ${MAX_VALUES} values`);
		expect(errors('x'.repeat(MAX_TABLE_TEXT + 1))[0]).toMatch(/too long/);
		const span = parseJointText('A\nt 0.5\nt 0.5').diagnostics[0].span;
		expect(span).toEqual({ start: 8, end: 13, source: null });
		const rows =
			'A B C D\n' +
			Array.from(
				{ length: MAX_ROWS + 1 },
				(_, i) => `${i % 4} ${(i >> 2) % 4} ${(i >> 4) % 4} ${i >> 6} 0`
			).join('\n');
		expect(errors(rows).some((m) => m.includes(`At most ${MAX_ROWS}`))).toBe(true);
		const big =
			'A B C D\n' +
			['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((v) => `${v} ${v} ${v} ${v} 0`).join('\n');
		expect(errors(big)[0]).toMatch(/would have 4096 atomic events/);
	});
});

describe('formatJointText', () => {
	it('round-trips with aligned columns', () => {
		const joint = parseJointText(CAVITY_TOOTHACHE).joint!;
		const text = formatJointText(joint, 'P(Cavity, Toothache)');
		expect(text).toBe(
			'# P(Cavity, Toothache)\nCavity  Toothache  P\nfalse   false      0.8\nfalse   true       0.1\ntrue    false      0.05\ntrue    true       0.05\n'
		);
		expect(parseJointText(text).joint).toEqual(joint);
		expect(formatJointText(parseJointText(TWO_DICE).joint!)).toMatch(
			/^Die1 {2}Die2 {2}P\n1 {5}1 {5}0\.027777777777/
		);
	});
});

describe('highlightJointText', () => {
	it('colors names, values, probabilities and comments', () => {
		const text = '# t\nA  P\nx, 0.5';
		const classes = highlightJointText(text).map((t) => [text.slice(t.from, t.to), t.className]);
		expect(classes).toEqual([
			['# t', 'hl-comment'],
			['A', 'hl-name'],
			['P', 'hl-keyword'],
			['x', 'hl-literal'],
			[',', 'hl-punct'],
			['0.5', 'hl-number']
		]);
	});
});
