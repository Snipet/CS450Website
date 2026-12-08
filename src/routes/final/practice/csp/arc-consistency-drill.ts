/**
 * Arc consistency practice in the constraint-network convention (CSPs and
 * Arc Consistency, slides 9–16): a small generated network of 3–5 variables
 * with domains of 2–4 values and binary constraints (≠, <, =), traced with
 * the engine's generalized arc consistency (`gac`). The parts: the domains
 * when arc consistency finishes, the values one arc deletes, the arcs that
 * must be revisited after that deletion, and what the outcome means.
 *
 * Conventions (the arc-consistency tool's defaults, stated on the page):
 * - TDA starts with every arc ⟨X, c⟩ in constraint order, each constraint's
 *   variables in the order written; first in, first out; an arc already on
 *   TDA is not added again; the run does not stop at an empty domain.
 * - The revisit rule is the textbook's c′ ≠ c by default (the other arcs of
 *   the constraint just used are not put back); slide 14 as written puts them
 *   back too. The final domains do not depend on the rule or the order.
 * - The "values deleted" and "arcs to revisit" parts use one arc made
 *   consistent with the starting domains (slide 12), outside the trace.
 */
import {
	gac,
	initialDomains,
	networkArcs,
	graphLayout,
	parseCspText,
	revise,
	revisitArcs,
	seededRandom,
	type Csp,
	type Domains,
	type GacResult,
	type Outcome,
	type PmArc,
	type RevisitRule,
	type Value
} from '$lib/theory/csp';
import { describeGacStep, pmArcText } from '$lib/tools/arc-consistency/describe';
import {
	gradeChoice,
	gradeSet,
	setProblems,
	verdict,
	type FeedbackLine,
	type PartStatus,
	type SetGrade
} from './answers';

/** What a seed asks for: the slide 15 outcome, and for several values left whether a solution exists. */
export type AcKind = 'empty' | 'unique' | 'several-solvable' | 'several-unsolvable';

export const AC_KINDS: readonly AcKind[] = [
	'empty',
	'unique',
	'several-solvable',
	'several-unsolvable'
];

/** Variable names, as in the slide 3 scheduling example. */
export const AC_NAMES = ['A', 'B', 'C', 'D', 'E'] as const;
const VALUES = [1, 2, 3, 4] as const;

/** Arc checks allowed in a drill's trace (c′ ≠ c rule, and slide 14 as written). */
export const MAX_TRACE_CHECKS = 30;
export const MAX_TRACE_CHECKS_ALL = 42;
/** Networks tried per seed before falling back. */
const ATTEMPTS = 800;

export type Relation = '≠' | '<' | '=';

export interface NetworkSpec {
	/** Domains by variable (names AC_NAMES in order), values ascending. */
	domains: number[][];
	/** Binary constraints `a rel b` by variable index, in the order written. */
	constraints: { a: number; b: number; rel: Relation }[];
}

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

/**
 * A connected network of 3–5 variables: a random spanning tree plus up to
 * two more constraints, one per pair. `style` 'different' favours ≠ and
 * two-value domains; 'triangle' plants three variables with the same two
 * values, pairwise ≠, and joins one or two more variables to them with < or =
 * (both can leave several values in every domain and no solution: slide
 * 15's third case, and the limit of arc consistency).
 */
export function randomNetwork(
	rand: Random,
	style: 'mixed' | 'different' | 'triangle' = 'mixed'
): NetworkSpec {
	if (style === 'triangle') return triangleNetwork(rand);
	// Three variables fit every drawing, so fewer of them are drawn to begin with.
	const n = pick(rand, [3, 4, 4, 5, 5]);
	const sizes = style === 'different' ? [2, 2, 2, 3] : [2, 3, 3, 4];
	const pool = style === 'different' ? [1, 2, 3] : [...VALUES];
	const domains = Array.from({ length: n }, () =>
		shuffled(rand, pool)
			.slice(0, Math.min(pool.length, pick(rand, sizes)))
			.sort((x, y) => x - y)
	);
	const pairs = new Set<string>();
	const edges: [number, number][] = [];
	const order = shuffled(
		rand,
		Array.from({ length: n }, (_, i) => i)
	);
	for (let k = 1; k < n; k++) {
		const a = order[k];
		const b = order[Math.floor(rand() * k)];
		edges.push([Math.min(a, b), Math.max(a, b)]);
		pairs.add(`${Math.min(a, b)},${Math.max(a, b)}`);
	}
	const open: [number, number][] = [];
	for (let a = 0; a < n; a++)
		for (let b = a + 1; b < n; b++) if (!pairs.has(`${a},${b}`)) open.push([a, b]);
	const extra = Math.min(open.length, between(rand, 0, 2));
	edges.push(...shuffled(rand, open).slice(0, extra));
	const weights: [Relation, number][] =
		style === 'different'
			? [
					['≠', 0.85],
					['<', 0.15]
				]
			: [
					['<', 0.45],
					['≠', 0.35],
					['=', 0.2]
				];
	return {
		domains,
		constraints: sortConstraints(
			edges.map(([a, b]) => relate(rand, a, b, pickRelation(rand, weights)))
		)
	};
}

