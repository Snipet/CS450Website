/**
 * What the Bayesian network tool shows: tab choices made consistent with the
 * network, the formulas of slides 9–20 in the slides' notation, the steps of
 * inference by enumeration and of construction from an ordering, and which
 * CPT rows a factor uses.
 */
import {
	cptEntryText,
	cptNumber,
	cptRow,
	formatSignificant,
	isQuantified,
	jointProbability,
	nodeOf,
	topologicalOrder,
	valueText,
	variableText,
	type BayesNet,
	type Construction,
	type Enumeration,
	type JointFactor,
	type NetworkPath,
	type PathTriple
} from '$lib/theory/probability';
import type { BayesNetScenario, NetTab } from './state';

/** Probabilities with three significant digits (6.64 × 10⁻⁵ for tiny ones). */
export const fmt = (x: number): string => formatSignificant(x, 3);

const names = (net: BayesNet) => net.nodes.map((n) => n.name);
const inNodeOrder = (net: BayesNet, list: readonly string[]) =>
	names(net).filter((n) => list.includes(n));
const ordered = (net: BayesNet, values: Readonly<Record<string, boolean>>, skip?: string) => {
	const out: Record<string, boolean> = {};
	for (const n of names(net)) if (n !== skip && typeof values[n] === 'boolean') out[n] = values[n];
	return out;
};

/**
 * The tab to show: the joint and inference tabs need a CPT for every node,
 * so a structure-only network opens on the independence tab instead.
 */
export function usableTab(net: BayesNet, tab: NetTab): NetTab {
	return (tab === 'joint' || tab === 'inference') && !isQuantified(net) ? 'independence' : tab;
}

/** The scenario's choices restricted to the network, defaults filled in, lists in node order. */
export function normalizeNetChoices(net: BayesNet, s: BayesNetScenario): BayesNetScenario {
	const all = names(net);
	let xs = inNodeOrder(net, s.xs);
	if (!xs.length) xs = [all[0]];
	let ys = inNodeOrder(net, s.ys).filter((n) => !xs.includes(n));
	if (!ys.length) {
		const last = [...all].reverse().find((n) => !xs.includes(n));
		ys = last ? [last] : [];
	}
	const given = inNodeOrder(net, s.given).filter((n) => !xs.includes(n) && !ys.includes(n));
	const assignment: Record<string, boolean> = {};
	for (const n of all) assignment[n] = s.assignment[n] ?? true;
	let evidence = ordered(net, s.evidence);
	let query = all.includes(s.query) ? s.query : '';
	if (query) evidence = ordered(net, evidence, query);
	if (!query) query = all.find((n) => !(n in evidence)) ?? all[0];
	evidence = ordered(net, evidence, query);
	const ordering =
		s.ordering.length === all.length && all.every((n) => s.ordering.includes(n))
			? [...s.ordering]
			: topologicalOrder(net);
	return {
		network: s.network,
		tab: s.tab,
		xs,
		ys,
		given,
		assignment,
		query,
		evidence,
		ordering
	};
}

// ---------------------------------------------------------------------------
// Notation
// ---------------------------------------------------------------------------

/** "P(a | ¬b, ¬e)" for a factor of the chain rule (slide 20). */
export function factorText(net: BayesNet, f: JointFactor): string {
	const node = nodeOf(net, f.node)!;
	const v = valueText(node, f.value);
	if (!f.parents.length) return `P(${v})`;
	const ps = f.parents.map((p, i) => valueText(nodeOf(net, p)!, f.parentValues[i]));
	return `P(${v} | ${ps.join(', ')})`;
}

/** Values of nodes in the slides' notation: "¬b, ¬e, a, j, m". */
export function valuesText(net: BayesNet, values: Readonly<Record<string, boolean>>): string {
	return names(net)
		.filter((n) => typeof values[n] === 'boolean')
		.map((n) => valueText(nodeOf(net, n)!, values[n]))
		.join(', ');
}

/** "P(B | j, m)" for an inference query. */
export function queryText(
	net: BayesNet,
	query: string,
	evidence: Readonly<Record<string, boolean>>
): string {
	const q = variableText(nodeOf(net, query)!);
	const e = valuesText(net, evidence);
	return e ? `P(${q} | ${e})` : `P(${q})`;
}

/**
 * The CPT number a factor uses: the entry as typed for P(x = true | …)
 * (".90" as on slide 19), its complement for P(x = false | …) (".999").
 */
export function factorNumber(net: BayesNet, f: JointFactor): string {
	const node = nodeOf(net, f.node);
	return node && f.value ? cptEntryText(node, cptRow(f.parentValues)) : cptNumber(f.p);
}

/** The factors and their CPT numbers for a full assignment, and the product. */
export function jointView(net: BayesNet, assignment: Readonly<Record<string, boolean>>) {
	const { factors, product } = jointProbability(net, assignment);
	return {
		factors,
		product,
		/** "P(¬b) P(¬e) P(a | ¬b, ¬e) P(j | a) P(m | a)". */
		symbolic: factors.map((f) => factorText(net, f)).join(' '),
		/** ".999 × .998 × .001 × .90 × .70". */
		numeric: factors.map((f) => factorNumber(net, f)).join(' × ')
	};
}

/** For each node, the CPT row a factor list uses (marks the CPT tables). */
export function usedRows(
	factors: readonly JointFactor[]
): Map<string, { row: number; value: boolean }> {
	return new Map(factors.map((f) => [f.node, { row: cptRow(f.parentValues), value: f.value }]));
}

