/**
 * The CSPs of the two lecture decks, as CSP text (text.ts):
 * Constraint Satisfaction Problems (map coloring, n-queens, cryptarithmetic,
 * Sudoku, the arc-consistent K₄ of slide 42, the tree of slides 43–46) and
 * CSPs and Arc Consistency (scheduling, crossword).
 */
import type { Diagnostic } from '../diagnostics';

/** Map coloring, slide 4: variables in the slide's order, edges as on the slide 48 graph. */
export const AUSTRALIA_VARIABLES = ['WA', 'NT', 'Q', 'NSW', 'V', 'SA', 'T'] as const;
export const AUSTRALIA_COLORS = ['red', 'green', 'blue'] as const;
/** Adjacent regions (slide 48), in the order the text lists them. */
export const AUSTRALIA_EDGES: readonly (readonly [string, string])[] = [
	['WA', 'NT'],
	['WA', 'SA'],
	['NT', 'SA'],
	['NT', 'Q'],
	['SA', 'Q'],
	['SA', 'NSW'],
	['SA', 'V'],
	['Q', 'NSW'],
	['NSW', 'V']
];

/**
 * The map-coloring CSP. `colors` changes the domain (and so the static value
 * order); `domains` gives some variables their own domain (a state partway
 * through a search, e.g. after forward checking).
 */
export function australiaText(
	options: {
		colors?: readonly string[];
		domains?: Readonly<Record<string, readonly string[]>>;
		title?: string;
	} = {}
): string {
	const colors = options.colors ?? AUSTRALIA_COLORS;
	const lines = [
		`# ${options.title ?? 'Map coloring (Constraint Satisfaction Problems, slide 4)'}`
	];
	const own = options.domains ?? {};
	if (!Object.keys(own).length)
		lines.push(`${AUSTRALIA_VARIABLES.join(', ')} in {${colors.join(', ')}}`);
	else
		for (const v of AUSTRALIA_VARIABLES) lines.push(`${v} in {${(own[v] ?? colors).join(', ')}}`);
	lines.push('# Adjacent regions must have different colors');
	for (const [a, b] of AUSTRALIA_EDGES) lines.push(`${a} != ${b}`);
	return lines.join('\n');
}

export const AUSTRALIA_TEXT = australiaText();

/** Slide 5: a complete and consistent assignment. */
export const AUSTRALIA_SOLUTION: Readonly<Record<string, string>> = {
	WA: 'red',
	NT: 'green',
	Q: 'red',
	NSW: 'green',
	V: 'red',
	SA: 'blue',
	T: 'green'
};

/**
 * Slides 32–34: the domains after WA = red and Q = green with forward
 * checking (the third row of the slide 32 table, the start of slides 34–40).
 */
export const AUSTRALIA_FC_DOMAINS: Readonly<Record<string, readonly string[]>> = {
	WA: ['red'],
	NT: ['blue'],
	Q: ['green'],
	NSW: ['red', 'blue'],
	V: ['red', 'green', 'blue'],
	SA: ['blue'],
	T: ['red', 'green', 'blue']
};

export const MIN_QUEENS = 4;
export const MAX_QUEENS = 8;

/** n-queens in the slide 8 formulation: Qi is the column of the queen in row i. */
export function queensText(n: number): string {
	const vars = Array.from({ length: n }, (_, i) => `Q${i + 1}`);
	return [
		`# ${n}-queens (Constraint Satisfaction Problems, slide 8): Qi is the column of the queen in row i`,
		`${vars.join(', ')} in 1..${n}`,
		'# Qi and Qj are non-threatening for every pair i < j',
		`queens(${vars.join(', ')})`
	].join('\n');
}

/** Slide 8: Q1 = 2, Q2 = 4, Q3 = 1, Q4 = 3. */
export const QUEENS_SOLUTION: Readonly<Record<string, number>> = { Q1: 2, Q2: 4, Q3: 1, Q4: 3 };
/** Slide 6, left board: queens at (1,2), (2,2), (3,1), (4,3): Q1 and Q2 share a column, Q2 and Q3 a diagonal. */
export const QUEENS_INVALID: Readonly<Record<string, number>> = { Q1: 2, Q2: 2, Q3: 1, Q4: 3 };

