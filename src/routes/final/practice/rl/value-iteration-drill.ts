/**
 * Value iteration practice (Reinforcement Learning slides 18–22): the values after k
 * sweeps, V_k, and one Bellman update from them,
 *
 *   V_k+1(s) = maxₐ Σ P(s′|s,a) [ R(s,a,s′) + γ V_k(s′) ]   (slides 18–19, 63)
 *
 * in one of two worlds:
 *
 * - **Grid world** (slides 7, 21–22): the 4×3 world, or another 3×3 or 4×3 layout with one
 *   wall and exits +1 and −1. The question backs up one square: the expected value of each
 *   action (slide 22's table), V_k+1(s), and the greedy action.
 * - **Corridor** (slide 20): squares A, B, C (and D), then a Goal; moves are certain. The
 *   question backs up one square (Left and Right, the greedy action) and fills in the next
 *   row of the slide 20 table.
 *
 * V_k comes from the engine's value iteration on the problem's MDP. Grid values are given
 * rounded to three decimals, as slide 21 prints them, and every answer is computed from
 * those rounded values with the engine's `backup` (the MDP tool, which keeps the unrounded
 * values, can differ in the last digit; `exact` records its value).
 *
 * Conventions (the MDP tool's, stated on the page): R(s,a,s′) is the step reward on every
 * move, including the move into an exit; an exit keeps its value and enters a backup as
 * γ·V(exit); a move into a wall or the edge stays put; the intended move has probability
 * `forward` and each right-angle slip half the rest. In the corridor, Left from A bumps the
 * end and stays put. The asked square always has one best action, at least MARGIN ahead
 * of the others.
 */
import {
	FOUR_BY_THREE,
	FOUR_BY_THREE_SETTINGS,
	SLIDE_CORRIDOR,
	backup,
	corridorMdp,
	formatGridWorld,
	gridMdp,
	isExit,
	ordinaryStates,
	parseGridWorld,
	seededRandom,
	valueIteration,
	type ActionBackup,
	type CorridorSpec,
	type GridMdp,
	type GridSettings,
	type GridWorld,
	type Mdp,
	type StateBackup
} from '$lib/theory/rl';
import {
	fieldsLine,
	gradeChoice,
	gradeFields,
	gradeNumber,
	line,
	numberLine,
	type FeedbackLine,
	type FieldsGrade,
	type NumberGrade,
	type PartStatus
} from './answers';

export type ViKind = 'grid' | 'corridor';

/** Grid values are given to three decimals (slide 21); answers within this count. */
export const GRID_TOLERANCE = 0.002;
/** Corridor values (8.1, 7.29, 6.561); answers within this count. */
export const CORRIDOR_TOLERANCE = 0.01;
/** The best action at the asked square beats every other action by at least this. */
export const MARGIN = 0.005;

/** Grid world numbers a problem draws from (the slides' −0.04, γ = 1, 0.8 most often). */
const STEP_REWARDS = [-0.04, -0.04, -0.04, -0.1, -0.2];
const GAMMAS = [1, 1, 1, 0.9];
const FORWARDS = [0.8, 0.8, 0.8, 0.8, 0.9, 0.7];
/** Sweeps already done; 20 is slide 21's last grid (V* to three decimals). */
const GRID_SWEEPS = [0, 1, 1, 2, 2, 3, 3, 4, 5, 20];
/** Sizes of the other layouts: columns × rows. */
const LAYOUTS: readonly [number, number][] = [
	[4, 3],
	[3, 3]
];

/** Corridor goal value and γ pairs whose values up to sweep 4 need at most three decimals. */
const CORRIDOR_NUMBERS: readonly [number, number][] = [
	[10, 0.9],
	[10, 0.9],
	[10, 0.5],
	[10, 0.8],
	[20, 0.9],
	[20, 0.8],
	[20, 0.5],
	[8, 0.5]
];
const CORRIDOR_REWARDS = [0, 0, -1];

interface Common {
	seed: number;
	/** The values given are after k sweeps. */
	k: number;
	/** V_k for every state (exits at their value), as given on the page. */
	values: number[];
	/** The state to back up. */
	state: number;
	/** The backup of `state` from `values`: every action's expected value, the best, V_k+1. */
	backup: StateBackup;
	tolerance: number;
}

export interface GridViDrill extends Common {
	kind: 'grid';
	mdp: GridMdp;
	settings: GridSettings;
	/** The world as grid text (for a link to the MDP tool). */
	text: string;
	/** The 4×3 world of the slides. */
	slideWorld: boolean;
	/** The 4×3 world with the slides' numbers after 1, 2, 3, 5 or 20 sweeps: slide 21's values. */
	slideSweep: boolean;
	/** V_k+1(s) from the unrounded values (what the MDP tool shows). */
	exact: number;
}