function pickRelation(rand: Random, weights: readonly [Relation, number][]): Relation {
	let r = rand();
	for (const [w, p] of weights) {
		if (r < p) return w;
		r -= p;
	}
	return weights[weights.length - 1][0];
}

/** "<" goes either way; "≠" and "=" are written with the first-listed variable first. */
function relate(
	rand: Random,
	a: number,
	b: number,
	rel: Relation
): NetworkSpec['constraints'][number] {
	const [lo, hi] = [Math.min(a, b), Math.max(a, b)];
	return rel === '<' && rand() < 0.5 ? { a: hi, b: lo, rel } : { a: lo, b: hi, rel };
}

/** Constraints in the order of their variables (first-listed pairs first). */
function sortConstraints(list: NetworkSpec['constraints']): NetworkSpec['constraints'] {
	const key = (c: NetworkSpec['constraints'][number]) => [Math.min(c.a, c.b), Math.max(c.a, c.b)];
	return list.sort((p, q) => {
		const [a, b] = key(p);
		const [c, d] = key(q);
		return a - c || b - d;
	});
}

function triangleNetwork(rand: Random): NetworkSpec {
	const n = between(rand, 4, 5);
	const vars = shuffled(
		rand,
		Array.from({ length: n }, (_, i) => i)
	);
	const tri = vars.slice(0, 3);
	const [p, q] = pick(rand, [
		[1, 2],
		[2, 3],
		[3, 4],
		[1, 3],
		[2, 4]
	]);
	const domains: number[][] = Array.from({ length: n }, () => [p, q]);
	const constraints: NetworkSpec['constraints'] = [
		relate(rand, tri[0], tri[1], '≠'),
		relate(rand, tri[0], tri[2], '≠'),
		relate(rand, tri[1], tri[2], '≠')
	];
	for (const v of vars.slice(3)) {
		// Two links to the triangle each, so the variable is on two constraints (a question arc
		// can start there), both of the same kind, so both triangle values keep a support.
		const options: ('above' | 'below' | 'equal')[] = ['equal'];
		if (q < 4) options.push('above', 'above');
		if (p > 1) options.push('below', 'below');
		const how = pick(rand, options);
		const need = new Set<number>(
			how === 'equal'
				? [p, q]
				: how === 'above'
					? [between(rand, q + 1, 4)]
					: [between(rand, 1, p - 1)]
		);
		for (const u of shuffled(rand, tri).slice(0, 2)) {
			if (how === 'equal') constraints.push({ a: Math.min(u, v), b: Math.max(u, v), rel: '=' });
			else if (how === 'above') constraints.push({ a: u, b: v, rel: '<' });
			else constraints.push({ a: v, b: u, rel: '<' });
		}
		const size = Math.max(need.size, between(rand, 3, 4));
		const extra = shuffled(
			rand,
			VALUES.filter((x) => !need.has(x))
		);
		domains[v] = [...need, ...extra.slice(0, size - need.size)].sort((x, y) => x - y);
	}
	return { domains, constraints: sortConstraints(constraints) };
}

/** The network as CSP text (the arc-consistency tool's format). */
export function networkText(spec: NetworkSpec): string {
	const lines = ['# Constraint network (generated)'];
	spec.domains.forEach((d, i) => lines.push(`${AC_NAMES[i]} in {${d.join(', ')}}`));
	const ascii: Record<Relation, string> = { '≠': '!=', '<': '<', '=': '=' };
	for (const c of spec.constraints) lines.push(`${AC_NAMES[c.a]} ${ascii[c.rel]} ${AC_NAMES[c.b]}`);
	return lines.join('\n');
}