export interface Cryptarithm {
	/** The two addends and the sum, upper case. */
	words: [string, string, string];
	/** Letters in order of first appearance (the variables). */
	letters: string[];
	/** Carry variables X1, X2, … from the ones column leftwards. */
	carries: string[];
	/**
	 * Columns from the right: the letters added, the carry in and out, and
	 * the letter of the sum. The carry out of the last column is the sum's
	 * first letter when the sum is one letter longer (F in FOUR).
	 */
	columns: {
		top: string | null;
		bottom: string | null;
		carryIn: string | null;
		sum: string;
		carryOut: string | null;
	}[];
	text: string;
}

export const MAX_WORD_LENGTH = 8;

/**
 * The column-by-column formulation of slide 9 for `a + b = sum`: letters and
 * carries with domain {0, …, 9}, one constraint per column, Alldiff of the
 * letters, and no leading zeros.
 */
export function cryptarithm(
	a: string,
	b: string,
	sum: string
): { puzzle: Cryptarithm | null; diagnostics: Diagnostic[] } {
	const diagnostics: Diagnostic[] = [];
	const words = [a, b, sum].map((w) => w.trim().toUpperCase()) as [string, string, string];
	const labels = ['first word', 'second word', 'sum'];
	words.forEach((w, i) => {
		if (!w) diagnostics.push({ severity: 'error', message: `The ${labels[i]} is empty.` });
		else if (!/^[A-Z]+$/.test(w))
			diagnostics.push({
				severity: 'error',
				message: `The ${labels[i]} must be letters A–Z only.`
			});
		else if (w.length > MAX_WORD_LENGTH)
			diagnostics.push({
				severity: 'error',
				message: `The ${labels[i]} is too long (at most ${MAX_WORD_LENGTH} letters).`
			});
	});
	if (diagnostics.length) return { puzzle: null, diagnostics };
	const [x, y, s] = words;
	const width = Math.max(x.length, y.length);
	if (s.length < width || s.length > width + 1) {
		diagnostics.push({
			severity: 'error',
			message: `The sum must have ${width} or ${width + 1} letters.`
		});
		return { puzzle: null, diagnostics };
	}
	const letters: string[] = [];
	for (const ch of x + y + s) if (!letters.includes(ch)) letters.push(ch);
	if (letters.length > 10) {
		diagnostics.push({
			severity: 'error',
			message: `${letters.length} different letters: at most 10 can have different digits.`
		});
		return { puzzle: null, diagnostics };
	}
	const at = (w: string, i: number) => (i < w.length ? w[w.length - 1 - i] : null);
	const longer = s.length > width;
	const carries: string[] = [];
	for (let i = 1; i < width; i++) carries.push(`X${i}`);
	const columns: Cryptarithm['columns'] = [];
	for (let i = 0; i < width; i++) {
		const last = i === width - 1;
		columns.push({
			top: at(x, i),
			bottom: at(y, i),
			carryIn: i === 0 ? null : carries[i - 1],
			sum: at(s, i)!,
			carryOut: last ? (longer ? s[0] : null) : carries[i]
		});
	}
	const lines = [
		`# ${x} + ${y} = ${s} (Constraint Satisfaction Problems, slide 9)`,
		`${letters.join(', ')} in 0..9`
	];
	if (carries.length) lines.push(`${carries.join(', ')} in 0..9`);
	lines.push('# One constraint per column, from the right; X1, X2, … are the carries');
	for (const c of columns) {
		const left = [c.top, c.bottom, c.carryIn].filter((t): t is string => t !== null).join(' + ');
		const right = c.carryOut ? `${c.sum} + 10 * ${c.carryOut}` : c.sum;
		lines.push(`${left || '0'} = ${right}`);
	}
	if (letters.length > 1) lines.push(`alldiff(${letters.join(', ')})`);
	const leading = [...new Set([x[0], y[0], s[0]])];
	for (const l of leading) lines.push(`${l} != 0`);
	return { puzzle: { words, letters, carries, columns, text: lines.join('\n') }, diagnostics };
}

/** Slide 9: TWO + TWO = FOUR. */
export const TWO_TWO_FOUR = cryptarithm('TWO', 'TWO', 'FOUR').puzzle!;

/** 734 + 734 = 1468, one of the seven solutions (computed). */
export const TWO_TWO_FOUR_SOLUTION: Readonly<Record<string, number>> = {
	T: 7,
	W: 3,
	O: 4,
	F: 1,
	U: 6,
	R: 8,
	X1: 0,
	X2: 0
};

