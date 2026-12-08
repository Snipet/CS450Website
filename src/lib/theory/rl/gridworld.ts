/**
 * Grid worlds like the 4×3 world of Reinforcement Learning (slides 7–9): squares named
 * (column, row) with (1,1) at the bottom left, walls, exits with fixed values, a start
 * square, the actions Up, Down, Left, Right, and the slip model "80% go as intended, 10%
 * slip to each side" (at right angles). Bumping into a wall or the edge: stay put.
 *
 * Grid text (`parseGridWorld` / `formatGridWorld`), one line per row from the top, squares
 * separated by spaces:
 *
 * ```
 * . . . +1
 * . # . -1
 * S . . .
 * ```
 *
 * `.` an open square, `#` a wall, `S` the start (an open square), a number an exit with
 * that value (`+1`, `-1`, `10`, `0.5`; `−` is read as a minus sign). Blank lines are
 * ignored.
 */
import type { Diagnostic } from '../diagnostics';
import type { HighlightToken } from '$lib/components/ui/types';
import type { Mdp, Outcome } from './mdp';

export type GridAction = 'Up' | 'Down' | 'Left' | 'Right';

/** The actions in tie-breaking order (slide 11's +0.1 policy shows Up on ties). */
export const GRID_ACTIONS: readonly GridAction[] = ['Up', 'Down', 'Left', 'Right'];

export const ARROWS: Record<GridAction, string> = { Up: '↑', Down: '↓', Left: '←', Right: '→' };

/** The two slips of each action, at right angles, in the order the slides list them. */
export const SLIPS: Record<GridAction, readonly [GridAction, GridAction]> = {
	Up: ['Left', 'Right'],
	Down: ['Left', 'Right'],
	Left: ['Up', 'Down'],
	Right: ['Up', 'Down']
};

const DELTA: Record<GridAction, readonly [number, number]> = {
	Up: [0, 1],
	Down: [0, -1],
	Left: [-1, 0],
	Right: [1, 0]
};

export type Cell = { kind: 'open' } | { kind: 'wall' } | { kind: 'exit'; value: number };

export interface GridWorld {
	columns: number;
	rows: number;
	/** Row by row from the top-left, as written: cell i is column i % columns + 1, row rows − ⌊i / columns⌋. */
	cells: readonly Cell[];
	/** The start square's cell index. */
	start: number;
}

/** The numbers the slides vary: step reward, discount, and the slip model. */
export interface GridSettings {
	/** R(s, a, s′) on every move (−0.04 on the slides). */
	stepReward: number;
	/** γ (1 for the 4×3 world). */
	gamma: number;
	/** Chance of moving as intended (0.8); each side gets half the rest. */
	forward: number;
}

export const MAX_COLUMNS = 8;
export const MAX_ROWS = 8;
export const MAX_EXIT_VALUE = 100;
/** Longest grid text read (an 8×8 world fits easily; longer text is an error). */
export const MAX_GRID_TEXT = 600;

/** The 4×3 world as grid text (slide 7). */
export const FOUR_BY_THREE_TEXT = '. . . +1\n. # . -1\nS . . .';

/** The 4×3 world's numbers: step reward −0.04, γ = 1, 0.8 / 0.1 / 0.1 (slides 7, 9, 21). */
export const FOUR_BY_THREE_SETTINGS: GridSettings = { stepReward: -0.04, gamma: 1, forward: 0.8 };

export const columnOf = (world: GridWorld, cell: number): number => (cell % world.columns) + 1;
export const rowOf = (world: GridWorld, cell: number): number =>
	world.rows - Math.floor(cell / world.columns);

/** The cell at (column, row), or −1 outside the grid. */
export function cellAt(world: GridWorld, column: number, row: number): number {
	if (column < 1 || column > world.columns || row < 1 || row > world.rows) return -1;
	return (world.rows - row) * world.columns + (column - 1);
}

/** "(3,1)", the slides' (column, row) name. */
export function squareName(world: GridWorld, cell: number): string {
	return `(${columnOf(world, cell)},${rowOf(world, cell)})`;
}

/** The cell an action moves to from `cell`, or `cell` itself when it bumps a wall or the edge. */
export function moveFrom(world: GridWorld, cell: number, action: GridAction): number {
	const [dc, dr] = DELTA[action];
	const to = cellAt(world, columnOf(world, cell) + dc, rowOf(world, cell) + dr);
	return to < 0 || world.cells[to].kind === 'wall' ? cell : to;
}

