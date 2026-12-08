/**
 * What the min-conflicts tool shows: the run for its settings, the board at a
 * step with its conflict counts, and one sentence per step.
 */
import {
	attackingPairs,
	bestNeighborH,
	conflictCount,
	conflictTable,
	conflictedColumns,
	isLocalMinimum,
	minConflicts,
	parseQueensBoard,
	type LocalRun
} from '$lib/theory/csp';
import { listText, plural } from '$lib/tools/csp/view';
import type { MinConflictsScenario } from './state';

/** The run for the settings (null when the board text is not a board). */
export function runLocal(s: MinConflictsScenario): LocalRun | null {
	const rows = parseQueensBoard(s.board).rows;
	if (!rows) return null;
	return s.mode === 'manual'
		? minConflicts(rows, { seed: s.seed, columns: s.columns })
		: minConflicts(rows, { seed: s.seed, maxSteps: s.maxSteps });
}

export interface BoardView {
	rows: number[];
	h: number;
	/** Conflicts per square: counts[column][row − 1]. */
	counts: number[][];
	pairs: [number, number][];
	conflicted: number[];
	/** The move that led to this board: column and row. */
	moved: { column: number; row: number; from: number } | null;
	localMinimum: boolean;
	/** The lowest h one move of one queen within its column reaches. */
	bestMove: number;
}

export function boardAt(run: LocalRun, step: number): BoardView {
	const i = Math.max(0, Math.min(step, run.boards.length - 1));
	const rows = run.boards[i];
	const s = i > 0 ? run.steps[i - 1] : null;
	return {
		rows,
		h: conflictCount(rows),
		counts: conflictTable(rows),
		pairs: attackingPairs(rows),
		conflicted: conflictedColumns(rows),
		moved: s ? { column: s.column, row: s.row, from: s.before[s.column] } : null,
		localMinimum: isLocalMinimum(rows),
		bestMove: bestNeighborH(rows)
	};
}

const cols = (cs: readonly number[]) => listText(cs.map((c) => String(c + 1)));

/** One sentence for board `step` of a run. */
export function describeLocal(run: LocalRun, step: number, mode: 'random' | 'manual'): string {
	const i = Math.max(0, Math.min(step, run.boards.length - 1));
	if (i === 0) {
		const h = conflictCount(run.boards[0]);
		if (h === 0) return 'Start: h = 0, no two queens attack each other: a solution.';
		return `Start: h = ${h} (${plural(h, 'pair')} of queens attack each other). Conflicted columns: ${cols(conflictedColumns(run.boards[0]))}.`;
	}
	const s = run.steps[i - 1];
	const how = mode === 'random' ? `chosen at random among ${cols(s.conflicted)}` : 'chosen by hand';
	const least = s.counts[s.row - 1];
	const where =
		s.row === s.before[s.column]
			? `stays in row ${s.row}, already a row with the fewest conflicts (${least})`
			: `moves from row ${s.before[s.column]} to row ${s.row}, ${s.best.length > 1 ? `one of rows ${listText(s.best.map(String))} with ${least} ${least === 1 ? 'conflict' : 'conflicts'} (taken at random)` : `the row with the fewest conflicts (${least})`}`;
	let text = `Column ${s.column + 1} (${how}) ${where}: h = ${s.hBefore} → ${s.hAfter}.`;
	if (s.hAfter === 0) text += ' A solution.';
	else if (i === run.boards.length - 1 && isLocalMinimum(s.after))
		text += ' A local minimum: no single move lowers h.';
	return text;
}

/** Closing summary. */
export function describeEnd(run: LocalRun, mode: 'random' | 'manual'): string {
	const last = run.boards[run.boards.length - 1];
	const h = conflictCount(last);
	if (h === 0) return `Solved after ${plural(run.steps.length, 'move')}.`;
	if (mode === 'manual')
		return `h = ${h} after ${plural(run.steps.length, 'move')}. Choose a conflicted column to move its queen.`;
	return `Stopped after ${plural(run.steps.length, 'move')} with h = ${h}${isLocalMinimum(last) ? ' (a local minimum)' : ''}.`;
}

/** h after each move, starting with the start board. */
export const hSeries = (run: LocalRun): number[] => run.boards.map(conflictCount);