/** Sudoku grids as 81 characters, row by row, '.' for a blank. */
export const SUDOKU_SLIDE_1 =
	'8..4.6..7' +
	'......4..' +
	'.1....65.' +
	'5.9.3.78.' +
	'....7....' +
	'.48.2.1.3' +
	'.52....9.' +
	'..1......' +
	'3..9.2..5';

export const SUDOKU_SLIDE_10 =
	'.....8..4' +
	'.84.16...' +
	'...5..1..' +
	'1.38..9..' +
	'6.8...4.3' +
	'..2..95.1' +
	'..7..2...' +
	'...78.26.' +
	'2..3.....';

/** The variable of row r, column c (1-based): X11 … X99. */
export const sudokuVar = (r: number, c: number): string => `X${r}${c}`;

/** The 27 units (rows, columns, boxes) as lists of [row, column], 1-based. */
export function sudokuUnits(): {
	kind: 'row' | 'column' | 'box';
	index: number;
	cells: [number, number][];
}[] {
	const units: { kind: 'row' | 'column' | 'box'; index: number; cells: [number, number][] }[] = [];
	for (let r = 1; r <= 9; r++)
		units.push({ kind: 'row', index: r, cells: Array.from({ length: 9 }, (_, c) => [r, c + 1]) });
	for (let c = 1; c <= 9; c++)
		units.push({
			kind: 'column',
			index: c,
			cells: Array.from({ length: 9 }, (_, r) => [r + 1, c])
		});
	for (let b = 0; b < 9; b++) {
		const r0 = Math.floor(b / 3) * 3;
		const c0 = (b % 3) * 3;
		const cells: [number, number][] = [];
		for (let r = 1; r <= 3; r++) for (let c = 1; c <= 3; c++) cells.push([r0 + r, c0 + c]);
		units.push({ kind: 'box', index: b + 1, cells });
	}
	return units;
}

/** Whether `grid` is 81 characters of digits 1–9 and '.'. */
export const isSudokuGrid = (grid: string): boolean => /^[1-9.]{81}$/.test(grid);

/**
 * Sudoku as on slide 10: variables Xij with domain {1, …, 9}, the givens as
 * unary constraints, and Alldiff over every unit.
 */
export function sudokuText(
	grid: string,
	title = 'Sudoku (Constraint Satisfaction Problems, slide 10)'
): string {
	const lines = [`# ${title}`];
	for (let r = 1; r <= 9; r++)
		lines.push(`${Array.from({ length: 9 }, (_, c) => sudokuVar(r, c + 1)).join(', ')} in 1..9`);
	lines.push('# The givens');
	for (let r = 1; r <= 9; r++) {
		const given: string[] = [];
		for (let c = 1; c <= 9; c++) {
			const ch = grid[(r - 1) * 9 + c - 1];
			if (ch && ch !== '.') given.push(`${sudokuVar(r, c)} = ${ch}`);
		}
		if (given.length) lines.push(given.join(' ∧ '));
	}
	lines.push('# Alldiff(Xij in the same unit): rows, columns, boxes');
	for (const u of sudokuUnits())
		lines.push(`alldiff(${u.cells.map(([r, c]) => sudokuVar(r, c)).join(', ')})`);
	return lines.join('\n');
}

/** Scheduling activities, CSPs and Arc Consistency slide 3 (constraints in the slide's order). */
export const SCHEDULING_TEXT = [
	'# Scheduling activities (CSPs and Arc Consistency, slide 3)',
	'# A, B, C, D, E are the starting times of various activities',
	'A, B, C, D, E in {1, 2, 3, 4}',
	'B != 3',
	'C != 2',
	'A != B',
	'B != C',
	'C < D',
	'A = D',
	'E < A',
	'E < B',
	'E < C',
	'E < D',
	'B != D'
].join('\n');

/** The one solution (computed by generate-and-test over all 4⁵ = 1,024 assignments). */
export const SCHEDULING_SOLUTION: Readonly<Record<string, number>> = {
	A: 4,
	B: 2,
	C: 3,
	D: 4,
	E: 1
};

/** The crossword of CSPs and Arc Consistency slide 17: the word list, verbatim. */
export const CROSSWORD_WORDS = [
	'ant',
	'big',
	'bus',
	'car',
	'has',
	'book',
	'buys',
	'hold',
	'lane',
	'year',
	'beast',
	'ginger',
	'search',
	'symbol',
	'syntax'
] as const;