/** An exit value as written in grid text: "+1", "-1", "0.5". */
export function formatExitValue(v: number): string {
	const text = String(Math.abs(v));
	return v > 0 ? `+${text}` : v < 0 ? `-${text}` : '0';
}

function cellToken(world: GridWorld, i: number): string {
	const c = world.cells[i];
	if (c.kind === 'wall') return '#';
	if (c.kind === 'exit') return formatExitValue(c.value);
	return i === world.start ? 'S' : '.';
}

/** The canonical grid text, columns aligned. Parsing it gives the same world. */
export function formatGridWorld(world: GridWorld): string {
	const widths: number[] = [];
	for (let col = 0; col < world.columns; col++) {
		let w = 1;
		for (let r = 0; r < world.rows; r++)
			w = Math.max(w, cellToken(world, r * world.columns + col).length);
		widths.push(w);
	}
	const lines: string[] = [];
	for (let r = 0; r < world.rows; r++) {
		const tokens = widths.map((w, col) => cellToken(world, r * world.columns + col).padEnd(w));
		lines.push(tokens.join(' ').trimEnd());
	}
	return lines.join('\n');
}

interface Token {
	text: string;
	start: number;
	end: number;
}

function tokenize(text: string): Token[][] {
	const rows: Token[][] = [];
	let offset = 0;
	for (const line of text.split('\n')) {
		const tokens: Token[] = [];
		for (const m of line.matchAll(/[^\s]+/g))
			tokens.push({ text: m[0], start: offset + m.index, end: offset + m.index + m[0].length });
		if (tokens.length) rows.push(tokens);
		offset += line.length + 1;
	}
	return rows;
}

const NUMBER = /^[+\-−]?(\d+(\.\d*)?|\.\d+)$/;

function readNumber(token: string): number {
	return Number(token.replace('−', '-'));
}

/** Highlighting for CodeEditor: walls, the start, exits (positive and negative), open squares. */
export function highlightGridWorld(text: string): HighlightToken[] {
	const out: HighlightToken[] = [];
	if (text.length > MAX_GRID_TEXT) return out;
	for (const row of tokenize(text))
		for (const t of row) {
			let className = '';
			if (t.text === '.' || t.text === '_') className = 'hl-punct';
			else if (t.text === '#') className = 'hl-keyword';
			else if (t.text === 'S' || t.text === 's') className = 'hl-name';
			else if (NUMBER.test(t.text)) className = readNumber(t.text) < 0 ? 'hl-escape' : 'hl-literal';
			if (className) out.push({ from: t.start, to: t.end, className });
		}
	return out;
}

/**
 * Reads grid text. Errors (text longer than MAX_GRID_TEXT, unknown squares, ragged rows, too
 * many rows or columns, a second start, exit values out of range, no open square) leave
 * `world` null; a missing start
 * (the bottom-left open square is used) and a world without exits are warnings.
 */
