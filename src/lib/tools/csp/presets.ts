/**
 * Presets of the CSP formulation tool: the problems of both decks, some with
 * the assignments the slides show.
 */
import type { Preset } from '$lib/components/ui/types';
import {
	AUSTRALIA_SOLUTION,
	QUEENS_INVALID,
	QUEENS_SOLUTION,
	SCHEDULING_SOLUTION
} from '$lib/theory/csp';
import { defaultCspState, type CspToolState } from './state';

function scenario(patch: Partial<CspToolState>): CspToolState {
	return { ...defaultCspState(), ...patch };
}

const CHAP6 = 'Constraint Satisfaction Problems';
const PM = 'CSPs and Arc Consistency';

export const CSP_PRESETS: readonly Preset<CspToolState>[] = [
	{
		id: 'australia',
		group: CHAP6,
		label: 'Map coloring',
		description:
			'Color the seven regions red, green or blue so that adjacent regions have different colors. Click a region to change its color.',
		cite: { deck: 'csp', slide: 4 },
		value: scenario({ problem: 'australia' })
	},
	{
		id: 'australia-solution',
		group: CHAP6,
		label: 'Map coloring: a solution',
		description:
			'WA = red, NT = green, Q = red, NSW = green, V = red, SA = blue, T = green: complete and consistent.',
		cite: { deck: 'csp', slide: 5 },
		value: scenario({ problem: 'australia', assignment: { ...AUSTRALIA_SOLUTION } })
	},
	{
		id: 'queens',
		group: CHAP6,
		label: '4-queens: a solution',
		description:
			'Qᵢ is the column of the queen in row i: Q₁ = 2, Q₂ = 4, Q₃ = 1, Q₄ = 3. No two queens share a row, column or diagonal.',
		cite: { deck: 'csp', slide: [6, 8] },
		value: scenario({ problem: 'queens', n: 4, assignment: { ...QUEENS_SOLUTION } })
	},
	{
		id: 'queens-attack',
		group: CHAP6,
		label: '4-queens: queens that attack',
		description:
			'The left board of slide 6: Q₁ and Q₂ are in the same column, Q₂ and Q₃ on the same diagonal.',
		cite: { deck: 'csp', slide: 6 },
		value: scenario({ problem: 'queens', n: 4, assignment: { ...QUEENS_INVALID } })
	},
	{
		id: 'crypt',
		group: CHAP6,
		label: 'TWO + TWO = FOUR',
		description:
			'Letters and the carries X₁, X₂ are variables with domain {0, …, 9}; one constraint per column, Alldiff of the letters, and no leading zeros.',
		cite: { deck: 'csp', slide: 9 },
		value: scenario({ problem: 'crypt' })
	},
	{
		id: 'sudoku',
		group: CHAP6,
		label: 'Sudoku',
		description:
			'Variables Xᵢⱼ with domain {1, …, 9} and Alldiff over every row, column and 3 × 3 box (a unit). The givens are unary constraints.',
		cite: { deck: 'csp', slide: 10 },
		value: scenario({ problem: 'sudoku', sudoku: 'slide-10' })
	},
	{
		id: 'sudoku-slide-1',
		group: CHAP6,
		label: 'Sudoku of slides 1–2',
		description: 'The puzzle on the title slide, with 27 givens.',
		cite: { deck: 'csp', slide: [1, 2] },
		value: scenario({ problem: 'sudoku', sudoku: 'slide-1' })
	},
	{
		id: 'scheduling',
		group: PM,
		label: 'Scheduling activities',
		description:
			'Starting times A–E with domain {1, 2, 3, 4} and eleven constraints. Turn on domain consistency to see the network of slide 10.',
		cite: { deck: 'csp-pm', slide: [3, 10] },
		value: scenario({ problem: 'scheduling' })
	},
	{
		id: 'scheduling-solution',
		group: PM,
		label: 'Scheduling: the solution',
		description:
			'A = 4, B = 2, C = 3, D = 4, E = 1, the only assignment that satisfies every constraint (computed).',
		cite: { deck: 'csp-pm', slide: 3 },
		value: scenario({ problem: 'scheduling', assignment: { ...SCHEDULING_SOLUTION } })
	},
	{
		id: 'crossword',
		group: PM,
		label: 'Crossword puzzle',
		description:
			'One variable per word slot (1A = 1 across, 2D = 2 down, …), each with the word list of slide 17 as its domain; the slot length is a unary constraint and crossing words share a letter. Domain consistency leaves the words that fit each slot.',
		cite: { deck: 'csp-pm', slide: 17 },
		value: scenario({ problem: 'crossword', consistent: true })
	}
];

export const presetById = (id: string): CspToolState | null => {
	const p = CSP_PRESETS.find((x) => x.id === id);
	return p
		? { ...p.value, words: [...p.value.words], assignment: { ...p.value.assignment } }
		: null;
};

const sameRecord = (a: Record<string, unknown>, b: Record<string, unknown>) => {
	const ka = Object.keys(a);
	return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
};

/** The preset equal to `s` in problem, its settings and the assignment. */
export function matchPreset(s: CspToolState): Preset<CspToolState> | undefined {
	return CSP_PRESETS.find((p) => {
		const v = p.value;
		if (v.problem !== s.problem || !sameRecord(v.assignment, s.assignment)) return false;
		switch (s.problem) {
			case 'queens':
				return v.n === s.n;
			case 'crypt':
				return v.words.join('+') === s.words.join('+');
			case 'sudoku':
				return v.sudoku === s.sudoku;
			case 'custom':
				return v.text === s.text;
			default:
				return true;
		}
	});
}
