import { describe, expect, it } from 'vitest';
import { SLIDE_50_BOARD, formatQueensBoard, minConflicts } from '$lib/theory/csp';
import { decode, encode } from '$lib/url-state';
import { MIN_CONFLICTS_PRESETS, matchPreset, presetById } from './presets';
import {
	completeMinConflictsState,
	defaultMinConflictsState,
	isSavedMinConflictsState,
	isValidBoard
} from './state';
import { boardAt, describeEnd, describeLocal, hSeries, runLocal } from './view';

describe('min-conflicts tool state', () => {
	it('round-trips and accepts the LinkStates shapes', () => {
		const d = defaultMinConflictsState();
		expect(isSavedMinConflictsState(d)).toBe(true);
		const s = { ...d, mode: 'random' as const, seed: 9, step: 2 };
		expect(decode(encode(s), isSavedMinConflictsState)).toEqual(s);
		expect(completeMinConflictsState({ preset: 'slide-50' }, presetById).board).toBe('83742516');
		expect(completeMinConflictsState({ board: '2413' })).toMatchObject({
			board: '2413',
			mode: 'random',
			columns: []
		});
		for (const bad of [
			null,
			{ board: '12' },
			{ board: 3232 },
			{ mode: 'x' },
			{ seed: -1 },
			{ columns: [12] },
			{ maxSteps: 0 },
			{ step: 1.5 }
		])
			expect(isSavedMinConflictsState(bad)).toBe(false);
		expect(isValidBoard('3232')).toBe(true);
		expect(isValidBoard('9999')).toBe(false);
	});

	it('has presets that match themselves', () => {
		for (const p of MIN_CONFLICTS_PRESETS) {
			expect(p.cite).toBeDefined();
			expect(matchPreset(p.value)?.id).toBe(p.id);
			expect(runLocal(p.value)).not.toBeNull();
		}
		expect(presetById('nope')).toBeNull();
		expect(matchPreset({ ...presetById('slide-49')!, columns: [1] })).toBeUndefined();
		// The random 8-queens preset is solved, with the h sequence its description gives.
		const eight = runLocal(presetById('eight-random')!)!;
		expect(eight.solved).toBe(true);
		expect(hSeries(eight)).toEqual([11, 8, 5, 3, 2, 0]);
		expect(runLocal({ ...defaultMinConflictsState(), board: 'xx' })).toBeNull();
	});
});

describe('view', () => {
	it('describes the slide 49 moves', () => {
		const run = runLocal(presetById('slide-49')!)!;
		expect(hSeries(run)).toEqual([5, 2, 0]);
		expect(describeLocal(run, 0, 'manual')).toBe(
			'Start: h = 5 (5 pairs of queens attack each other). Conflicted columns: 1, 2, 3 and 4.'
		);
		expect(describeLocal(run, 1, 'manual')).toBe(
			'Column 2 (chosen by hand) moves from row 2 to row 1, the row with the fewest conflicts (0): h = 5 → 2.'
		);
		expect(describeLocal(run, 2, 'manual')).toBe(
			'Column 3 (chosen by hand) moves from row 3 to row 4, the row with the fewest conflicts (0): h = 2 → 0. A solution.'
		);
		expect(describeEnd(run, 'manual')).toBe('Solved after 2 moves.');
		const b = boardAt(run, 1);
		expect(b).toMatchObject({
			rows: [3, 1, 3, 2],
			h: 2,
			conflicted: [0, 2, 3],
			localMinimum: false
		});
		expect(b.moved).toEqual({ column: 1, row: 1, from: 2 });
		expect(boardAt(run, 0).moved).toBeNull();
	});

	it('describes random runs, ties, stays and local minima', () => {
		const start = presetById('slide-50')!;
		const run = runLocal(start)!;
		expect(boardAt(run, 0)).toMatchObject({ localMinimum: true, h: 1, bestMove: 2 });
		expect(describeLocal(run, 0, 'manual')).toBe(
			'Start: h = 1 (1 pair of queens attack each other). Conflicted columns: 4 and 7.'
		);
		expect(describeEnd(run, 'manual')).toBe(
			'h = 1 after 0 moves. Choose a conflicted column to move its queen.'
		);
		const r = runLocal({ ...start, mode: 'random', maxSteps: 5 })!;
		const s = r.steps.map((_, i) => describeLocal(r, i + 1, 'random'));
		expect(
			s.every((x) => x.startsWith('Column ') && x.includes('chosen at random among 4 and 7'))
		).toBe(true);
		expect(describeEnd(r, 'random')).toMatch(/^Stopped after 5 moves with h = \d/);
		const solved = minConflicts([2, 4, 1, 3]);
		expect(describeLocal(solved, 0, 'random')).toBe(
			'Start: h = 0, no two queens attack each other: a solution.'
		);
		const tie = minConflicts([1, 1, 1, 1], { columns: [0], seed: 3 });
		expect(describeLocal(tie, 1, 'manual')).toMatch(
			/one of rows .* \(taken at random\)|the row with the fewest conflicts/
		);
		const stay = minConflicts(SLIDE_50_BOARD, { columns: [3] });
		expect(describeLocal(stay, 1, 'manual')).toBe(
			'Column 4 (chosen by hand) stays in row 4, already a row with the fewest conflicts (1): h = 1 → 1. A local minimum: no single move lowers h.'
		);
		expect(formatQueensBoard(SLIDE_50_BOARD)).toBe(start.board);
	});
});