type Point = { x: number; y: number };

/** Distance between the closest variables of the drawing (drawing units). */
export const DIAGRAM_SPACING = 190;
/** The largest variable oval ({1,2,3,4}) and constraint box ("A < B") the drawing has, in drawing units. */
export const DIAGRAM_OVAL = { w: 108, h: 46 };
export const DIAGRAM_BOX = { w: 60, h: 30 };
/** Where a constraint's box may sit along the line between its variables (0 and 1 are the variables). */
const ALONG = [0.5, 0.42, 0.58, 0.34, 0.66];

/** Gap between two boxes given by centers and half sizes (negative when they overlap). */
function gap(p: Point, a: { w: number; h: number }, q: Point, b: { w: number; h: number }): number {
	return Math.max(Math.abs(p.x - q.x) - (a.w + b.w) / 2, Math.abs(p.y - q.y) - (a.h + b.h) / 2);
}

export interface DiagramLayout {
	/** Variable ovals, by variable index. */
	variables: Point[];
	/** Constraint boxes, by constraint id. */
	constraints: Point[];
}

/**
 * Where the drill draws its network (slides 9–10 style): the variables on a
 * circle (the engine's `graphLayout`, given neutral names so that five
 * variables called A–E are not put at the slide 10 positions, which are
 * spread out for that slide's nine constraints), and each constraint's box on
 * the line between its two variables: at the middle, or moved along the line
 * to keep clear of the boxes placed before it and of the ovals.
 */
export function diagramLayout(csp: Csp): DiagramLayout {
	const neutral: Csp = {
		variables: csp.variables.map((v, i) => ({ ...v, name: `#${i}` })),
		constraints: csp.constraints
	};
	const variables = graphLayout(neutral, DIAGRAM_SPACING);
	const placed: Point[] = [];
	const constraints = csp.constraints.map((c) => {
		const [p, q] = [variables[c.scope[0]], variables[c.scope[c.scope.length - 1]]];
		let best: Point = p;
		let bestGap = -Infinity;
		for (const t of ALONG) {
			const at = { x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) };
			const clear = Math.min(
				...placed.map((o) => gap(at, DIAGRAM_BOX, o, DIAGRAM_BOX)),
				...variables.map((v) => gap(at, DIAGRAM_BOX, v, DIAGRAM_OVAL))
			);
			if (clear > bestGap + 1e-9) {
				best = at;
				bestGap = clear;
			}
		}
		placed.push(best);
		return best;
	});
	return { variables, constraints };
}

/**
 * Whether the drawing (diagramLayout) keeps its nodes apart: no box overlaps
 * another box or an oval, and no line from a variable to a constraint's box
 * runs through an oval or a box it does not join.
 */
export function drawable(csp: Csp): boolean {
	const { variables, constraints } = diagramLayout(csp);
	const MARGIN = 6;
	for (let i = 0; i < constraints.length; i++) {
		for (let j = i + 1; j < constraints.length; j++)
			if (gap(constraints[i], DIAGRAM_BOX, constraints[j], DIAGRAM_BOX) < MARGIN) return false;
		for (const v of variables)
			if (gap(constraints[i], DIAGRAM_BOX, v, DIAGRAM_OVAL) < MARGIN) return false;
	}
	const inside = (pt: Point, c: Point, size: { w: number; h: number }) =>
		Math.abs(pt.x - c.x) < size.w / 2 + 2 && Math.abs(pt.y - c.y) < size.h / 2 + 2;
	for (const c of csp.constraints)
		for (const v of c.scope) {
			const p = variables[v];
			const q = constraints[c.id];
			for (let k = 1; k < 24; k++) {
				const pt = { x: p.x + ((q.x - p.x) * k) / 24, y: p.y + ((q.y - p.y) * k) / 24 };
				if (variables.some((w, i) => i !== v && inside(pt, w, DIAGRAM_OVAL))) return false;
				if (constraints.some((o, id) => id !== c.id && inside(pt, o, DIAGRAM_BOX))) return false;
			}
		}
	return true;
}