/** Names in the slides' sentences: "John and Mary", "Burglary, Earthquake and Alarm". */
export function listText(items: readonly string[]): string {
	if (items.length <= 1) return items[0] ?? '';
	return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** The question in the slides' words. */
export function questionText(
	xs: readonly string[],
	ys: readonly string[],
	given: readonly string[]
): string {
	if (!given.length) return `Are ${listText(xs)} and ${listText(ys)} independent?`;
	return `${xs.length > 1 ? 'Are' : 'Is'} ${listText(xs)} conditionally independent of ${listText(ys)} given ${listText(given)}?`;
}

/** The equation the slides write: "P(JohnCalls | Alarm, Burglary) = P(JohnCalls | Alarm)". */
export function equationText(
	xs: readonly string[],
	ys: readonly string[],
	given: readonly string[],
	independent: boolean
): string {
	const x = xs.join(', ');
	const left = [...given, ...ys].join(', ');
	const right = given.length ? `P(${x} | ${given.join(', ')})` : `P(${x})`;
	return `P(${x} | ${left}) ${independent ? '=' : '!='} ${right}`;
}

const PATTERN_NAME: Record<PathTriple['pattern'], string> = {
	chain: 'causal chain',
	'common-cause': 'common cause',
	'common-effect': 'common effect'
};

/** Why a triple is blocked or active: "Alarm: common effect, observed: active". */
export function tripleText(t: PathTriple): string {
	const what = PATTERN_NAME[t.pattern];
	if (t.pattern === 'common-effect') {
		if (t.observed) return `${t.node}: ${what}, observed: active`;
		if (t.observedDescendant)
			return `${t.node}: ${what}; its descendant ${t.observedDescendant} is observed: active`;
		return `${t.node}: ${what}, not observed: blocked`;
	}
	return `${t.node}: ${what}, ${t.observed ? 'observed: blocked' : 'not observed: active'}`;
}

// ---------------------------------------------------------------------------
// Inference by enumeration: one step per term, then the sums, then normalize
// ---------------------------------------------------------------------------

export type InferenceStep =
	{ kind: 'term'; term: number } | { kind: 'sum'; value: boolean } | { kind: 'normalize' };

export function inferenceSteps(e: Enumeration): InferenceStep[] {
	const half = e.terms.length / 2;
	const out: InferenceStep[] = [];
	for (let i = 0; i < half; i++) out.push({ kind: 'term', term: i });
	out.push({ kind: 'sum', value: true });
	for (let i = half; i < e.terms.length; i++) out.push({ kind: 'term', term: i });
	out.push({ kind: 'sum', value: false });
	out.push({ kind: 'normalize' });
	return out;
}

/** The full assignment of a term (query, evidence and hidden values). */
export function termAssignment(e: Enumeration, term: number): Record<string, boolean> {
	const t = e.terms[term];
	const a: Record<string, boolean> = { ...e.evidence, [e.query]: t.queryValue };
	e.hidden.forEach((h, i) => (a[h] = t.hiddenValues[i]));
	return a;
}

// ---------------------------------------------------------------------------
// Construction from an ordering: "add Xi", then "select its parents"
// ---------------------------------------------------------------------------

export interface ConstructionStepView {
	/** Index into construction.steps. */
	index: number;
	kind: 'add' | 'arcs';
}

export const constructionSteps = (c: Construction): ConstructionStepView[] =>
	c.steps.flatMap((_, index) => [
		{ index, kind: 'add' as const },
		{ index, kind: 'arcs' as const }
	]);

/** Nodes and arcs of the network under construction after `step`. */
export function constructionAt(c: Construction, step: number) {
	const views = constructionSteps(c);
	const v = views[Math.min(step, views.length - 1)];
	const added = new Set(c.ordering.slice(0, v.index + 1));
	const arcsFor = new Set(c.ordering.slice(0, v.kind === 'arcs' ? v.index + 1 : v.index));
	const total = c.steps.slice(0, arcsFor.size).reduce((n, s) => n + s.numbers, 0);
	return { view: v, added, arcsFor, total };
}

/**
 * Positions for a network built from an ordering: the reference network's
 * when the structure is the same, the slide 32 drawing for the M, J, A, B, E
 * network, otherwise null (the layered layout).
 */
export function knownPositions(
	built: BayesNet,
	reference: BayesNet,
	others: readonly BayesNet[]
): Map<string, { x: number; y: number }> | null {
	const sameStructure = (a: BayesNet, b: BayesNet) =>
		a.nodes.length === b.nodes.length &&
		a.nodes.every((n) => {
			const m = nodeOf(b, n.name);
			return (
				m && m.parents.length === n.parents.length && n.parents.every((p) => m.parents.includes(p))
			);
		});
	for (const candidate of [reference, ...others])
		if (candidate.nodes.every((n) => n.at) && sameStructure(built, candidate))
			return new Map(candidate.nodes.map((n) => [n.name, { ...n.at! }]));
	return null;
}

/** The arcs of a path ("Burglary→Alarm"), marked active or blocked with the path. */
export function pathArcs(path: NetworkPath | null): Map<string, 'active' | 'blocked'> {
	const m = new Map<string, 'active' | 'blocked'>();
	if (!path) return m;
	for (let i = 0; i + 1 < path.nodes.length; i++) {
		const [a, b] = path.forward[i]
			? [path.nodes[i], path.nodes[i + 1]]
			: [path.nodes[i + 1], path.nodes[i]];
		m.set(`${a}→${b}`, path.active ? 'active' : 'blocked');
	}
	return m;
}
