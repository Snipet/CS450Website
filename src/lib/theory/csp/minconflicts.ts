/**
 * Local search for CSPs on n-queens (Constraint Satisfaction Problems,
 * slides 49–51): start with a complete assignment, then repeatedly pick a
 * conflicted variable and give it the value that violates the fewest
 * constraints (min-conflicts hill climbing). h = number of conflicts (pairs
 * of queens that attack each other).
 *
 * As on the slide 49 boards, each column holds one queen and the variables
 * are the columns: `rows[c]` is the row (1 = top) of the queen in column
 * c + 1. Defaults where the slides are silent: the conflicted variable is
 * chosen at random (seeded, mulberry32), and ties between equally good rows
 * are broken at random with the same generator; the current row counts as a
 * candidate, so a step may leave the board unchanged.
 */
import type { Diagnostic } from '../diagnostics';

export const MIN_BOARD = 4;
export const MAX_BOARD = 12;
export const MAX_LOCAL_STEPS = 1000;

/** A mulberry32 generator: numbers in [0, 1). */
export function seededRandom(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const attacks = (c1: number, r1: number, c2: number, r2: number) =>
	r1 === r2 || Math.abs(r1 - r2) === Math.abs(c1 - c2);

/** Queens in other columns that attack square (row, column c). */
export function conflictsAt(rows: readonly number[], c: number, row: number): number {
	let k = 0;
	rows.forEach((r, j) => {
		if (j !== c && attacks(c, row, j, r)) k++;
	});
	return k;
}

/** h: the number of pairs of queens that attack each other. */
export function conflictCount(rows: readonly number[]): number {
	let h = 0;
	for (let i = 0; i < rows.length; i++)
		for (let j = i + 1; j < rows.length; j++) if (attacks(i, rows[i], j, rows[j])) h++;
	return h;
}

/** The attacking pairs (columns i < j). */
export function attackingPairs(rows: readonly number[]): [number, number][] {
	const out: [number, number][] = [];
	for (let i = 0; i < rows.length; i++)
		for (let j = i + 1; j < rows.length; j++) if (attacks(i, rows[i], j, rows[j])) out.push([i, j]);
	return out;
}

/** For each column, the conflicts its queen would have in each row (rows 1 … n). */
export function conflictTable(rows: readonly number[]): number[][] {
	const n = rows.length;
	return rows.map((_, c) => Array.from({ length: n }, (_, r) => conflictsAt(rows, c, r + 1)));
}

/** Columns whose queen is attacked. */
export function conflictedColumns(rows: readonly number[]): number[] {
	return rows.flatMap((r, c) => (conflictsAt(rows, c, r) > 0 ? [c] : []));
}

/** The lowest h reachable by moving one queen within its column. */
export function bestNeighborH(rows: readonly number[]): number {
	const h = conflictCount(rows);
	let best = Infinity;
	rows.forEach((r, c) => {
		const here = conflictsAt(rows, c, r);
		for (let k = 1; k <= rows.length; k++)
			if (k !== r) best = Math.min(best, h - here + conflictsAt(rows, c, k));
	});
	return best;
}

/** A local minimum: h > 0 and no single-queen move lowers h (slide 50). */
export function isLocalMinimum(rows: readonly number[]): boolean {
	const h = conflictCount(rows);
	return h > 0 && bestNeighborH(rows) >= h;
}

export interface LocalStep {
	/** Board before the move. */
	before: number[];
	/** Conflicted columns to choose from. */
	conflicted: number[];
	/** Column chosen. */
	column: number;
	/** Conflicts of that column's queen in each row. */
	counts: number[];
	/** Rows with the fewest conflicts, and the one taken. */
	best: number[];
	row: number;
	after: number[];
	hBefore: number;
	hAfter: number;
}

/** One min-conflicts move: column `column` goes to a row with the fewest conflicts (ties by `random`). */
export function minConflictsMove(
	rows: readonly number[],
	column: number,
	random: () => number
): LocalStep {
	const counts = Array.from({ length: rows.length }, (_, r) => conflictsAt(rows, column, r + 1));
	const least = Math.min(...counts);
	const best = counts.flatMap((k, r) => (k === least ? [r + 1] : []));
	const row = best.length === 1 ? best[0] : best[Math.floor(random() * best.length)];
	const after = rows.slice();
	after[column] = row;
	return {
		before: rows.slice(),
		conflicted: conflictedColumns(rows),
		column,
		counts,
		best,
		row,
		after,
		hBefore: conflictCount(rows),
		hAfter: conflictCount(after)
	};
}

export interface LocalRun {
	steps: LocalStep[];
	/** Boards: the start, then after each step. */
	boards: number[][];
	solved: boolean;
}

/**
 * Min-conflicts from `rows`. With `columns` the moves use those columns in
 * order (a column that is not conflicted is skipped); otherwise a random
 * conflicted column each time, until h = 0 or `maxSteps` moves.
 */
export function minConflicts(
	rows: readonly number[],
	options: { seed?: number; maxSteps?: number; columns?: readonly number[] } = {}
): LocalRun {
	const random = seededRandom(options.seed ?? 1);
	const maxSteps = Math.min(options.maxSteps ?? 100, MAX_LOCAL_STEPS);
	const steps: LocalStep[] = [];
	const boards: number[][] = [rows.slice()];
	let board = rows.slice();
	const script = options.columns;
	const limit = script ? script.length : maxSteps;
	for (let i = 0; i < limit && conflictCount(board) > 0; i++) {
		const conflicted = conflictedColumns(board);
		let column: number;
		if (script) {
			column = script[i];
			if (!conflicted.includes(column)) continue;
		} else column = conflicted[Math.floor(random() * conflicted.length)];
		const s = minConflictsMove(board, column, random);
		steps.push(s);
		board = s.after;
		boards.push(board);
	}
	return { steps, boards, solved: conflictCount(board) === 0 };
}

/** A random board (one queen per column), seeded. */
export function randomBoard(n: number, seed: number): number[] {
	const random = seededRandom(seed * 7919 + n);
	return Array.from({ length: n }, () => 1 + Math.floor(random() * n));
}

/**
 * Reads a board as digits, one per column ("3232"; rows 1–9, then a, b, c for
 * 10–12; spaces and commas ignored).
 */
export function parseQueensBoard(text: string): {
	rows: number[] | null;
	diagnostics: Diagnostic[];
} {
	const chars = [...text.replace(/[\s,]/g, '').toLowerCase()];
	const diagnostics: Diagnostic[] = [];
	const n = chars.length;
	if (n < MIN_BOARD || n > MAX_BOARD) {
		diagnostics.push({
			severity: 'error',
			message: `A board has ${MIN_BOARD} to ${MAX_BOARD} columns (one character each).`
		});
		return { rows: null, diagnostics };
	}
	const rows = chars.map((ch) => parseInt(ch, 36));
	const bad = rows.findIndex((r) => !(r >= 1 && r <= n));
	if (bad >= 0) {
		diagnostics.push({
			severity: 'error',
			message: `Column ${bad + 1}: "${chars[bad]}" is not a row from 1 to ${n}.`
		});
		return { rows: null, diagnostics };
	}
	return { rows, diagnostics };
}

/** "3232" (rows 10–12 as a, b, c). */
export const formatQueensBoard = (rows: readonly number[]): string =>
	rows.map((r) => r.toString(36)).join('');

/** Slide 49: h = 5, columns 1–4 in rows 3, 2, 3, 2. */
export const SLIDE_49_BOARD = [3, 2, 3, 2];
/** Slide 50: an 8-queens local minimum with h = 1 (rows of columns 1–8). */
export const SLIDE_50_BOARD = [8, 3, 7, 4, 2, 5, 1, 6];