export interface AcDrill {
	seed: number;
	kind: AcKind;
	revisit: RevisitRule;
	/** CSP text for the arc-consistency tool. */
	text: string;
	csp: Csp;
	/** Starting domains. */
	start: Domains;
	/** The trace (generalized arc consistency with `revisit`). */
	run: GacResult;
	/** Domains when TDA is empty. */
	final: Domains;
	outcome: Outcome;
	/** Solutions found by domain splitting (slide 16). */
	solutions: Value[][];
	/** The arc of the "values deleted" and "revisit" parts, and what it does to the starting domains. */
	arc: PmArc;
	arcRemoved: Value[];
	arcKept: { value: Value; support: Value[] }[];
	/** Arcs to revisit after the arc's deletion, under `revisit`. */
	revisitArcs: PmArc[];
	/** Every arc of the network in TDA's starting order (the choices for the revisit part). */
	arcs: PmArc[];
}

/**
 * The kind a seed asks for, picked at random so the next one cannot be
 * predicted; the first problem ends with a unique solution (as the slide 10
 * network does).
 */
export function acKindForSeed(seed: number): AcKind {
	if (seed === 1) return 'unique';
	const r = seededRandom(seed * 31 + 11)();
	return r < 0.3
		? 'unique'
		: r < 0.6
			? 'several-solvable'
			: r < 0.8
				? 'empty'
				: 'several-unsolvable';
}

/** Arcs ⟨X, c⟩ that delete some (not all) values of X from the starting domains, X on two constraints or more. */
function questionArcs(csp: Csp, start: Domains): PmArc[] {
	return networkArcs(csp).filter((a) => {
		const c = csp.constraints[a.constraint];
		const r = revise(c, c.scope.indexOf(a.variable), start);
		const on = csp.constraints.filter((k) => k.scope.includes(a.variable)).length;
		return r.removed.length > 0 && r.kept.length > 0 && on >= 2;
	});
}

interface Candidate {
	text: string;
	csp: Csp;
	run: GacResult;
	arcs: PmArc[];
	kind: AcKind;
}

function evaluate(spec: NetworkSpec): Candidate | null {
	const text = networkText(spec);
	const csp = parseCspText(text).csp;
	if (!csp) return null;
	const start = initialDomains(csp);
	const run = gac(csp, { revisit: 'other' });
	const runAll = gac(csp, { revisit: 'all' });
	if (run.limited || run.checks > MAX_TRACE_CHECKS || runAll.checks > MAX_TRACE_CHECKS_ALL)
		return null;
	const deleting = run.steps.filter((s) => s.kind === 'arc' && s.removed.length > 0).length;
	if (deleting < 2) return null;
	const arcs = questionArcs(csp, start);
	if (!arcs.length || !drawable(csp)) return null;
	let kind: AcKind;
	if (run.outcome === 'empty') kind = 'empty';
	else if (run.outcome === 'unique') kind = 'unique';
	else {
		const split = gac(csp, { split: true });
		if (split.limited) return null;
		kind = split.solutions.length ? 'several-solvable' : 'several-unsolvable';
	}
	return { text, csp, run, arcs, kind };
}

/**
 * A drill for a seed: a network whose arc consistency outcome is the seed's
 * kind, traced with the revisit rule given. The same seed gives the same
 * network under both rules.
 */
export function acDrill(
	seed: number,
	revisit: RevisitRule = 'other',
	kind: AcKind = acKindForSeed(seed)
): AcDrill {
	const rand = seededRandom(seed * 7919 + 450);
	let found: Candidate | null = null;
	let fallback: Candidate | null = null;
	for (let attempt = 0; attempt < ATTEMPTS && !found; attempt++) {
		const style =
			kind !== 'several-unsolvable' ? 'mixed' : attempt % 2 === 0 ? 'triangle' : 'different';
		const c = evaluate(randomNetwork(rand, style));
		if (!c) continue;
		if (c.kind === kind) found = c;
		else fallback ??= c;
	}
	const chosen = found ?? fallback!;
	const { csp } = chosen;
	const start = initialDomains(csp);
	const run = revisit === 'other' ? chosen.run : gac(csp, { revisit });
	const arc = pick(rand, chosen.arcs);
	const c = csp.constraints[arc.constraint];
	const r = revise(c, c.scope.indexOf(arc.variable), start);
	const solutions = run.outcome === 'several' ? gac(csp, { split: true }).solutions : [];
	return {
		seed,
		kind: chosen.kind,
		revisit,
		text: chosen.text,
		csp,
		start,
		run,
		final: run.domains,
		outcome: run.outcome,
		solutions: run.outcome === 'unique' ? [run.domains.map((d) => d[0])] : solutions,
		arc,
		arcRemoved: r.removed,
		arcKept: r.kept,
		revisitArcs: revisitArcs(csp, arc.variable, arc.constraint, revisit),
		arcs: networkArcs(csp)
	};
}

