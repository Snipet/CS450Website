/**
 * The CSP formulation tool's URL state: which problem (a slide problem or CSP
 * text), its settings, and the assignment being edited. A link carrying only
 * LinkStates['csp'] (`{ preset }`, or `{ problem: 'custom', text }`) is
 * accepted; the other fields take their defaults (or the preset's).
 */
import {
	AUSTRALIA_TEXT,
	CROSSWORD_TEXT,
	MAX_QUEENS,
	MAX_TEXT_LENGTH,
	MAX_VARIABLES,
	MAX_WORD_LENGTH,
	MIN_QUEENS,
	SCHEDULING_TEXT,
	SUDOKU_SLIDE_1,
	SUDOKU_SLIDE_10,
	cryptarithm,
	queensText,
	sudokuText,
	type Value
} from '$lib/theory/csp';
import type { Diagnostic } from '$lib/theory/diagnostics';
import type { LinkStates } from '$lib/tools/links';

export type CspProblemId =
	'australia' | 'queens' | 'crypt' | 'sudoku' | 'scheduling' | 'crossword' | 'custom';

export const PROBLEM_IDS: readonly CspProblemId[] = [
	'australia',
	'queens',
	'crypt',
	'sudoku',
	'scheduling',
	'crossword',
	'custom'
];

export type SudokuId = 'slide-10' | 'slide-1';
export const SUDOKU_IDS: readonly SudokuId[] = ['slide-10', 'slide-1'];
export const SUDOKU_GRIDS: Record<SudokuId, string> = {
	'slide-10': SUDOKU_SLIDE_10,
	'slide-1': SUDOKU_SLIDE_1
};

export type DrawingId = 'network' | 'graph';

export interface CspToolState {
	problem: CspProblemId;
	/** n-queens board size. */
	n: number;
	/** Cryptarithmetic: the two addends and the sum. */
	words: [string, string, string];
	sudoku: SudokuId;
	/** CSP text of the custom problem. */
	text: string;
	/** Values by variable name. */
	assignment: Record<string, Value>;
	/** Sudoku: show each empty square's candidates. */
	candidates: boolean;
	/** Scheduling and custom problems: apply the unary constraints in the drawing (slide 10). */
	consistent: boolean;
	/** Custom problems: constraint network (ovals and rectangles) or constraint graph. */
	drawing: DrawingId;
}

export type SavedCspState = LinkStates['csp'] & Partial<CspToolState>;

export const DEFAULT_WORDS: [string, string, string] = ['TWO', 'TWO', 'FOUR'];
export const MAX_ASSIGNED = MAX_VARIABLES;
export const MAX_VALUE_LENGTH = 40;

export function defaultCspState(): CspToolState {
	return {
		problem: 'australia',
		n: 4,
		words: [...DEFAULT_WORDS],
		sudoku: 'slide-10',
		text: AUSTRALIA_TEXT,
		assignment: {},
		candidates: false,
		consistent: false,
		drawing: 'network'
	};
}

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);
const isIntIn = (v: unknown, min: number, max: number): v is number =>
	typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

export const isProblemId = (v: unknown): v is CspProblemId =>
	(PROBLEM_IDS as readonly unknown[]).includes(v);
export const isSudokuId = (v: unknown): v is SudokuId =>
	(SUDOKU_IDS as readonly unknown[]).includes(v);

/** An assignment record: at most MAX_ASSIGNED names, values short strings or whole numbers. */
export function isAssignmentRecord(v: unknown): v is Record<string, Value> {
	if (!isObject(v)) return false;
	const entries = Object.entries(v);
	if (entries.length > MAX_ASSIGNED) return false;
	return entries.every(
		([k, x]) =>
			k.length > 0 &&
			k.length <= MAX_VALUE_LENGTH &&
			((typeof x === 'string' && x.length > 0 && x.length <= MAX_VALUE_LENGTH) ||
				(typeof x === 'number' && Number.isInteger(x) && Math.abs(x) <= 1e6))
	);
}

const isWords = (v: unknown): v is [string, string, string] =>
	Array.isArray(v) &&
	v.length === 3 &&
	v.every((w) => typeof w === 'string' && w.length <= MAX_WORD_LENGTH + 4);

/** Accepts saved state whose fields, when present, have the right type and range. */
export function isSavedCspState(value: unknown): value is SavedCspState {
	if (!isObject(value)) return false;
	const checks: [string, (x: unknown) => boolean][] = [
		['preset', (x) => typeof x === 'string' && x.length <= 40],
		['problem', isProblemId],
		['n', (x) => isIntIn(x, MIN_QUEENS, MAX_QUEENS)],
		['words', isWords],
		['sudoku', isSudokuId],
		['text', (x) => typeof x === 'string' && x.length <= MAX_TEXT_LENGTH],
		['assignment', isAssignmentRecord],
		['candidates', (x) => typeof x === 'boolean'],
		['consistent', (x) => typeof x === 'boolean'],
		['drawing', (x) => x === 'network' || x === 'graph']
	];
	return checks.every(([key, ok]) => value[key] === undefined || ok(value[key]));
}

/**
 * Saved state with defaults for missing fields. A `preset` id gives the
 * starting point (`presetValue` looks it up); fields given next to it win.
 */
export function completeCspState(
	saved: SavedCspState,
	presetValue: (id: string) => CspToolState | null = () => null
): CspToolState {
	const base = (saved.preset && presetValue(saved.preset)) || defaultCspState();
	const s: CspToolState = { ...base, words: [...base.words], assignment: { ...base.assignment } };
	if (saved.problem) s.problem = saved.problem;
	if (saved.n !== undefined) s.n = saved.n;
	if (saved.words) s.words = [...saved.words];
	if (saved.sudoku) s.sudoku = saved.sudoku;
	if (saved.text !== undefined) s.text = saved.text;
	if (saved.assignment) s.assignment = { ...saved.assignment };
	if (saved.candidates !== undefined) s.candidates = saved.candidates;
	if (saved.consistent !== undefined) s.consistent = saved.consistent;
	if (saved.drawing) s.drawing = saved.drawing;
	// A link with text but no problem opens the text.
	if (saved.text !== undefined && !saved.problem && !saved.preset) s.problem = 'custom';
	return s;
}

/** The CSP text of the state's problem, and problems with the problem's own settings. */
export function problemText(s: CspToolState): { text: string; diagnostics: Diagnostic[] } {
	switch (s.problem) {
		case 'australia':
			return { text: AUSTRALIA_TEXT, diagnostics: [] };
		case 'queens':
			return { text: queensText(s.n), diagnostics: [] };
		case 'crypt': {
			const r = cryptarithm(...s.words);
			return {
				text: r.puzzle?.text ?? cryptarithm(...DEFAULT_WORDS).puzzle!.text,
				diagnostics: r.diagnostics
			};
		}
		case 'sudoku':
			return { text: sudokuText(SUDOKU_GRIDS[s.sudoku]), diagnostics: [] };
		case 'scheduling':
			return { text: SCHEDULING_TEXT, diagnostics: [] };
		case 'crossword':
			return { text: CROSSWORD_TEXT, diagnostics: [] };
		case 'custom':
			return { text: s.text, diagnostics: [] };
	}
}
