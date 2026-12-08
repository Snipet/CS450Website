import { describe, expect, it } from 'vitest';
import { assignmentFrom, checkAssignment, domainConsistency, solveAll } from './model';
import {
	AUSTRALIA_FC_DOMAINS,
	AUSTRALIA_SOLUTION,
	AUSTRALIA_TEXT,
	CROSSWORD_COLUMNS,
	CROSSWORD_ROWS,
	CROSSWORD_SLOTS,
	CROSSWORD_TEXT,
	K4_TEXT,
	QUEENS_SOLUTION,
	SCHEDULING_SOLUTION,
	SCHEDULING_TEXT,
	SUDOKU_SLIDE_1,
	SUDOKU_SLIDE_10,
	TREE_TEXT,
	TWO_TWO_FOUR,
	TWO_TWO_FOUR_SOLUTION,
	australiaText,
	crosswordCells,
	crosswordCrossings,
	cryptarithm,
	isSudokuGrid,
	queensText,
	sudokuText,
	sudokuUnits,
	sudokuVar
} from './problems';
import { parseCspText } from './text';
import type { Csp } from './types';

const parse = (text: string): Csp => {
	const r = parseCspText(text);
	expect(r.diagnostics).toEqual([]);
	return r.csp!;
};
const rows = (s: readonly (string | number)[]) => s.join('').match(/.{9}/g)!.join(' / ');

describe('map coloring (slides 4–5)', () => {
	it('has the slide 4 variables, domain and 9 constraints', () => {
		const csp = parse(AUSTRALIA_TEXT);
		expect(csp.variables.map((v) => v.name)).toEqual(['WA', 'NT', 'Q', 'NSW', 'V', 'SA', 'T']);
		expect(csp.variables[0].domain).toEqual(['red', 'green', 'blue']);
		expect(csp.constraints.map((c) => c.label)).toEqual([
			'WA ≠ NT',
			'WA ≠ SA',
			'NT ≠ SA',
			'NT ≠ Q',
			'SA ≠ Q',
			'SA ≠ NSW',
			'SA ≠ V',
			'Q ≠ NSW',
			'NSW ≠ V'
		]);
		expect(checkAssignment(csp, assignmentFrom(csp, AUSTRALIA_SOLUTION)).solution).toBe(true);
		expect(solveAll(csp).count).toBe(18);
	});

	it('writes other value orders and partial domains', () => {
		const csp = parse(australiaText({ colors: ['blue', 'green', 'red'] }));
		expect(csp.variables[0].domain).toEqual(['blue', 'green', 'red']);
		const fc = parse(
			australiaText({ domains: AUSTRALIA_FC_DOMAINS, title: 'After WA = red, Q = green' })
		);
		expect(fc.variables.map((v) => v.domain.length)).toEqual([1, 1, 1, 2, 3, 1, 3]);
		expect(solveAll(fc).count).toBe(0);
	});
});

describe('n-queens (slides 6–8)', () => {
	it('has the slide 8 solution and the known solution counts', () => {
		const q4 = parse(queensText(4));
		expect(q4.variables.map((v) => v.name)).toEqual(['Q1', 'Q2', 'Q3', 'Q4']);
		expect(checkAssignment(q4, assignmentFrom(q4, QUEENS_SOLUTION)).solution).toBe(true);
		expect([4, 5, 6, 7, 8].map((n) => solveAll(parse(queensText(n))).count)).toEqual([
			2, 10, 4, 40, 92
		]);
	});
});

describe('cryptarithmetic (slide 9)', () => {
	it('writes the slide 9 column constraints for TWO + TWO = FOUR', () => {
		expect(TWO_TWO_FOUR.letters).toEqual(['T', 'W', 'O', 'F', 'U', 'R']);
		expect(TWO_TWO_FOUR.carries).toEqual(['X1', 'X2']);
		const csp = parse(TWO_TWO_FOUR.text);
		expect(csp.constraints.map((c) => c.label)).toEqual([
			'O + O = R + 10 * X1',
			'W + W + X1 = U + 10 * X2',
			'T + T + X2 = O + 10 * F',
			'Alldiff(T, W, O, F, U, R)',
			'T ≠ 0',
			'F ≠ 0'
		]);
		expect(
			TWO_TWO_FOUR.columns.map((c) => [c.top, c.bottom, c.carryIn, c.sum, c.carryOut])
		).toEqual([
			['O', 'O', null, 'R', 'X1'],
			['W', 'W', 'X1', 'U', 'X2'],
			['T', 'T', 'X2', 'O', 'F']
		]);
	});

	it('has 7 solutions (computed), among them 734 + 734 = 1468', () => {
		const csp = parse(TWO_TWO_FOUR.text);
		const r = solveAll(csp);
		const words = r.solutions.map((s) => {
			const d = Object.fromEntries(csp.variables.map((v, i) => [v.name, s[i]]));
			return `${d.T}${d.W}${d.O}+${d.T}${d.W}${d.O}=${d.F}${d.O}${d.U}${d.R}`;
		});
		expect(words.sort()).toEqual([
			'734+734=1468',
			'765+765=1530',
			'836+836=1672',
			'846+846=1692',
			'867+867=1734',
			'928+928=1856',
			'938+938=1876'
		]);
		expect(checkAssignment(csp, assignmentFrom(csp, TWO_TWO_FOUR_SOLUTION)).solution).toBe(true);
	});

	it('handles other words and reports bad ones', () => {
		const send = cryptarithm('send', 'more', 'money').puzzle!;
		expect(send.words).toEqual(['SEND', 'MORE', 'MONEY']);
		expect(send.carries).toEqual(['X1', 'X2', 'X3']);
		expect(solveAll(parse(send.text)).count).toBe(1);
		const same = cryptarithm('AB', 'AB', 'CD').puzzle!;
		expect(parse(same.text).constraints.at(-1)!.label).toBe('C ≠ 0');
		expect(same.columns.at(-1)!.carryOut).toBeNull();
		const msg = (a: string, b: string, c: string) => cryptarithm(a, b, c).diagnostics[0]?.message;
		expect(msg('', 'A', 'B')).toBe('The first word is empty.');
		expect(msg('A1', 'A', 'B')).toBe('The first word must be letters A–Z only.');
		expect(msg('ABCDEFGHI', 'A', 'B')).toMatch(/too long/);
		expect(msg('AB', 'AB', 'ABCD')).toBe('The sum must have 2 or 3 letters.');
		expect(msg('ABCDEF', 'GHIJK', 'LMNOPQ')).toMatch(/at most 10/);
	});
});

