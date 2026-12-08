import { describe, expect, it } from 'vitest';
import {
	AUSTRALIA_TEXT,
	CROSSWORD_TEXT,
	SUDOKU_SLIDE_10,
	TWO_TWO_FOUR,
	parseCspText,
	solveAll
} from '$lib/theory/csp';
import { decode, encode } from '$lib/url-state';
import {
	analyze,
	cleanRecord,
	constraintsOnVariable,
	nextValue,
	solutionsText,
	spaceText,
	statusSentence,
	withValue
} from './explore';
import {
	crosswordGrid,
	crosswordMisfits,
	cryptColumns,
	sudokuCandidates,
	sudokuCells,
	sudokuConflicts
} from './grids';
import { CSP_PRESETS, matchPreset, presetById } from './presets';
import {
	completeCspState,
	defaultCspState,
	isAssignmentRecord,
	isSavedCspState,
	problemText
} from './state';
import {
	allColors,
	assignText,
	displayName,
	groupDomains,
	listText,
	plural,
	superscript,
	textWidth,
	valueTone,
	valuesText
} from './view';

const aus = parseCspText(AUSTRALIA_TEXT).csp!;

describe('csp tool state', () => {
	it('opens on map coloring and round-trips through the hash', () => {
		const d = defaultCspState();
		expect(d.problem).toBe('australia');
		expect(isSavedCspState(d)).toBe(true);
		const s = { ...d, assignment: { WA: 'red' }, consistent: true };
		expect(decode(encode(s), isSavedCspState)).toEqual(s);
	});

	it('accepts the LinkStates shapes', () => {
		expect(isSavedCspState({ preset: 'queens' })).toBe(true);
		expect(completeCspState({ preset: 'queens' }, presetById)).toMatchObject({
			problem: 'queens',
			assignment: { Q1: 2, Q2: 4, Q3: 1, Q4: 3 }
		});
		expect(completeCspState({ text: 'A in {1}' })).toMatchObject({
			problem: 'custom',
			text: 'A in {1}'
		});
		expect(completeCspState({ preset: 'nope' }, presetById).problem).toBe('australia');
		expect(completeCspState({ preset: 'queens', assignment: {} }, presetById).assignment).toEqual(
			{}
		);
	});

	it('rejects bad shapes and values', () => {
		for (const bad of [
			null,
			[],
			'x',
			{ problem: 'chess' },
			{ n: 3 },
			{ n: 9 },
			{ words: ['A', 'B'] },
			{ sudoku: 'slide-2' },
			{ text: 5 },
			{ assignment: { WA: true } },
			{ assignment: [] },
			{ candidates: 'yes' },
			{ drawing: 'map' },
			{ preset: 7 }
		])
			expect(isSavedCspState(bad)).toBe(false);
		expect(isAssignmentRecord({ A: 1, B: 'red' })).toBe(true);
		expect(isAssignmentRecord({ '': 1 })).toBe(false);
		expect(isAssignmentRecord({ A: 1.5 })).toBe(false);
		expect(
			isAssignmentRecord(Object.fromEntries(Array.from({ length: 101 }, (_, i) => [`V${i}`, 1])))
		).toBe(false);
	});

	it('gives each problem its CSP text', () => {
		const d = defaultCspState();
		expect(problemText(d).text).toBe(AUSTRALIA_TEXT);
		expect(problemText({ ...d, problem: 'crypt' }).text).toBe(TWO_TWO_FOUR.text);
		const bad = problemText({ ...d, problem: 'crypt', words: ['A1', 'B', 'C'] });
		expect(bad.text).toBe(TWO_TWO_FOUR.text);
		expect(bad.diagnostics).toHaveLength(1);
		expect(problemText({ ...d, problem: 'queens', n: 5 }).text).toMatch(/Q5 in 1\.\.5/);
		expect(problemText({ ...d, problem: 'crossword' }).text).toBe(CROSSWORD_TEXT);
		expect(problemText({ ...d, problem: 'sudoku' }).text).toMatch(/X16 = 8/);
		expect(problemText({ ...d, problem: 'scheduling' }).text).toMatch(/B != 3/);
		expect(problemText({ ...d, problem: 'custom', text: 'X in {1}' }).text).toBe('X in {1}');
	});
});

