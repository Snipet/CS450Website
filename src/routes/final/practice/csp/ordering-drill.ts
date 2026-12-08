/**
 * Ordering heuristics practice (Constraint Satisfaction Problems, slides
 * 20–25): a partial assignment on a map-coloring CSP (the Australia map of
 * slide 4, or a generated map of grid-cell regions), and the questions
 * SELECT-UNASSIGNED-VARIABLE and ORDER-DOMAIN-VALUES answer next: which
 * variables have the minimum remaining values, which variable the degree
 * heuristic (most constraining variable) picks alone and as MRV's
 * tie-breaker, and the least constraining value order of one variable with
 * the legal values its neighbors keep. Answers come from the engine
 * (`orderingAt`, `lcvOrderAt`), i.e. from the backtracking tool's run.
 *
 * Conventions (the backtracking tool's, stated on the page): no inference, so
 * a variable's legal values are the colors no assigned neighbor has; the
 * degree is the number of unassigned neighbors; ties between variables go to
 * the one listed first; LCV ties go in domain order (red, green, blue).
 * Generated problems avoid ties for the degree heuristic and for LCV; the
 * slide 25 state (seed 1 on the Australia map) keeps its degree tie.
 */
import type { Citation } from '$lib/lectures';
import {
	AUSTRALIA_COLORS,
	AUSTRALIA_TEXT,
	backtrack,
	formatValue,
	lcvOrderAt,
	neighbors,
	orderingAt,
	parseCspText,
	seededRandom,
	solveAll,
	type Csp,
	type OrderingState,
	type PartialAssignment,
	type Value
} from '$lib/theory/csp';
import {
	gradeChoice,
	gradeCount,
	gradeSet,
	setProblems,
	verdict,
	type FeedbackLine,
	type PartStatus,
	type SetGrade
} from './answers';

export type MapSource = 'australia' | 'generated';

type Random = () => number;