/** A key for an arc ⟨X, c⟩ (for sets of marked arcs). */
export const arcKey = (a: PmArc): string => `${a.variable}:${a.constraint}`;

/** "⟨C, C < D⟩". */
export const arcLabel = (drill: Pick<AcDrill, 'csp'>, a: PmArc): string => pmArcText(drill.csp, a);

export interface AcAnswers {
	/** Per variable: the starting values marked as deleted when arc consistency finishes. */
	deleted: readonly (readonly Value[])[];
	/** Values the question arc deletes. */
	arcDeleted: readonly Value[];
	/** Arc keys marked to revisit. */
	revisit: readonly string[];
	outcome: Outcome | null;
}

export interface AcGrade {
	/** Final domains: blank when nothing is marked deleted. */
	domains: PartStatus;
	/** Variables whose domain is wrong. */
	wrongVariables: number[];
	arc: SetGrade;
	revisit: SetGrade;
	outcome: PartStatus;
}

export function gradeAc(drill: AcDrill, a: AcAnswers): AcGrade {
	const anyDeleted = a.deleted.some((d) => d.length > 0);
	const wrongVariables = drill.start.flatMap((start, v) => {
		const kept = start.filter((x) => !(a.deleted[v] ?? []).includes(x));
		const want = drill.final[v];
		const same = kept.length === want.length && kept.every((x) => want.includes(x));
		return same ? [] : [v];
	});
	return {
		domains: !anyDeleted ? 'blank' : wrongVariables.length ? 'wrong' : 'right',
		wrongVariables: anyDeleted ? wrongVariables : [],
		arc: gradeSet(a.arcDeleted, drill.arcRemoved),
		revisit: gradeSet(a.revisit, drill.revisitArcs.map(arcKey)),
		outcome: gradeChoice(a.outcome, drill.outcome)
	};
}

/** One line per part, without giving the answers away. */
export function acFeedback(drill: AcDrill, g: AcGrade): FeedbackLine[] {
	const n = g.wrongVariables.length;
	const arc = arcLabel(drill, drill.arc);
	return [
		{
			status: g.domains,
			text: `Final domains: ${verdict(
				g.domains,
				`${n} of ${drill.start.length} wrong (outlined in red).`
			)}${g.domains === 'blank' ? ' Press the values arc consistency deletes.' : ''}`
		},
		{
			status: g.arc.status,
			text: `Values ${arc} deletes: ${verdict(
				g.arc.status,
				`wrong (${setProblems(g.arc, 'deleted value not marked', 'marked value keeps a support')}).`
			)}`
		},
		{
			status: g.revisit.status,
			text: `Arcs to revisit: ${verdict(
				g.revisit.status,
				`wrong (${setProblems(g.revisit, 'arc missing', 'arc that does not need revisiting')}).`
			)}`
		},
		{ status: g.outcome, text: `Outcome: ${verdict(g.outcome)}` }
	];
}

export interface TraceRow {
	/** Arc checks are numbered 1, 2, …; other rows have null. */
	check: number | null;
	text: string;
	/** TDA after the row, first arc first. */
	todo: string[];
	/** The row deletes values. */
	removes: boolean;
}

/** The whole trace as sentences (the arc-consistency tool's), with TDA after each row. */
export function traceRows(drill: AcDrill): TraceRow[] {
	const { run, csp } = drill;
	const rows: TraceRow[] = [];
	let check = 0;
	run.steps.forEach((s, i) => {
		if (s.kind === 'end') return;
		rows.push({
			check: s.kind === 'arc' ? ++check : null,
			text: describeGacStep(run, i),
			todo: s.todo.map((a) => pmArcText(csp, a)),
			removes: s.kind === 'arc' && s.removed.length > 0
		});
	});
	return rows;
}

/** The values each variable lost, by variable. */
export function removedValues(drill: AcDrill): Value[][] {
	return drill.start.map((d, v) => d.filter((x) => !drill.final[v].includes(x)));
}

/** "A = 1, B = 2, C = 3". */
export function solutionText(drill: Pick<AcDrill, 'csp'>, values: readonly Value[]): string {
	return drill.csp.variables.map((v, i) => `${v.name} = ${values[i]}`).join(', ');
}