export interface CrosswordSlot {
	/** Variable name: clue number and direction, e.g. "1A" (1 across), "2D" (2 down). */
	name: string;
	clue: number;
	direction: 'across' | 'down';
	/** Cells [row, column], 0-based, row 0 at the top. */
	cells: [number, number][];
}

/** The slide 17 grid: 6 rows × 5 columns, one black square at (1, 1). */
export const CROSSWORD_ROWS = 6;
export const CROSSWORD_COLUMNS = 5;
export const CROSSWORD_BLACK: readonly [number, number][] = [[1, 1]];
export const CROSSWORD_SLOTS: readonly CrosswordSlot[] = [
	{
		name: '1A',
		clue: 1,
		direction: 'across',
		cells: [
			[0, 0],
			[0, 1],
			[0, 2]
		]
	},
	{
		name: '1D',
		clue: 1,
		direction: 'down',
		cells: [
			[0, 0],
			[1, 0],
			[2, 0],
			[3, 0]
		]
	},
	{
		name: '2D',
		clue: 2,
		direction: 'down',
		cells: [
			[0, 2],
			[1, 2],
			[2, 2],
			[3, 2],
			[4, 2],
			[5, 2]
		]
	},
	{
		name: '3A',
		clue: 3,
		direction: 'across',
		cells: [
			[2, 0],
			[2, 1],
			[2, 2],
			[2, 3]
		]
	},
	{
		name: '4A',
		clue: 4,
		direction: 'across',
		cells: [
			[4, 2],
			[4, 3],
			[4, 4]
		]
	}
];

/** Every white cell of the grid, row by row. */
export function crosswordCells(): [number, number][] {
	const seen = new Set<string>();
	const out: [number, number][] = [];
	for (const s of CROSSWORD_SLOTS)
		for (const [r, c] of s.cells) {
			const k = `${r},${c}`;
			if (!seen.has(k)) {
				seen.add(k);
				out.push([r, c]);
			}
		}
	return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

/** Pairs of slots that share a cell, with the 1-based letter positions: 1A[3] = 2D[1]. */
export function crosswordCrossings(): { a: string; i: number; b: string; j: number }[] {
	const out: { a: string; i: number; b: string; j: number }[] = [];
	CROSSWORD_SLOTS.forEach((s, x) => {
		CROSSWORD_SLOTS.forEach((t, y) => {
			if (y <= x) return;
			s.cells.forEach(([r, c], i) => {
				const j = t.cells.findIndex(([r2, c2]) => r2 === r && c2 === c);
				if (j >= 0) out.push({ a: s.name, i: i + 1, b: t.name, j: j + 1 });
			});
		});
	});
	return out;
}

/**
 * The crossword with words as variables: each slot's domain is the word
 * list, a unary constraint gives its length, and crossing slots share a letter.
 */
export const CROSSWORD_TEXT = [
	'# Crossword puzzle (CSPs and Arc Consistency, slide 17)',
	'# One variable per word slot: 1A = 1 across, 1D = 1 down, …',
	`${CROSSWORD_SLOTS.map((s) => s.name).join(', ')} in {${CROSSWORD_WORDS.join(', ')}}`,
	'# Each word fits its slot',
	...CROSSWORD_SLOTS.map((s) => `len(${s.name}) = ${s.cells.length}`),
	'# Crossing words share a letter',
	...crosswordCrossings().map((x) => `${x.a}[${x.i}] = ${x.b}[${x.j}]`)
].join('\n');

/**
 * Slide 42: A {green}, B, C, D {blue, red}, every pair adjacent. Every arc is
 * consistent, yet there is no solution.
 */
export const K4_TEXT = [
	'# Arc consistent, no solution (Constraint Satisfaction Problems, slide 42)',
	'A in {green}',
	'B, C, D in {blue, red}',
	'A != B',
	'A != C',
	'A != D',
	'B != C',
	'B != D',
	'C != D'
].join('\n');

/** The tree-structured CSP of slides 43–46 with the slide 45 domains. */
export const TREE_TEXT = [
	'# Tree-structured CSP (Constraint Satisfaction Problems, slides 43–46)',
	'A in {red, blue}',
	'B in {green, blue}',
	'C in {green}',
	'D in {red, green, blue}',
	'E in {blue, green}',
	'F in {blue}',
	'A != B',
	'B != C',
	'B != D',
	'D != E',
	'D != F'
].join('\n');