describe('csp presets', () => {
	it('cite the slides and parse', () => {
		for (const p of CSP_PRESETS) {
			expect(p.cite).toBeDefined();
			const r = parseCspText(problemText(p.value).text);
			expect(r.csp, p.id).not.toBeNull();
			expect(matchPreset(p.value)?.id).toBe(p.id);
		}
		expect(presetById('missing')).toBeNull();
	});

	it('hold the slide assignments', () => {
		const sol = presetById('australia-solution')!;
		expect(analyze(aus, sol.assignment).report.solution).toBe(true);
		const q = presetById('queens-attack')!;
		const qc = parseCspText(problemText(q).text).csp!;
		expect(analyze(qc, q.assignment).violatedPairs).toEqual([
			[0, 1],
			[1, 2]
		]);
		const sched = presetById('scheduling-solution')!;
		const sc = parseCspText(problemText(sched).text).csp!;
		expect(analyze(sc, sched.assignment).report.solution).toBe(true);
		expect(matchPreset({ ...sched, assignment: {} })?.id).toBe('scheduling');
		expect(matchPreset({ ...sched, problem: 'custom', text: 'A in {1}' })).toBeUndefined();
	});
});

describe('explore', () => {
	it('cycles values and edits records', () => {
		expect(nextValue(['r', 'g'], undefined)).toBe('r');
		expect(nextValue(['r', 'g'], 'r')).toBe('g');
		expect(nextValue(['r', 'g'], 'g')).toBeUndefined();
		expect(nextValue(['r', 'g'], 'x')).toBeUndefined();
		expect(nextValue([], undefined)).toBeUndefined();
		expect(withValue({ A: 1 }, 'B', 2)).toEqual({ A: 1, B: 2 });
		expect(withValue({ A: 1 }, 'A', undefined)).toEqual({});
		expect(cleanRecord(aus, { WA: 'red', NT: 'pink', X: 'red' })).toEqual({ WA: 'red' });
	});

	it('describes assignments', () => {
		expect(statusSentence(aus, analyze(aus, {}))).toBe(
			'Empty assignment: none of the 7 variables has a value.'
		);
		expect(statusSentence(aus, analyze(aus, { WA: 'red' }))).toBe(
			'1 of 7 variables assigned; consistent so far.'
		);
		expect(statusSentence(aus, analyze(aus, { WA: 'red', NT: 'red' }))).toBe(
			'2 of 7 variables assigned; 1 constraint violated: WA ≠ NT.'
		);
		const full = presetById('australia-solution')!.assignment;
		expect(statusSentence(aus, analyze(aus, full))).toBe('Complete and consistent: a solution.');
		expect(statusSentence(aus, analyze(aus, { ...full, T: 'pink' }))).toBe(
			'Complete; T = pink not in the domain.'
		);
		expect(analyze(aus, { WA: 'red', NT: 'red', SA: 'red' }).violatedPairs).toEqual([
			[0, 1],
			[0, 5],
			[1, 5]
		]);
		expect(constraintsOnVariable(aus, 6)).toEqual([]);
	});

	it('writes the assignment space and solution counts', () => {
		expect(
			spaceText([
				[1, 2, 3],
				[1, 2, 3]
			])
		).toBe('3² = 9');
		expect(spaceText([[1, 2], [1, 2, 3], [1]])).toBe('2 × 3 × 1 = 6');
		expect(spaceText(Array.from({ length: 10 }, (_, i) => (i ? [1, 2] : [1])))).toBe(
			'1 × 2 × 2 × … × 2 = 512'
		);
		expect(solutionsText(solveAll(aus))).toBe('18 solutions');
		expect(solutionsText({ solutions: [], count: 0, complete: true, nodes: 1 })).toBe(
			'No solution'
		);
		expect(solutionsText({ solutions: [], count: 0, complete: false, nodes: 1 })).toMatch(
			/stopped/
		);
		expect(solutionsText({ solutions: [], count: 1000, complete: false, nodes: 1 })).toBe(
			'At least 1,000 solutions'
		);
	});
});