export interface CorridorViDrill extends Common {
	kind: 'corridor';
	mdp: Mdp;
	spec: CorridorSpec;
	/** The ordinary squares, in order (the table's columns). */
	squares: number[];
	/** Rows of the sweep table: sweeps 0 … k, values of the ordinary squares. */
	rows: number[][];
	/** Backups of every ordinary square from V_k: the row for sweep k + 1. */
	next: StateBackup[];
}

export type ViDrill = GridViDrill | CorridorViDrill;

type Random = () => number;
const pick = <T>(rand: Random, list: readonly T[]): T => list[Math.floor(rand() * list.length)];

function shuffled<T>(rand: Random, list: readonly T[]): T[] {
	const out = [...list];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

const round = (v: number, digits: number) => Number(v.toFixed(digits));

/** A 3×3 or 4×3 layout with one wall, +1 and −1 at random squares, the start at the bottom left. */
export function randomWorld(rand: Random): GridWorld {
	const [columns, rows] = pick(rand, LAYOUTS);
	const [wall, plus, minus] = shuffled(
		rand,
		Array.from({ length: columns * rows }, (_, i) => i)
	);
	const tokens = Array.from({ length: columns * rows }, (_, i) =>
		i === wall ? '#' : i === plus ? '+1' : i === minus ? '-1' : '.'
	);
	const text = Array.from({ length: rows }, (_, r) =>
		tokens.slice(r * columns, (r + 1) * columns).join(' ')
	).join('\n');
	// Without an S the bottom-left open square is the start (a warning, not an error).
	return parseGridWorld(text).world!;
}

/** Whether the best action beats every other one by at least MARGIN. */
function clearBest(b: StateBackup): boolean {
	const sorted = b.actions.map((a) => a.value).sort((x, y) => y - x);
	return sorted.length > 1 && sorted[0] - sorted[1] >= MARGIN;
}

/** The values after `k` sweeps (the last sweep when the run stops earlier). */
function sweepValues(mdp: Mdp, k: number): number[] {
	const run = valueIteration(mdp, { maxSweeps: Math.max(k, 1) });
	return run.sweeps[Math.min(k, run.sweeps.length - 1)].values;
}

/** The grid problem for a world, its numbers, the sweeps done and the square to back up. */
export function makeGridDrill(
	seed: number,
	world: GridWorld,
	settings: GridSettings,
	k: number,
	state: number
): GridViDrill {
	const mdp = gridMdp(world, settings);
	const exactValues = sweepValues(mdp, k);
	const values = exactValues.map((v, s) => (isExit(mdp, s) ? v : round(v, 3)));
	const slideWorld = formatGridWorld(world) === formatGridWorld(FOUR_BY_THREE);
	const slideNumbers =
		settings.stepReward === FOUR_BY_THREE_SETTINGS.stepReward &&
		settings.gamma === FOUR_BY_THREE_SETTINGS.gamma &&
		settings.forward === FOUR_BY_THREE_SETTINGS.forward;
	return {
		kind: 'grid',
		seed,
		k,
		values,
		state,
		backup: backup(mdp, values, state),
		tolerance: GRID_TOLERANCE,
		mdp,
		settings,
		text: formatGridWorld(world),
		slideWorld,
		slideSweep: slideWorld && slideNumbers && [1, 2, 3, 5, 20].includes(k),
		exact: backup(mdp, exactValues, state).value
	};
}

/** States whose backup from `values` has one clear best action. */
function clearStates(mdp: Mdp, values: readonly number[]): number[] {
	return ordinaryStates(mdp).filter((s) => clearBest(backup(mdp, values, s)));
}

function gridAttempt(seed: number, rand: Random): GridViDrill | null {
	// The first problem is always the slides' 4×3 world with the slides' numbers.
	const world = seed === 1 || rand() < 0.5 ? FOUR_BY_THREE : randomWorld(rand);
	const settings: GridSettings =
		seed === 1 || rand() < 0.5
			? { ...FOUR_BY_THREE_SETTINGS }
			: {
					stepReward: pick(rand, STEP_REWARDS),
					gamma: pick(rand, GAMMAS),
					forward: pick(rand, FORWARDS)
				};
	const k = pick(rand, GRID_SWEEPS);
	const mdp = gridMdp(world, settings);
	const values = sweepValues(mdp, k).map((v, s) => (isExit(mdp, s) ? v : round(v, 3)));
	const candidates = clearStates(mdp, values);
	if (!candidates.length) return null;
	return makeGridDrill(seed, world, settings, k, pick(rand, candidates));
}

/** The corridor problem for a corridor, the sweeps done and the square to back up. */
export function makeCorridorDrill(
	seed: number,
	spec: CorridorSpec,
	k: number,
	state: number
): CorridorViDrill {
	const mdp = corridorMdp(spec);
	const squares = ordinaryStates(mdp);
	const run = valueIteration(mdp, { maxSweeps: k + 1 });
	const sweeps = run.sweeps.slice(0, k + 1);
	const values = sweeps[sweeps.length - 1].values;
	const next = squares.map((s) => backup(mdp, values, s));
	return {
		kind: 'corridor',
		seed,
		k: sweeps.length - 1,
		values,
		state,
		backup: backup(mdp, values, state),
		tolerance: CORRIDOR_TOLERANCE,
		mdp,
		spec,
		squares,
		rows: sweeps.map((sw) => squares.map((s) => sw.values[s])),
		next
	};
}

function corridorAttempt(seed: number, rand: Random): CorridorViDrill | null {
	const [goal, gamma] = pick(rand, CORRIDOR_NUMBERS);
	const spec: CorridorSpec = {
		squares: rand() < 0.7 ? 3 : 4,
		goal,
		gamma,
		stepReward: pick(rand, CORRIDOR_REWARDS)
	};
	const k = Math.floor(rand() * spec.squares);
	const mdp = corridorMdp(spec);
	const candidates = clearStates(mdp, sweepValues(mdp, k));
	if (!candidates.length) return null;
	return makeCorridorDrill(seed, spec, k, pick(rand, candidates));
}

/** A drill for a seed and world: the same seed and world give the same problem. */
export function valueIterationDrill(seed: number, kind: ViKind = 'grid'): ViDrill {
	const rand = seededRandom(seed * 7919 + (kind === 'grid' ? 11 : 23));
	for (let attempt = 0; attempt < 50; attempt++) {
		const d = kind === 'grid' ? gridAttempt(seed, rand) : corridorAttempt(seed, rand);
		if (d) return d;
	}
	// The slide 18 notes' second sweep at (2,3) (0.56); the slide 20 corridor's first sweep
	// at C (0 + 0.9 × 10 = 9).
	return kind === 'grid'
		? makeGridDrill(seed, FOUR_BY_THREE, FOUR_BY_THREE_SETTINGS, 1, 1)
		: makeCorridorDrill(seed, SLIDE_CORRIDOR, 0, 2);
}

/** The best action at the asked square. */
export const bestAction = (d: ViDrill): number => d.backup.best[0];

// ---------------------------------------------------------------------------
// Arithmetic as the slides write it
// ---------------------------------------------------------------------------

const MINUS = '−';
const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';

/** A number without trailing zeros, at most `digits` decimals, with a real minus: 0.8, −0.04. */
export function formatShort(v: number, digits = 5): string {
	const text = String(Number(v.toFixed(digits)));
	if (text === '-0') return '0';
	return text.startsWith('-') ? MINUS + text.slice(1) : text;
}

/** A grid value as slide 21 prints it: three decimals, 0.660, −0.040 (0 as on slide 18). */
export function formatGridValue(v: number): string {
	const text = v.toFixed(3);
	if (Number(text) === 0) return '0';
	return text.startsWith('-') ? MINUS + text.slice(1) : text;
}

/** How a problem writes a value: three decimals in the grid, short in the corridor. */
export function valueText(d: ViDrill, v: number): string {
	return d.kind === 'grid' && v !== 1 && v !== -1 ? formatGridValue(v) : formatShort(v, 4);
}

/** "V₄(3,2)", "V₃(B)": V after k sweeps at a state, as slide 63 writes V_k. */
export function vName(k: number, state: string): string {
	const sub = String(k)
		.split('')
		.map((c) => SUBSCRIPTS[Number(c)])
		.join('');
	return state.startsWith('(') ? `V${sub}${state}` : `V${sub}(${state})`;
}

/** "−0.04 + 0.918", "−0.04 − 1", "0 + 0.9 × 10", "−0.04 + 0.9 × (−0.040)". */
function rewardPlusValue(d: ViDrill, reward: number, next: number): string {
	const r = formatShort(reward, 4);
	if (d.mdp.gamma === 1) {
		const sign = next < 0 ? MINUS : '+';
		return `${r} ${sign} ${valueText(d, Math.abs(next))}`;
	}
	const v = next < 0 ? `(${valueText(d, next)})` : valueText(d, next);
	return `${r} + ${formatShort(d.mdp.gamma, 4)} × ${v}`;
}

export interface ActionWork {
	action: number;
	/** "0.8(−0.04 + 1) + 0.1(−0.04 + 0.918) + 0.1(−0.04 + 0.660)" (slide 22). */
	formula: string;
	/** "0.768 + 0.0878 + 0.062": each outcome's P · (R + γV); empty for a single outcome. */
	terms: string;
	/** The expected value, unrounded (up to five decimals). */
	total: string;
	value: number;
}

/** One action's backup written out as on slides 18 and 22. */
export function actionWork(d: ViDrill, b: ActionBackup): ActionWork {
	const formula = b.terms
		.map((t) =>
			t.outcome.probability === 1
				? rewardPlusValue(d, t.reward, t.next)
				: `${formatShort(t.outcome.probability, 4)}(${rewardPlusValue(d, t.reward, t.next)})`
		)
		.join(' + ');
	const terms =
		b.terms.length < 2
			? ''
			: b.terms
					.map((t, i) => {
						const v = formatShort(Math.abs(t.value));
						if (i === 0) return t.value < 0 ? `${MINUS}${v}` : v;
						return `${t.value < 0 ? MINUS : '+'} ${v}`;
					})
					.join(' ');
	return { action: b.action, formula, terms, total: formatShort(b.value), value: b.value };
}

/** Where each outcome of an action lands, with its value: "0.8 → +1, 0.1 → stay (0.918), …". */
export function outcomesText(d: ViDrill, b: ActionBackup): string {
	return b.terms
		.map((t) => {
			const to = t.outcome.to;
			const exit = d.mdp.exits[to];
			const where =
				exit !== null
					? d.kind === 'grid'
						? exit > 0
							? `+${formatShort(exit)}`
							: formatShort(exit)
						: `Goal (${formatShort(exit)})`
					: `${t.outcome.stay ? 'stay' : d.mdp.states[to]} (${valueText(d, t.next)})`;
			return `${formatShort(t.outcome.probability, 4)} → ${where}`;
		})
		.join(', ');
}

/** "0.8 as intended and 0.1 to each side (at right angles)". */
export function slipText(settings: GridSettings): string {
	return `${formatShort(settings.forward, 4)} as intended and ${formatShort((1 - settings.forward) / 2, 4)} to each side (at right angles)`;
}

/** The grid's accessible name: its size, every square's value, the walls, the asked square. */
export function gridLabel(d: GridViDrill): string {
	const { world } = d.mdp;
	const squares = d.mdp.states.map((name, s) => {
		const exit = d.mdp.exits[s];
		return exit !== null
			? `${name} exit ${exit > 0 ? '+' : ''}${formatShort(exit)}`
			: `${name} ${valueText(d, d.values[s])}`;
	});
	const walls = d.mdp.world.cells.flatMap((c, i) =>
		c.kind === 'wall'
			? [`(${(i % world.columns) + 1},${world.rows - Math.floor(i / world.columns)})`]
			: []
	);
	const wallText = walls.length ? `; wall ${walls.join(', ')}` : '';
	return `${world.columns}×${world.rows} grid world, values after ${d.k} sweep${d.k === 1 ? '' : 's'}: ${squares.join(', ')}${wallText}. ${d.mdp.states[d.state]} is outlined.`;
}

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------

export interface ViAnswer {
	/** The expected value of each action, in the MDP's action order. */
	actions: readonly string[];
	/** Grid: V_k+1(s). */
	value: string;
	/** The greedy action (an action index), or null. */
	action: number | null;
	/** Corridor: the row for sweep k + 1, one field per ordinary square. */
	row: readonly string[];
}

export function blankViAnswer(d: ViDrill): ViAnswer {
	return {
		actions: d.mdp.actions.map(() => ''),
		value: '',
		action: null,
		row: d.kind === 'corridor' ? d.squares.map(() => '') : []
	};
}

export interface ViGrade {
	actions: FieldsGrade;
	/** Grid only (null in the corridor). */
	value: NumberGrade | null;
	action: PartStatus;
	/** Corridor only (null in the grid). */
	row: FieldsGrade | null;
}

export function gradeVi(d: ViDrill, answer: ViAnswer): ViGrade {
	return {
		actions: gradeFields(
			answer.actions,
			d.backup.actions.map((a) => a.value),
			d.tolerance
		),
		value: d.kind === 'grid' ? gradeNumber(answer.value, d.backup.value, d.tolerance) : null,
		action: gradeChoice(answer.action, bestAction(d)),
		row:
			d.kind === 'corridor'
				? gradeFields(
						answer.row,
						d.next.map((b) => b.value),
						d.tolerance
					)
				: null
	};
}

/** One feedback line per part, without giving the answers away. */
export function viFeedback(d: ViDrill, g: ViGrade): FeedbackLine[] {
	const name = d.mdp.states[d.state];
	const lines = [fieldsLine(`Expected values at ${name}`, g.actions, d.mdp.actions.length)];
	if (g.value) lines.push(numberLine(vName(d.k + 1, name), g.value));
	lines.push(line(`Greedy action at ${name}`, g.action));
	if (g.row && d.kind === 'corridor')
		lines.push(fieldsLine(`Row for sweep ${d.k + 1}`, g.row, d.squares.length));
	return lines;
}
