/**
 * Presets of the min-conflicts tool (Constraint Satisfaction Problems, slides
 * 49–50).
 */
import type { Preset } from '$lib/components/ui/types';
import { SLIDE_49_BOARD, SLIDE_50_BOARD, formatQueensBoard, randomBoard } from '$lib/theory/csp';
import type { MinConflictsScenario } from './state';

const s49 = formatQueensBoard(SLIDE_49_BOARD);
/** A random 8-queens board that min-conflicts solves with the same seed. */
const RANDOM_SEED = 7;
const s50 = formatQueensBoard(SLIDE_50_BOARD);

export const MIN_CONFLICTS_PRESETS: readonly Preset<MinConflictsScenario>[] = [
	{
		id: 'slide-49',
		label: '4-queens: h = 5 → 2 → 0',
		description:
			'The boards of slide 49: the queen of column 2 moves to row 1 (no conflicts there), then the queen of column 3 to row 4. h = number of conflicts.',
		cite: { deck: 'csp', slide: 49 },
		value: { board: s49, mode: 'manual', seed: 1, columns: [1, 2], maxSteps: 100 }
	},
	{
		id: 'slide-49-random',
		label: '4-queens, random conflicted columns',
		description:
			'The same start, choosing a conflicted column at random each time (seed 1) and moving its queen to the row with the fewest conflicts.',
		cite: { deck: 'csp', slide: 49 },
		value: { board: s49, mode: 'random', seed: 1, columns: [], maxSteps: 100 }
	},
	{
		id: 'slide-50',
		label: '8-queens: a local minimum',
		description:
			'h = 1: only the queens of columns 4 and 7 attack each other, yet moving any one queen within its column gives h ≥ 2 (computed).',
		cite: { deck: 'csp', slide: 50 },
		value: { board: s50, mode: 'manual', seed: 1, columns: [], maxSteps: 100 }
	},
	{
		id: 'eight-random',
		label: '8-queens from a random board',
		description:
			'A random start (seed 7) with random conflicted columns: h = 11 → 8 → 5 → 3 → 2 → 0, solved in 5 moves (computed). Other seeds can end in a local minimum.',
		cite: { deck: 'csp', slide: [49, 51] },
		value: {
			board: formatQueensBoard(randomBoard(8, RANDOM_SEED)),
			mode: 'random',
			seed: RANDOM_SEED,
			columns: [],
			maxSteps: 100
		}
	}
];

export const presetById = (id: string): MinConflictsScenario | null => {
	const p = MIN_CONFLICTS_PRESETS.find((x) => x.id === id);
	return p ? { ...p.value, columns: [...p.value.columns] } : null;
};

export function matchPreset(s: MinConflictsScenario): Preset<MinConflictsScenario> | undefined {
	return MIN_CONFLICTS_PRESETS.find((p) => {
		const v = p.value;
		if (v.board !== s.board || v.mode !== s.mode) return false;
		return s.mode === 'manual'
			? v.columns.join() === s.columns.join()
			: v.seed === s.seed && v.maxSteps === s.maxSteps;
	});
}