describe('grids', () => {
	it('lists Sudoku squares, conflicts and candidates (slide 10: X₅₅ ∈ {2, 5, 7})', () => {
		const cells = sudokuCells(SUDOKU_SLIDE_10, { X11: 9, X55: 3, X12: 'x' });
		expect(cells.filter((c) => c.given !== null)).toHaveLength(28);
		expect(cells[0]).toEqual({ row: 1, col: 1, name: 'X11', given: null, value: 9 });
		expect(cells[1].value).toBeNull();
		const plain = sudokuCells(SUDOKU_SLIDE_10, {});
		expect(sudokuCandidates(plain)[40]).toEqual([2, 5, 7]);
		expect(sudokuCandidates(plain)[5]).toEqual([]);
		expect(sudokuConflicts(plain).size).toBe(0);
		// 3 in row 5 is fine; 8 in square (1, 1) repeats the 8 of (1, 6).
		const bad = sudokuCells(SUDOKU_SLIDE_10, { X11: 8 });
		expect([...sudokuConflicts(bad)].sort((a, b) => a - b)).toEqual([0, 5, 10]);
	});

	it('fills the crossword and finds clashes and misfits', () => {
		const g = crosswordGrid({ '1A': 'bus', '1D': 'hold' });
		expect(g.find((c) => c.row === 0 && c.col === 0)).toMatchObject({
			clue: 1,
			letter: null,
			clash: ['b', 'h']
		});
		expect(g.find((c) => c.row === 0 && c.col === 2)).toMatchObject({ clue: 2, letter: 's' });
		expect(g.find((c) => c.row === 3 && c.col === 0)?.letter).toBe('d');
		expect(crosswordMisfits({ '1A': 'book', '2D': 'search' })).toEqual(['1A']);
	});

	it('adds up cryptarithm columns', () => {
		const cols = cryptColumns(TWO_TWO_FOUR, { T: 7, W: 3, O: 4, F: 1, U: 6, R: 8, X1: 0, X2: 0 });
		expect(cols.map((c) => c.status)).toEqual(['satisfied', 'satisfied', 'satisfied']);
		const off = cryptColumns(TWO_TWO_FOUR, { O: 4, R: 9, X1: 0 });
		expect(off[0].status).toBe('violated');
		expect(off[1].status).toBe('unchecked');
		expect(off[2].carryOut).toEqual({ name: 'F', value: null });
	});
});

describe('view helpers', () => {
	it('colors map values and writes names and phrases', () => {
		expect(valueTone('red')).toBe(4);
		expect(valueTone('Blue')).toBe(0);
		expect(valueTone('ant')).toBeNull();
		expect(valueTone(3)).toBeNull();
		expect(allColors([['red', 'green'], ['blue']])).toBe(true);
		expect(allColors([['red', 1]])).toBe(false);
		expect(displayName('Q1')).toBe('Q₁');
		expect(displayName('X55')).toBe('X₅₅');
		expect(displayName('1A')).toBe('1A');
		expect(displayName('WA')).toBe('WA');
		expect(listText(['A'])).toBe('A');
		expect(listText(['A', 'B', 'C'])).toBe('A, B and C');
		expect(plural(1, 'value')).toBe('1 value');
		expect(plural(1200, 'value')).toBe('1,200 values');
		expect(valuesText([])).toBe('no values');
		expect(valuesText(['red', 'blue'])).toBe('red and blue');
		expect(assignText(aus, 0, 'red')).toBe('WA = red');
		expect(superscript(12)).toBe('¹²');
		expect(textWidth('abc', 10)).toBeCloseTo(17.4);
		expect(textWidth('abc', 10, true)).toBeCloseTo(18.6);
	});

	it('groups variables with equal domains', () => {
		const groups = groupDomains(aus, [['red'], ['red'], ['blue'], ['red'], [], [], []]);
		expect(groups.map((g) => g.names)).toEqual([['WA', 'NT', 'NSW'], ['Q'], ['V', 'SA', 'T']]);
	});
});