describe('Sudoku (slides 1, 10)', () => {
	it('has 27 units of 9 cells', () => {
		const units = sudokuUnits();
		expect(units).toHaveLength(27);
		expect(units.every((u) => u.cells.length === 9)).toBe(true);
		expect(units[18].cells.slice(0, 4)).toEqual([
			[1, 1],
			[1, 2],
			[1, 3],
			[2, 1]
		]);
		expect(sudokuVar(5, 5)).toBe('X55');
		expect(isSudokuGrid(SUDOKU_SLIDE_1)).toBe(true);
		expect(isSudokuGrid('12')).toBe(false);
	});

	it('solves both slide puzzles uniquely (computed)', () => {
		const one = solveAll(parse(sudokuText(SUDOKU_SLIDE_1)));
		expect(one.count).toBe(1);
		expect(rows(one.solutions[0])).toBe(
			'835416927 / 296857431 / 417293658 / 569134782 / 123678549 / 748529163 / 652781394 / 981345276 / 374962815'
		);
		const ten = solveAll(parse(sudokuText(SUDOKU_SLIDE_10)));
		expect(ten.count).toBe(1);
		expect(rows(ten.solutions[0])).toBe(
			'931278654 / 584916732 / 726543198 / 153824976 / 698157423 / 472639581 / 867492315 / 345781269 / 219365847'
		);
		expect(SUDOKU_SLIDE_1.replace(/\./g, '')).toHaveLength(27);
		expect(SUDOKU_SLIDE_10.replace(/\./g, '')).toHaveLength(28);
	});
});

describe('scheduling (CSPs and Arc Consistency, slide 3)', () => {
	it('has the slide 3 constraints and one solution', () => {
		const csp = parse(SCHEDULING_TEXT);
		expect(csp.constraints.map((c) => c.label)).toEqual([
			'B ≠ 3',
			'C ≠ 2',
			'A ≠ B',
			'B ≠ C',
			'C < D',
			'A = D',
			'E < A',
			'E < B',
			'E < C',
			'E < D',
			'B ≠ D'
		]);
		expect(solveAll(csp).count).toBe(1);
		expect(checkAssignment(csp, assignmentFrom(csp, SCHEDULING_SOLUTION)).solution).toBe(true);
	});
});

describe('crossword (CSPs and Arc Consistency, slide 17)', () => {
	it('has five slots, five crossings, and two solutions', () => {
		expect(CROSSWORD_SLOTS.map((s) => `${s.name}:${s.cells.length}`)).toEqual([
			'1A:3',
			'1D:4',
			'2D:6',
			'3A:4',
			'4A:3'
		]);
		expect(crosswordCells()).toHaveLength(15);
		expect(crosswordCells().every(([r, c]) => r < CROSSWORD_ROWS && c < CROSSWORD_COLUMNS)).toBe(
			true
		);
		expect(crosswordCrossings().map((x) => `${x.a}[${x.i}] = ${x.b}[${x.j}]`)).toEqual([
			'1A[1] = 1D[1]',
			'1A[3] = 2D[1]',
			'1D[3] = 3A[1]',
			'2D[3] = 3A[3]',
			'2D[5] = 4A[1]'
		]);
		const csp = parse(CROSSWORD_TEXT);
		expect(domainConsistency(csp).domains.map((d) => d.length)).toEqual([5, 5, 4, 5, 5]);
		expect(solveAll(csp).solutions).toEqual([
			['bus', 'buys', 'search', 'year', 'car'],
			['has', 'hold', 'syntax', 'lane', 'ant']
		]);
	});
});

describe('slides 42–46', () => {
	it('K4 has no solution; the tree CSP has three (computed)', () => {
		expect(solveAll(parse(K4_TEXT)).count).toBe(0);
		expect(solveAll(parse(TREE_TEXT)).count).toBe(3);
	});
});
