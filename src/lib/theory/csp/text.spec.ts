import { describe, expect, it } from 'vitest';
import type { Diagnostic } from '../diagnostics';
import {
	MAX_CONSTRAINTS,
	MAX_DOMAIN_SIZE,
	MAX_TEXT_LENGTH,
	MAX_VARIABLES,
	alldiffCheck,
	formatDomain,
	formatValue,
	highlightCspText,
	parseCspText
} from './text';
import type { Csp } from './types';

const csp = (text: string): Csp => {
	const { csp, diagnostics } = parseCspText(text);
	expect(diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
	return csp!;
};
/** The one diagnostic of `severity`, with the text its span covers. */
const only = (text: string, severity: Diagnostic['severity'] = 'error') => {
	const ds = parseCspText(text).diagnostics.filter((d) => d.severity === severity);
	expect(ds).toHaveLength(1);
	const d = ds[0];
	return { message: d.message, at: d.span ? text.slice(d.span.start, d.span.end) : null };
};
const labels = (c: Csp) => c.constraints.map((k) => k.label);
const check = (c: Csp, i: number, vals: (number | string | undefined)[]) =>
	c.constraints[i].check(vals);

describe('parseCspText', () => {
	it('reads variables, domains and constraints', () => {
		const c = csp(
			[
				'# Scheduling',
				'A, B, C in {1, 2, 3, 4}',
				'D E in 1..4   # a range',
				'B != 3',
				'A != B',
				'C < D',
				'A = D'
			].join('\n')
		);
		expect(c.variables.map((v) => v.name)).toEqual(['A', 'B', 'C', 'D', 'E']);
		expect(c.variables[3].domain).toEqual([1, 2, 3, 4]);
		expect(labels(c)).toEqual(['B ≠ 3', 'A ≠ B', 'C < D', 'A = D']);
		expect(c.constraints.map((k) => k.scope)).toEqual([[1], [0, 1], [2, 3], [0, 3]]);
		expect(check(c, 0, [3])).toBe(false);
		expect(check(c, 0, [2])).toBe(true);
		expect(check(c, 2, [1, 2])).toBe(true);
		expect(check(c, 2, [2, 2])).toBe(false);
		expect(check(c, 1, [1, undefined])).toBeUndefined();
	});

	it('reads the slide 3 conjunction with ∧ and parentheses', () => {
		const c = csp(
			'A, B, C, D, E in {1,2,3,4}\n(B ≠ 3) ∧ (C ≠ 2) ∧ (A ≠ B) ∧ (C < D) & (E <= A); E >= 1'
		);
		expect(labels(c)).toEqual(['B ≠ 3', 'C ≠ 2', 'A ≠ B', 'C < D', 'E ≤ A', 'E ≥ 1']);
	});

	it('reads relations in every spelling', () => {
		const c = csp('X, Y in 1..3\nX <> Y\nX == Y\nX =< Y\nX => Y\nX > Y');
		expect(labels(c)).toEqual(['X ≠ Y', 'X = Y', 'X ≤ Y', 'X ≥ Y', 'X > Y']);
	});

	it('reads words and word values in constraints', () => {
		const c = csp('WA, NT in {red, green, blue}\nWA != NT\nWA != red');
		expect(c.variables[0].domain).toEqual(['red', 'green', 'blue']);
		expect(labels(c)).toEqual(['WA ≠ NT', 'WA ≠ red']);
		expect(c.constraints[1].scope).toEqual([0]);
		expect(check(c, 1, ['red'])).toBe(false);
	});

	it('reads arithmetic (slide 9 column constraints)', () => {
		const c = csp('O, R, X1 in 0..9\nO + O = R + 10 * X1');
		expect(labels(c)).toEqual(['O + O = R + 10 * X1']);
		expect(c.constraints[0].scope).toEqual([0, 1, 2]);
		expect(check(c, 0, [4, 8, 0])).toBe(true);
		expect(check(c, 0, [6, 2, 1])).toBe(true);
		expect(check(c, 0, [6, 2, 0])).toBe(false);
		expect(check(c, 0, [6, undefined, 0])).toBeUndefined();
	});

	it('reads negation, subtraction, absolute values and precedence', () => {
		const c = csp('A, B in 1..4\n|A - B| != 1\n-A + 5 > B\n2 * (A - B) = 0\nA - (B - 1) = 1');
		expect(labels(c)).toEqual(['|A − B| ≠ 1', '−A + 5 > B', '2 * (A − B) = 0', 'A − (B − 1) = 1']);
		expect(check(c, 0, [1, 2])).toBe(false);
		expect(check(c, 0, [1, 3])).toBe(true);
		expect(check(c, 1, [1, 3])).toBe(true);
		expect(check(c, 2, [2, 2])).toBe(true);
		expect(check(c, 3, [2, 2])).toBe(true);
	});

	it('reads Alldiff and checks it on partial assignments', () => {
		const c = csp('A, B, C in 1..3\nAlldiff(A, B, C)');
		expect(labels(c)).toEqual(['Alldiff(A, B, C)']);
		expect(c.constraints[0].kind).toBe('alldiff');
		expect(check(c, 0, [1, 1, undefined])).toBe(false);
		expect(check(c, 0, [1, 2, undefined])).toBeUndefined();
		expect(check(c, 0, [1, 2, 3])).toBe(true);
		expect(alldiffCheck([])).toBe(true);
	});

	it('expands queens(…) into non-threatening pairs (slide 8)', () => {
		const c = csp('Q1, Q2, Q3, Q4 in 1..4\nqueens(Q1, Q2, Q3, Q4)');
		expect(labels(c)).toEqual([
			'non-threatening(Q1, Q2)',
			'non-threatening(Q1, Q3)',
			'non-threatening(Q1, Q4)',
			'non-threatening(Q2, Q3)',
			'non-threatening(Q2, Q4)',
			'non-threatening(Q3, Q4)'
		]);
		// Q1 = 2, Q3 = 4: two rows apart, two columns apart → same diagonal.
		expect(check(c, 1, [2, 4])).toBe(false);
		expect(check(c, 1, [2, 1])).toBe(true);
		expect(check(c, 0, [2, 2])).toBe(false);
	});

	it('reads table constraints (slide 4)', () => {
		const c = csp(
			'WA, NT in {red, green, blue}\n(WA, NT) in {(red, green), (red, blue), (green, red), (green, blue), (blue, red), (blue, green)}'
		);
		expect(c.constraints[0].kind).toBe('table');
		expect(c.constraints[0].label).toBe(
			'(WA, NT) ∈ {(red, green), (red, blue), (green, red), (green, blue), (blue, red), (blue, green)}'
		);
		expect(check(c, 0, ['red', 'green'])).toBe(true);
		expect(check(c, 0, ['red', 'red'])).toBe(false);
		expect(check(c, 0, ['red', undefined])).toBeUndefined();
	});

	it('reads letters and lengths of word values (crossword)', () => {
		const c = csp('1A in {bus, has}\n2D in {search, syntax}\n1A[3] = 2D[1]\nlen(1A) = 3');
		expect(labels(c)).toEqual(['1A[3] = 2D[1]', 'len(1A) = 3']);
		expect(check(c, 0, ['bus', 'search'])).toBe(true);
		expect(check(c, 0, ['bus', 'xyz'])).toBe(false);
		expect(check(c, 1, ['bus'])).toBe(true);
		expect(check(c, 0, ['ab', 'search'])).toBe(false);
	});

	it('accepts ∈, negative numbers, and empty domains (with a warning)', () => {
		const c = csp('X ∈ {-1, 0, 1}\nY in -2..1\nZ in {}');
		expect(c.variables.map((v) => v.domain)).toEqual([[-1, 0, 1], [-2, -1, 0, 1], []]);
		expect(only('X in {}', 'warning').message).toBe(
			'X has an empty domain: the CSP has no solution.'
		);
	});

	it('warns about repeated declarations and values', () => {
		expect(only('A in {1, 2}\nA in {3}', 'warning')).toEqual({
			message: 'A is declared again; its domain is now {3}.',
			at: 'A'
		});
		expect(csp('A in {1, 2}\nA in {3}').variables).toEqual([{ name: 'A', domain: [3] }]);
		expect(only('A in {1, 1, 2}', 'warning')).toEqual({
			message: '"1" is already in this domain; ignored.',
			at: '1'
		});
	});

	it('reports problems with spans', () => {
		expect(only('A in {1, 2}\nA != B')).toEqual({
			message:
				'B is not a declared variable (declare it with "B in {…}") or a value of any domain.',
			at: 'B'
		});
		expect(only('A in {1, 2}\nA ! 2')).toEqual({ message: 'Unexpected character "!".', at: '!' });
		expect(only('A in {red}\nA < 2')).toEqual({
			message: 'Arithmetic and < need numbers: A has values that are not numbers.',
			at: 'A'
		});
		expect(only('A in {1}\nA != 1 != 2').message).toBe(
			'One relation per constraint; join constraints with ∧.'
		);
		expect(only('A in {1}\n3 < 4').message).toBe('This constraint names no variable.');
		expect(only('A in {1}\nA').message).toMatch(/^Expected a constraint/);
		expect(only('A in 4..1').message).toBe('The range ends before it starts.');
		expect(only(`A in 1..${MAX_DOMAIN_SIZE + 1}`).message).toBe(
			`A domain has at most ${MAX_DOMAIN_SIZE} values.`
		);
		expect(only('A in {1, 2').message).toBe('Expected "}" at the end of the domain.');
		expect(only('A, B in {1}\nalldiff(A, A)').message).toBe('A variable appears twice in Alldiff.');
		expect(only('A in {a}\nqueens(A, A)').message).toBe('A variable appears twice in queens(…).');
		expect(only('A, B in {a}\nqueens(A, B)').message).toBe(
			'queens(…) needs column numbers: A has values that are not numbers.'
		);
		expect(only('A, B in {1}\n(A, B) in {(1)}').message).toBe(
			'This tuple has 1 values; the scope has 2 variables.'
		);
		expect(only('A in {1}\nA[1] = 1').message).toBe('A[1] needs word values: A has numbers.');
		expect(only('A in {1}\n1 = A2').message).toMatch(/A2 is not a declared variable/);
		expect(only('').message).toBe(
			'No variables: declare some with a line such as "A, B, C in {1, 2, 3}".'
		);
		expect(only('A in {1, 2}\nB in {red}\n2 != A + red').message).toMatch(
			/need numbers, not "red"/
		);
	});

	it('enforces the limits', () => {
		const many = Array.from({ length: MAX_VARIABLES + 1 }, (_, i) => `V${i}`).join(', ');
		expect(only(`${many} in {1}`).message).toBe(`Too many variables (at most ${MAX_VARIABLES}).`);
		const lines = ['A, B in 1..3', ...Array.from({ length: MAX_CONSTRAINTS + 1 }, () => 'A != B')];
		expect(only(lines.join('\n')).message).toBe(
			`Too many constraints (at most ${MAX_CONSTRAINTS}).`
		);
		expect(only('#'.repeat(MAX_TEXT_LENGTH + 1)).message).toMatch(/too long/);
	});

	it('formats values and domains', () => {
		expect(formatValue(3)).toBe('3');
		expect(formatValue('red')).toBe('red');
		expect(formatDomain([1, 2, 3])).toBe('{1, 2, 3}');
		expect(formatDomain([])).toBe('{}');
	});
});

describe('highlightCspText', () => {
	it('colors keywords, variables, values, numbers, operators and comments', () => {
		const text = 'A, B in {red, 2} # c\nalldiff(A, B) ∧ A != red';
		const by = (cls: string) =>
			highlightCspText(text)
				.filter((t) => t.className === cls)
				.map((t) => text.slice(t.from, t.to));
		expect(by('hl-keyword')).toEqual(['in', 'alldiff']);
		expect(by('hl-name')).toEqual(['A', 'B', 'A', 'B', 'A']);
		expect(by('hl-literal')).toEqual(['red', 'red']);
		expect(by('hl-number')).toEqual(['2']);
		expect(by('hl-comment')).toEqual(['# c']);
		expect(by('hl-operator')).toEqual(['∧', '!=']);
	});

	it('still colors text with errors', () => {
		const tokens = highlightCspText('A in {1}\nA ! B');
		expect(tokens.length).toBeGreaterThan(0);
		expect(highlightCspText('#'.repeat(MAX_TEXT_LENGTH + 1))).toEqual([]);
	});
});