const between = (rand: Random, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
const pick = <T>(rand: Random, list: readonly T[]): T => list[Math.floor(rand() * list.length)];

function shuffled<T>(rand: Random, list: readonly T[]): T[] {
	const out = [...list];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

// ---------------------------------------------------------------------------
// Generated maps
// ---------------------------------------------------------------------------

/** A map of regions made of grid cells; regions are named A, B, … in reading order of their first cell. */
export interface GridMap {
	columns: number;
	rows: number;
	/** Region index of each cell, row by row from the top left. */
	cells: number[];
	names: string[];
	/** Where each region's name goes, in cell units (the center of its most central cell). */
	labels: { x: number; y: number }[];
	/** Adjacent regions (sharing a cell side), i < j, sorted. */
	edges: [number, number][];
}

export const MAP_COLUMNS = 6;
export const MAP_ROWS = 4;
const REGION_NAMES = 'ABCDEFGH';

/**
 * Grows `count` regions from random seed cells: each step gives a random
 * unclaimed cell next to a region to that region, so every region is
 * connected. Null when some region ends up with a single cell.
 */
export function randomGridMap(
	rand: Random,
	count: number,
	columns = MAP_COLUMNS,
	rows = MAP_ROWS
): GridMap | null {
	const n = columns * rows;
	const owner = new Array<number>(n).fill(-1);
	shuffled(
		rand,
		Array.from({ length: n }, (_, i) => i)
	)
		.slice(0, count)
		.forEach((cell, r) => (owner[cell] = r));
	const around = (cell: number): number[] => {
		const c = cell % columns;
		const r = Math.floor(cell / columns);
		const out: number[] = [];
		if (r > 0) out.push(cell - columns);
		if (c < columns - 1) out.push(cell + 1);
		if (r < rows - 1) out.push(cell + columns);
		if (c > 0) out.push(cell - 1);
		return out;
	};
	for (let left = n - count; left > 0; left--) {
		const options: [number, number][] = [];
		for (let cell = 0; cell < n; cell++) {
			if (owner[cell] >= 0) continue;
			for (const o of around(cell)) if (owner[o] >= 0) options.push([cell, owner[o]]);
		}
		const [cell, region] = pick(rand, options);
		owner[cell] = region;
	}
	// Rename the regions in reading order of their first cell.
	const order: number[] = [];
	for (const r of owner) if (!order.includes(r)) order.push(r);
	const cells = owner.map((r) => order.indexOf(r));
	const sizes = new Array<number>(count).fill(0);
	for (const r of cells) sizes[r]++;
	if (sizes.some((s) => s < 2)) return null;
	const pairs = new Set<string>();
	for (let cell = 0; cell < n; cell++)
		for (const o of around(cell)) {
			const [a, b] = [cells[cell], cells[o]];
			if (a !== b) pairs.add(`${Math.min(a, b)},${Math.max(a, b)}`);
		}
	const edges = [...pairs]
		.map((p) => p.split(',').map(Number) as [number, number])
		.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
	const labels = Array.from({ length: count }, (_, r) => {
		const mine = cells.flatMap((x, cell) => (x === r ? [cell] : []));
		const center = (cell: number) => ({
			x: (cell % columns) + 0.5,
			y: Math.floor(cell / columns) + 0.5
		});
		const cx = mine.reduce((s, c) => s + center(c).x, 0) / mine.length;
		const cy = mine.reduce((s, c) => s + center(c).y, 0) / mine.length;
		let best = mine[0];
		for (const c of mine) {
			const d = Math.hypot(center(c).x - cx, center(c).y - cy);
			if (d < Math.hypot(center(best).x - cx, center(best).y - cy) - 1e-9) best = c;
		}
		return center(best);
	});
	return {
		columns,
		rows,
		cells,
		names: [...REGION_NAMES.slice(0, count)],
		labels,
		edges
	};
}

/** The map-coloring CSP of a generated map, as CSP text. */
export function gridMapText(map: GridMap): string {
	return [
		'# Map coloring (generated map)',
		`${map.names.join(', ')} in {${AUSTRALIA_COLORS.join(', ')}}`,
		'# Adjacent regions must have different colors',
		...map.edges.map(([a, b]) => `${map.names[a]} != ${map.names[b]}`)
	].join('\n');
}

/**
 * The borders to draw, in cell units: sides between two regions and the
 * outer edge, each as SVG path data.
 */
export function gridMapBorders(map: GridMap): { inner: string; outer: string } {
	const { columns, rows, cells } = map;
	const inner: string[] = [];
	for (let r = 0; r < rows; r++)
		for (let c = 0; c < columns; c++) {
			const here = cells[r * columns + c];
			if (c < columns - 1 && cells[r * columns + c + 1] !== here)
				inner.push(`M${c + 1},${r}V${r + 1}`);
			if (r < rows - 1 && cells[(r + 1) * columns + c] !== here)
				inner.push(`M${c},${r + 1}H${c + 1}`);
		}
	return { inner: inner.join(''), outer: `M0,0H${columns}V${rows}H0Z` };
}

// ---------------------------------------------------------------------------
// Drills
// ---------------------------------------------------------------------------

export interface LcvRow {
	value: Value;
	/** Legal values left in the variable's unassigned neighbors, in all. */
	left: number;
	ruledOut: number;
	/** Per unassigned neighbor: the legal values it keeps and those it loses. */
	neighbors: { variable: number; kept: Value[]; removed: Value[] }[];
}

export interface OrderingDrill {
	seed: number;
	source: MapSource;
	/** CSP text for the backtracking tool. */
	text: string;
	csp: Csp;
	/** The generated map (null for Australia). */
	map: GridMap | null;
	/** The assignments made, in variable order. */
	partial: PartialAssignment;
	/** Values by variable index. */
	values: (Value | undefined)[];
	state: OrderingState;
	/** The unassigned variables, in variable order. */
	unassigned: number[];
	/** The variables with the fewest legal values. */
	mrvSet: number[];
	/** The variable whose values are ordered. */
	lcvVariable: number;
	/** Its legal values in domain order (the fields of the LCV part). */
	lcvValues: Value[];
	/** Its legal values in least-constraining-value order. */
	lcv: LcvRow[];
	/** Its unassigned neighbors with their legal values before it is assigned. */
	lcvNeighbors: { variable: number; legal: Value[] }[];
	/** The slide whose state this is (seed 1 on the Australia map), or null. */
	cite: Citation | null;
}

const AUSTRALIA = parseCspText(AUSTRALIA_TEXT).csp!;

/** Generated problems tried per seed before the last usable one is kept. */
const ATTEMPTS = 400;

/** Assigns `count` random variables (each with a neighbor) random colors consistent with each other. */
function randomPartial(
	rand: Random,
	csp: Csp,
	nb: number[][],
	count: number
): PartialAssignment | null {
	const vars = shuffled(
		rand,
		csp.variables.map((_, i) => i).filter((i) => nb[i].length > 0)
	).slice(0, count);
	const values: (Value | undefined)[] = csp.variables.map(() => undefined);
	for (const v of vars) {
		const used = new Set(nb[v].map((u) => values[u]));
		const free = csp.variables[v].domain.filter((x) => !used.has(x));
		if (!free.length) return null;
		values[v] = pick(rand, free);
	}
	return vars.sort((a, b) => a - b).map((variable) => ({ variable, value: values[variable]! }));
}

function lcvRows(csp: Csp, partial: PartialAssignment, variable: number, state: OrderingState) {
	const ranks = lcvOrderAt(csp, partial, variable)!;
	const lcv: LcvRow[] = ranks
		.filter((r) => r.ruledOut !== null)
		.map((r) => ({
			value: r.value,
			ruledOut: r.ruledOut!,
			left: r.effects.reduce((s, e) => s + e.left, 0),
			neighbors: r.effects.map((e) => ({
				variable: e.variable,
				kept: state.legal[e.variable].filter((x) => !e.removed.includes(x)),
				removed: e.removed
			}))
		}));
	return lcv;
}

/** A variable whose LCV order is decided by distinct counts: ≥ 2 legal values, an unassigned neighbor. */
function lcvCandidates(csp: Csp, partial: PartialAssignment, state: OrderingState): number[] {
	return state.candidates
		.filter((c) => c.legal >= 2 && c.degree >= 1)
		.map((c) => c.variable)
		.filter((v) => {
			const rows = lcvRows(csp, partial, v, state);
			return new Set(rows.map((r) => r.left)).size === rows.length;
		});
}

function build(
	seed: number,
	source: MapSource,
	text: string,
	csp: Csp,
	map: GridMap | null,
	partial: PartialAssignment,
	state: OrderingState,
	lcvVariable: number,
	cite: Citation | null
): OrderingDrill {
	const values: (Value | undefined)[] = csp.variables.map(() => undefined);
	for (const { variable, value } of partial) values[variable] = value;
	const unassigned = state.candidates.map((c) => c.variable);
	const fewest = Math.min(...state.candidates.map((c) => c.legal));
	const nb = neighbors(csp);
	return {
		seed,
		source,
		text,
		csp,
		map,
		partial,
		values,
		state,
		unassigned,
		mrvSet: state.candidates.filter((c) => c.legal === fewest).map((c) => c.variable),
		lcvVariable,
		lcvValues: state.legal[lcvVariable].slice(),
		lcv: lcvRows(csp, partial, lcvVariable, state),
		lcvNeighbors: nb[lcvVariable]
			.filter((u) => values[u] === undefined)
			.map((u) => ({ variable: u, legal: state.legal[u].slice() })),
		cite
	};
}

/** Whether MRV ties (broken by the degree) or is unique, picked at random per seed. */
export function mrvTieForSeed(seed: number): boolean {
	return seededRandom(seed * 53 + 29)() < 0.65;
}

/**
 * A drill for a seed and map: the same seed and map give the same problem.
 * Seed 1 on the Australia map is the state of slide 25 (WA = red, NT = green;
 * LCV for Q).
 */
export function orderingDrill(seed: number, source: MapSource = 'australia'): OrderingDrill {
	const idx = (name: string) => AUSTRALIA.variables.findIndex((v) => v.name === name);
	if (source === 'australia' && seed === 1) {
		const partial = [
			{ variable: idx('WA'), value: 'red' },
			{ variable: idx('NT'), value: 'green' }
		];
		const state = orderingAt(AUSTRALIA, partial)!;
		return build(seed, source, AUSTRALIA_TEXT, AUSTRALIA, null, partial, state, idx('Q'), {
			deck: 'csp',
			slide: 25
		});
	}
	const rand = seededRandom(seed * 7919 + (source === 'australia' ? 20 : 21));
	const tie = mrvTieForSeed(seed);
	let fallback: OrderingDrill | null = null;
	for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
		let csp = AUSTRALIA;
		let text = AUSTRALIA_TEXT;
		let map: GridMap | null = null;
		if (source === 'generated') {
			map = randomGridMap(rand, between(rand, 6, 7));
			if (!map) continue;
			text = gridMapText(map);
			csp = parseCspText(text).csp!;
			if (solveAll(csp, { limit: 1 }).count === 0) continue;
		}
		const nb = neighbors(csp);
		const count = source === 'australia' ? between(rand, 1, 3) : between(rand, 2, 3);
		const partial = randomPartial(rand, csp, nb, count);
		if (!partial) continue;
		const state = orderingAt(csp, partial);
		if (!state || state.candidates.length < 3) continue;
		if (state.candidates.some((c) => c.legal === 0)) continue;
		const choices = lcvCandidates(csp, partial, state);
		if (!choices.length) continue;
		const drill = build(seed, source, text, csp, map, partial, state, pick(rand, choices), null);
		fallback ??= drill;
		const mrvOk = tie
			? drill.mrvSet.length >= 2 && state.mrvDegree.tied.length === 0
			: drill.mrvSet.length === 1;
		if (mrvOk && state.degree.tied.length === 0) return drill;
	}
	return fallback!;
}

/** "WA = red, NT = green". */
export function partialText(drill: Pick<OrderingDrill, 'csp' | 'partial'>): string {
	return drill.partial
		.map((p) => `${drill.csp.variables[p.variable].name} = ${formatValue(p.value)}`)
		.join(', ');
}

export const variableName = (drill: Pick<OrderingDrill, 'csp'>, v: number): string =>
	drill.csp.variables[v].name;

/**
 * The step of the backtracking tool's run (MRV with the degree tie-breaker,
 * LCV, no inference, the drill's assignments made first) at which the next
 * variable is selected: its runs have the same steps up to there.
 */
export function toolStep(drill: Pick<OrderingDrill, 'csp' | 'partial'>): number {
	const run = backtrack(drill.csp, {
		variableOrdering: 'mrv-degree',
		valueOrdering: 'lcv',
		inference: 'none',
		first: drill.partial,
		maxTried: drill.partial.length
	});
	let at = 0;
	run.steps.forEach((s, i) => {
		if (s.kind === 'select') at = i;
	});
	return at;
}

export interface ParsedValues {
	values: Value[];
	/** Tokens that are not legal values of the variable. */
	unknown: string[];
}

/** Reads values typed as names separated by commas, spaces or arrows ("red, blue"), ignoring case. */
export function parseValueOrder(text: string, legal: readonly Value[]): ParsedValues {
	const byText = new Map(legal.map((v) => [formatValue(v).toLowerCase(), v]));
	const values: Value[] = [];
	const unknown: string[] = [];
	for (const token of text.slice(0, 200).split(/[\s,;|→>]+|-+>?/u)) {
		if (!token) continue;
		const v = byText.get(token.toLowerCase());
		if (v !== undefined) values.push(v);
		else unknown.push(token);
	}
	return { values, unknown };
}

export interface OrderingAnswers {
	/** Variables marked as having the fewest legal values. */
	mrv: readonly number[];
	degree: number | null;
	mrvDegree: number | null;
	/** Values left, typed per legal value of the LCV variable (in `lcvValues` order). */
	left: readonly string[];
	order: string;
}

export interface OrderingGrade {
	mrv: SetGrade;
	degree: PartStatus;
	mrvDegree: PartStatus;
	/** Blank while some count is missing (and none is wrong). */
	left: PartStatus;
	/** Counts typed. */
	leftAnswered: number;
	/** Indices (into `lcvValues`) of wrong counts. */
	wrongLeft: number[];
	order: PartStatus;
	/** Tokens of the typed order that are not legal values. */
	unknown: string[];
}

export function gradeOrdering(drill: OrderingDrill, a: OrderingAnswers): OrderingGrade {
	const counts = drill.lcvValues.map((v, i) =>
		gradeCount(a.left[i] ?? '', drill.lcv.find((r) => r.value === v)!.left)
	);
	const answered = counts.filter((s) => s !== 'blank').length;
	const wrongLeft = counts.flatMap((s, i) => (s === 'wrong' ? [i] : []));
	const left: PartStatus = wrongLeft.length
		? 'wrong'
		: answered < counts.length
			? 'blank'
			: 'right';
	const parsed = parseValueOrder(a.order, drill.lcvValues);
	const want = drill.lcv.map((r) => r.value);
	const order: PartStatus =
		!parsed.values.length && !parsed.unknown.length
			? 'blank'
			: !parsed.unknown.length &&
				  parsed.values.length === want.length &&
				  parsed.values.every((v, i) => v === want[i])
				? 'right'
				: 'wrong';
	return {
		mrv: gradeSet(a.mrv, drill.mrvSet),
		degree: gradeChoice(a.degree, drill.state.degree.variable),
		mrvDegree: gradeChoice(a.mrvDegree, drill.state.mrvDegree.variable),
		left,
		leftAnswered: answered,
		wrongLeft,
		order,
		unknown: parsed.unknown
	};
}

/** One line per part, without giving the answers away. */
export function orderingFeedback(drill: OrderingDrill, g: OrderingGrade): FeedbackLine[] {
	const x = variableName(drill, drill.lcvVariable);
	const legal = drill.lcvValues.map(formatValue).join(', ');
	const leftText =
		g.left === 'blank' && g.leftAnswered
			? 'not every value is answered.'
			: verdict(
					g.left,
					`wrong for ${g.wrongLeft.length} of ${drill.lcvValues.length} values (outlined in red).`
				);
	return [
		{
			status: g.mrv.status,
			text: `Fewest legal values (MRV): ${verdict(
				g.mrv.status,
				`wrong (${setProblems(g.mrv, 'variable with the fewest not marked', 'marked variable has more')}).`
			)}`
		},
		{ status: g.degree, text: `Degree heuristic: ${verdict(g.degree)}` },
		{ status: g.mrvDegree, text: `MRV with the degree tie-breaker: ${verdict(g.mrvDegree)}` },
		{ status: g.left, text: `Values left for each value of ${x}: ${leftText}` },
		{
			status: g.order,
			text: `LCV order for ${x}: ${verdict(
				g.order,
				g.unknown.length
					? `wrong: ${g.unknown.join(', ')} ${g.unknown.length === 1 ? 'is' : 'are'} not among ${x}’s legal values (${legal}).`
					: 'wrong.'
			)}`
		}
	];
}
