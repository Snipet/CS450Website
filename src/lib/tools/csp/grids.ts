/**
 * What the Sudoku, crossword and cryptarithmetic views of the CSP tool show:
 * cell values, conflicts, candidates, letters, and column sums.
 */
import {
	CROSSWORD_SLOTS,
	crosswordCells,
	sudokuUnits,
	sudokuVar,
	type Cryptarithm,
	type Value
} from '$lib/theory/csp';

export interface SudokuCell {
	row: number;
	col: number;
	name: string;
	given: number | null;
	value: number | null;
}

/** The 81 cells (row by row, 1-based rows and columns) with givens and entries. */
export function sudokuCells(grid: string, entries: Readonly<Record<string, Value>>): SudokuCell[] {
	const out: SudokuCell[] = [];
	for (let r = 1; r <= 9; r++)
		for (let c = 1; c <= 9; c++) {
			const ch = grid[(r - 1) * 9 + c - 1];
			const given = ch && ch !== '.' ? Number(ch) : null;
			const name = sudokuVar(r, c);
			const e = entries[name];
			const value = given ?? (typeof e === 'number' && e >= 1 && e <= 9 ? e : null);
			out.push({ row: r, col: c, name, given, value });
		}
	return out;
}

const index = (r: number, c: number) => (r - 1) * 9 + c - 1;

/** Cells whose value repeats in one of their units (row, column, box). */
export function sudokuConflicts(cells: readonly SudokuCell[]): Set<number> {
	const bad = new Set<number>();
	for (const u of sudokuUnits()) {
		const seen = new Map<number, number[]>();
		for (const [r, c] of u.cells) {
			const v = cells[index(r, c)].value;
			if (v === null) continue;
			seen.set(v, [...(seen.get(v) ?? []), index(r, c)]);
		}
		for (const list of seen.values()) if (list.length > 1) list.forEach((i) => bad.add(i));
	}
	return bad;
}

/**
 * Candidates of each empty cell: the values 1–9 not already in its row,
 * column or box (an empty list for filled cells). For the slide 10 puzzle the
 * square X₅₅ has {2, 5, 7}.
 */
export function sudokuCandidates(cells: readonly SudokuCell[]): number[][] {
	const units = sudokuUnits();
	const peers: Set<number>[] = cells.map(() => new Set());
	for (const u of units) {
		const ids = u.cells.map(([r, c]) => index(r, c));
		for (const a of ids) for (const b of ids) if (a !== b) peers[a].add(b);
	}
	return cells.map((cell, i) => {
		if (cell.value !== null) return [];
		const used = new Set([...peers[i]].map((p) => cells[p].value).filter((v) => v !== null));
		return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => !used.has(v));
	});
}

export interface CrosswordCell {
	row: number;
	col: number;
	/** Clue number printed in the corner, if a slot starts here. */
	clue: number | null;
	/** The letter the assigned words put here (null: none, or they disagree). */
	letter: string | null;
	/** Letters of the assigned words that cross here, when they differ. */
	clash: string[];
}

/** Letters of the assigned words in each white cell of the slide 17 grid. */
export function crosswordGrid(assignment: Readonly<Record<string, Value>>): CrosswordCell[] {
	const at = new Map<string, string[]>();
	for (const slot of CROSSWORD_SLOTS) {
		const word = assignment[slot.name];
		if (typeof word !== 'string') continue;
		slot.cells.forEach(([r, c], i) => {
			const k = `${r},${c}`;
			const ch = word[i];
			if (ch === undefined) return;
			at.set(k, [...(at.get(k) ?? []), ch]);
		});
	}
	return crosswordCells().map(([row, col]) => {
		const letters = [...new Set(at.get(`${row},${col}`) ?? [])];
		const start = CROSSWORD_SLOTS.find((s) => s.cells[0][0] === row && s.cells[0][1] === col);
		return {
			row,
			col,
			clue: start ? start.clue : null,
			letter: letters.length === 1 ? letters[0] : null,
			clash: letters.length > 1 ? letters : []
		};
	});
}

/** Slots whose assigned word has the wrong length. */
export function crosswordMisfits(assignment: Readonly<Record<string, Value>>): string[] {
	return CROSSWORD_SLOTS.filter((s) => {
		const w = assignment[s.name];
		return typeof w === 'string' && w.length !== s.cells.length;
	}).map((s) => s.name);
}

export interface CryptColumn {
	/** Letters in the column (top, bottom) and the carries, with their digits. */
	top: { name: string; value: number | null } | null;
	bottom: { name: string; value: number | null } | null;
	carryIn: { name: string; value: number | null } | null;
	sum: { name: string; value: number | null };
	carryOut: { name: string; value: number | null } | null;
	/** "O + O = R + 10 · X₁" holds, fails, or cannot be checked yet. */
	status: 'satisfied' | 'violated' | 'unchecked';
}

/** Each column of a cryptarithm (from the right) with the assigned digits and whether it adds up. */
export function cryptColumns(
	puzzle: Cryptarithm,
	assignment: Readonly<Record<string, Value>>
): CryptColumn[] {
	const digit = (name: string | null) => {
		if (name === null) return null;
		const v = assignment[name];
		return { name, value: typeof v === 'number' ? v : null };
	};
	return puzzle.columns.map((c) => {
		const top = digit(c.top);
		const bottom = digit(c.bottom);
		const carryIn = digit(c.carryIn);
		const sum = digit(c.sum)!;
		const carryOut = digit(c.carryOut);
		const parts = [top, bottom, carryIn, sum, carryOut].filter((p) => p !== null);
		let status: CryptColumn['status'] = 'unchecked';
		if (parts.every((p) => p!.value !== null)) {
			const left = (top?.value ?? 0) + (bottom?.value ?? 0) + (carryIn?.value ?? 0);
			const right = sum.value! + 10 * (carryOut?.value ?? 0);
			status = left === right ? 'satisfied' : 'violated';
		}
		return { top, bottom, carryIn, sum, carryOut, status };
	});
}
