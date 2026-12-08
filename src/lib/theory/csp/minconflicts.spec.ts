import { describe, expect, it } from 'vitest';
import {
	SLIDE_49_BOARD,
	SLIDE_50_BOARD,
	attackingPairs,
	bestNeighborH,
	conflictCount,
	conflictTable,
	conflictedColumns,
	conflictsAt,
	formatQueensBoard,
	isLocalMinimum,
	minConflicts,
	minConflictsMove,
	parseQueensBoard,
	randomBoard,
	seededRandom
} from './minconflicts';

describe('conflicts (slide 49)', () => {
	it('counts h = 5, 2, 0 on the three boards', () => {
		expect(conflictCount(SLIDE_49_BOARD)).toBe(5);
		expect(conflictCount([3, 1, 3, 2])).toBe(2);
		expect(conflictCount([3, 1, 4, 2])).toBe(0);
		expect(attackingPairs(SLIDE_49_BOARD)).toEqual([
			[0, 1],
			[0, 2],
			[1, 2],
			[1, 3],
			[2, 3]
		]);
	});

	it('gives the conflicts per square of each column (computed)', () => {
		expect(conflictTable(SLIDE_49_BOARD)).toEqual([
			[2, 2, 2, 0],
			[0, 3, 2, 3],
			[3, 2, 3, 0],
			[0, 2, 2, 2]
		]);
		expect(conflictTable([3, 1, 3, 2])).toEqual([
			[2, 2, 1, 0],
			[0, 3, 2, 3],
			[3, 2, 2, 0],
			[1, 1, 3, 1]
		]);
		expect(conflictsAt(SLIDE_49_BOARD, 0, 4)).toBe(0);
		expect(conflictedColumns([3, 1, 3, 2])).toEqual([0, 2, 3]);
	});
});

describe('min-conflicts', () => {
	it('reproduces slide 49: column 2 to row 1, then column 3 to row 4', () => {
		const r = minConflicts(SLIDE_49_BOARD, { columns: [1, 2] });
		expect(r.steps.map((s) => [s.column + 1, s.row, s.hBefore, s.hAfter])).toEqual([
			[2, 1, 5, 2],
			[3, 4, 2, 0]
		]);
		expect(r.boards).toEqual([SLIDE_49_BOARD, [3, 1, 3, 2], [3, 1, 4, 2]]);
		expect(r.solved).toBe(true);
		expect(r.steps[0].best).toEqual([1]);
	});

	it('skips scripted columns that are not conflicted and stops at h = 0', () => {
		const r = minConflicts([3, 1, 3, 2], { columns: [1, 2, 0] });
		expect(r.steps.map((s) => s.column)).toEqual([2]);
		expect(minConflicts([2, 4, 1, 3]).steps).toEqual([]);
	});

	it('runs with a seed, reproducibly', () => {
		const a = minConflicts(randomBoard(8, 3), { seed: 5, maxSteps: 200 });
		const b = minConflicts(randomBoard(8, 3), { seed: 5, maxSteps: 200 });
		expect(a.boards).toEqual(b.boards);
		expect(a.steps.length).toBeLessThanOrEqual(200);
		for (const s of a.steps) expect(s.conflicted).toContain(s.column);
		const capped = minConflicts(SLIDE_50_BOARD, { maxSteps: 3 });
		expect(capped.steps).toHaveLength(3);
	});

	it('breaks ties between rows with the generator', () => {
		const s = minConflictsMove([1, 1, 1, 1], 0, () => 0.99);
		expect(s.best.length).toBeGreaterThan(1);
		expect(s.row).toBe(s.best[s.best.length - 1]);
		const r = seededRandom(1);
		expect(r()).toBeGreaterThanOrEqual(0);
		expect(r()).toBeLessThan(1);
	});
});

describe('local minima (slide 50)', () => {
	it('h = 1 and every single-queen move gives h ≥ 2', () => {
		expect(conflictCount(SLIDE_50_BOARD)).toBe(1);
		expect(attackingPairs(SLIDE_50_BOARD)).toEqual([[3, 6]]);
		expect(bestNeighborH(SLIDE_50_BOARD)).toBe(2);
		expect(isLocalMinimum(SLIDE_50_BOARD)).toBe(true);
		expect(isLocalMinimum(SLIDE_49_BOARD)).toBe(false);
		expect(isLocalMinimum([2, 4, 1, 3])).toBe(false);
	});
});

describe('board text', () => {
	it('reads and writes boards', () => {
		expect(parseQueensBoard('3 2 3 2').rows).toEqual([3, 2, 3, 2]);
		expect(parseQueensBoard('a123456789bc').rows?.[0]).toBe(10);
		expect(formatQueensBoard([3, 2, 10])).toBe('32a');
		expect(parseQueensBoard('32').diagnostics[0].message).toBe(
			'A board has 4 to 12 columns (one character each).'
		);
		expect(parseQueensBoard('3252').diagnostics[0].message).toBe(
			'Column 3: "5" is not a row from 1 to 4.'
		);
		expect(randomBoard(6, 1)).toHaveLength(6);
		expect(randomBoard(6, 1).every((r) => r >= 1 && r <= 6)).toBe(true);
	});
});