export function parseGridWorld(text: string): {
	world: GridWorld | null;
	diagnostics: Diagnostic[];
} {
	const diagnostics: Diagnostic[] = [];
	const err = (message: string, t?: { start: number; end: number }) =>
		diagnostics.push({
			severity: 'error',
			message,
			span: t ? { start: t.start, end: t.end, source: null } : undefined
		});
	if (text.length > MAX_GRID_TEXT) {
		err(`The grid text is too long (at most ${MAX_GRID_TEXT} characters).`, {
			start: MAX_GRID_TEXT,
			end: text.length
		});
		return { world: null, diagnostics };
	}
	const rows = tokenize(text);
	if (!rows.length) {
		err('The world is empty: write one line per row of squares, from the top.');
		return { world: null, diagnostics };
	}
	const columns = rows[0].length;
	if (rows.length > MAX_ROWS) {
		const t = rows[MAX_ROWS][0];
		err(`At most ${MAX_ROWS} rows.`, { start: t.start, end: rows[rows.length - 1].at(-1)!.end });
	}
	if (columns > MAX_COLUMNS)
		err(`At most ${MAX_COLUMNS} squares per row.`, {
			start: rows[0][MAX_COLUMNS].start,
			end: rows[0][columns - 1].end
		});
	const cells: Cell[] = [];
	let start = -1;
	let exits = 0;
	rows.forEach((row, r) => {
		if (row.length !== columns)
			err(
				`Row ${r + 1} from the top has ${row.length} square${row.length === 1 ? '' : 's'}; the first row has ${columns}.`,
				{ start: row[0].start, end: row[row.length - 1].end }
			);
		row.forEach((t) => {
			const index = cells.length;
			if (t.text === '.' || t.text === '_') cells.push({ kind: 'open' });
			else if (t.text === '#') cells.push({ kind: 'wall' });
			else if (t.text === 'S' || t.text === 's') {
				if (start >= 0) err('A second start square: only one S is allowed.', t);
				else start = index;
				cells.push({ kind: 'open' });
			} else if (NUMBER.test(t.text)) {
				const value = readNumber(t.text);
				if (Math.abs(value) > MAX_EXIT_VALUE)
					err(`Exit values must be between −${MAX_EXIT_VALUE} and ${MAX_EXIT_VALUE}.`, t);
				exits++;
				cells.push({ kind: 'exit', value });
			} else {
				err(
					`Unknown square “${t.text}”: use . (open), # (wall), S (start), or a number (an exit and its value).`,
					t
				);
				cells.push({ kind: 'open' });
			}
		});
	});
	if (diagnostics.some((d) => d.severity === 'error')) return { world: null, diagnostics };
	const height = rows.length;
	// The bottom-left open square, row by row from the bottom.
	let fallback = -1;
	for (let r = height - 1; r >= 0 && fallback < 0; r--)
		for (let c = 0; c < columns; c++)
			if (cells[r * columns + c].kind === 'open') {
				fallback = r * columns + c;
				break;
			}
	if (fallback < 0) {
		err('The world needs at least one open square that is not an exit.');
		return { world: null, diagnostics };
	}
	if (start < 0) {
		const world0: GridWorld = { columns, rows: height, cells, start: fallback };
		diagnostics.push({
			severity: 'warning',
			message: `No start square (S): episodes start at ${squareName(world0, fallback)}.`
		});
		start = fallback;
	}
	if (exits === 0)
		diagnostics.push({
			severity: 'warning',
			message: 'No exits: the agent can never leave the grid.'
		});
	return { world: { columns, rows: height, cells, start }, diagnostics };
}

/** The 4×3 world (slide 7). */
export const FOUR_BY_THREE: GridWorld = parseGridWorld(FOUR_BY_THREE_TEXT).world!;

/** A grid world as an MDP, with the maps between its states and its cells. */
export interface GridMdp extends Mdp {
	world: GridWorld;
	/** The cell of each state. */
	cellOf: readonly number[];
	/** The state of each cell, or null for a wall. */
	stateOf: readonly (number | null)[];
}

/**
 * The MDP of a grid world: one state per square that is not a wall (row by row from the
 * top), the four actions, the slip model, the step reward and γ.
 */
export function gridMdp(world: GridWorld, settings: GridSettings): GridMdp {
	const cellOf: number[] = [];
	const stateOf: (number | null)[] = world.cells.map((c, i) => {
		if (c.kind === 'wall') return null;
		cellOf.push(i);
		return cellOf.length - 1;
	});
	// Rounded so that 0.8 leaves exactly 0.1 for each side.
	const side = Number(((1 - settings.forward) / 2).toFixed(12));
	const outcomes = cellOf.map((cell) => {
		if (world.cells[cell].kind === 'exit') return [];
		return GRID_ACTIONS.map((action) => {
			const moves: [GridAction, number][] = [
				[action, settings.forward],
				[SLIPS[action][0], side],
				[SLIPS[action][1], side]
			];
			const list: Outcome[] = [];
			for (const [move, probability] of moves) {
				if (!(probability > 0)) continue;
				const to = moveFrom(world, cell, move);
				list.push({ to: stateOf[to]!, probability, move, stay: to === cell });
			}
			return list;
		});
	});
	return {
		states: cellOf.map((cell) => squareName(world, cell)),
		actions: GRID_ACTIONS,
		exits: cellOf.map((cell) => {
			const c = world.cells[cell];
			return c.kind === 'exit' ? c.value : null;
		}),
		outcomes,
		stepReward: settings.stepReward,
		gamma: settings.gamma,
		start: stateOf[world.start]!,
		world,
		cellOf,
		stateOf
	};
}

/** A state's name in prose: "+1" and "−1" for exits, as the slides write them. */
export function placeName(mdp: GridMdp, s: number): string {
	const exit = mdp.exits[s];
	if (exit === null) return mdp.states[s];
	return exit > 0 ? `+${exit}` : exit < 0 ? `−${Math.abs(exit)}` : '0';
}
