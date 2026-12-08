/**
 * What the arc-consistency tool shows at a step: the domains with the values
 * the step deletes, the supports found, the pseudocode lines, and the split
 * tree of domain splitting.
 */
import {
	ac3,
	formatDomain,
	formatValue,
	gac,
	parseArcList,
	type Ac3Result,
	type Ac3Step,
	type Csp,
	type GacResult,
	type GacStep,
	type RevisitRule,
	type Value
} from '$lib/theory/csp';
import type { Diagnostic } from '$lib/theory/diagnostics';
import type { DomainRow } from '$lib/tools/csp/view';
import type { ArcScenario } from './state';

export type ArcRun =
	{ kind: 'gac'; run: GacResult } | { kind: 'ac3'; run: Ac3Result; script: boolean };

/** Runs the chosen algorithm; problems in the arc list (and n-ary constraints for AC-3) are diagnostics. */
export function runArc(csp: Csp, s: ArcScenario): { arc: ArcRun; diagnostics: Diagnostic[] } {
	if (s.algorithm === 'gac')
		return {
			arc: {
				kind: 'gac',
				run: gac(csp, {
					revisit: s.revisit,
					split: s.split,
					restart: s.restart,
					stopOnEmpty: s.stopOnEmpty
				})
			},
			diagnostics: []
		};
	const list = s.arcs.trim() ? parseArcList(csp, s.arcs) : { arcs: [], diagnostics: [] };
	const script = !!s.arcs.trim() && !list.diagnostics.length && list.arcs.length > 0;
	const run = ac3(csp, {
		script: script ? list.arcs : undefined,
		excludeSource: s.excludeSource,
		stopOnEmpty: s.stopOnEmpty
	});
	return {
		arc: { kind: 'ac3', run, script },
		diagnostics: [...list.diagnostics, ...run.diagnostics]
	};
}

export type AnyStep = GacStep | Ac3Step;

export function stepsOf(arc: ArcRun): readonly AnyStep[] {
	return arc.run.steps;
}

/** The domains after `step` as one table row, with the values the step deleted struck out. */
export function domainRowAt(arc: ArcRun, step: number): DomainRow {
	const steps = stepsOf(arc);
	const s = steps[Math.max(0, Math.min(step, steps.length - 1))];
	const csp = arc.run.csp;
	const removed = csp.variables.map((_, v): Value[] | undefined => {
		if (s.kind === 'domain') return v === s.variable ? s.removed : undefined;
		if (s.kind === 'arc') return v === s.arc.variable && s.removed.length ? s.removed : undefined;
		if (s.kind === 'revise') return v === s.arc[0] && s.removed.length ? s.removed : undefined;
		return undefined;
	});
	return { label: 'Domains', domains: s.domains, removed, current: true };
}

/** The variable whose values the step checks (and the other end for AC-3). */
export function focusAt(
	arc: ArcRun,
	step: number
): { variable: number | null; other: number | null } {
	const steps = stepsOf(arc);
	const s = steps[Math.max(0, Math.min(step, steps.length - 1))];
	if (s.kind === 'arc') return { variable: s.arc.variable, other: null };
	if (s.kind === 'revise') return { variable: s.arc[0], other: s.arc[1] };
	if (s.kind === 'domain' || s.kind === 'split' || s.kind === 'branch')
		return { variable: s.variable, other: null };
	return { variable: null, other: null };
}

export interface SupportRow {
	value: string;
	/** "D = 2", "B = blue, C = red"; null when the value has no support. */
	support: string | null;
}

/** For an arc step: each value of X and the support found for it (in domain order). */
export function supportRows(arc: ArcRun, step: number): SupportRow[] {
	const steps = stepsOf(arc);
	const s = steps[Math.max(0, Math.min(step, steps.length - 1))];
	const csp = arc.run.csp;
	const before = (v: number) => (step > 0 ? steps[step - 1].domains[v] : csp.variables[v].domain);
	if (s.kind === 'arc') {
		const c = csp.constraints[s.arc.constraint];
		return before(s.arc.variable).map((x) => {
			const k = s.kept.find((r) => r.value === x);
			if (!k) return { value: formatValue(x), support: null };
			const parts = c.scope
				.map((v, i) =>
					v === s.arc.variable ? null : `${csp.variables[v].name} = ${formatValue(k.support[i])}`
				)
				.filter((p): p is string => p !== null);
			return { value: formatValue(x), support: parts.join(', ') };
		});
	}
	if (s.kind === 'revise') {
		const y = csp.variables[s.arc[1]].name;
		return before(s.arc[0]).map((x) => {
			const k = s.kept.find((r) => r.value === x);
			return { value: formatValue(x), support: k ? `${y} = ${formatValue(k.support)}` : null };
		});
	}
	return [];
}

/** The generalized arc consistency procedure (textbook; the slides state its rules). */
export function gacPseudocode(rule: RevisitRule): string[] {
	return [
		'make every variable domain consistent (unary constraints)',
		'TDA := every arc ⟨X, c⟩ of the network',
		'while TDA is not empty',
		'    select and remove the first arc ⟨X, c⟩ from TDA',
		'    ND := {x ∈ dom(X) | some ȳ ∈ dom(Ȳ) satisfies c(x, ȳ)}',
		'    if ND ≠ dom(X)',
		rule === 'other'
			? '        TDA := TDA ∪ {⟨Z, c′⟩ | X ∈ Ȳ of c′, c′ ≠ c}'
			: '        TDA := TDA ∪ {⟨Z, c′⟩ | X ∈ Ȳ of c′}',
		'        dom(X) := ND',
		'outcome: empty domain / single values / several values',
		'several values: split a domain in half, solve each half'
	];
}

/** Lines (1-based) of `gacPseudocode` a step runs. */
export function gacLines(s: GacStep | undefined): number[] {
	if (!s) return [];
	switch (s.kind) {
		case 'domain':
			return [1];
		case 'init':
			return [2];
		case 'arc':
			return s.removed.length ? [4, 5, 6, 7, 8] : [4, 5];
		case 'outcome':
			return [9];
		case 'split':
		case 'branch':
			return [10];
		case 'end':
			return [];
	}
}

/** AC-3 and REMOVE-INCONSISTENT-VALUES as printed on Constraint Satisfaction Problems, slide 41. */
export const AC3_PSEUDOCODE: readonly string[] = [
	'function AC-3(csp) returns the CSP, possibly with reduced domains',
	'   inputs: csp, a binary CSP with variables {X1, X2, …, Xn}',
	'   local variables: queue, a queue of arcs, initially all the arcs in csp',
	'   while queue is not empty',
	'      (Xi, Xj) ← REMOVE-FIRST(queue)',
	'      if REMOVE-INCONSISTENT-VALUES(Xi, Xj) then',
	'         for each Xk in NEIGHBORS[Xi] do',
	'            add (Xk, Xi) to queue',
	'',
	'function REMOVE-INCONSISTENT-VALUES(Xi, Xj) returns true iff succeeds',
	'   removed ← false',
	'   for each x in DOMAIN[Xi]',
	'      if no value y in DOMAIN[Xj] allows (x,y) to satisfy the constraint Xi ↔ Xj',
	'         then delete x from DOMAIN[Xi];  removed ← true',
	'   return removed'
];

/** Lines (1-based) of AC3_PSEUDOCODE a step runs. */
export function ac3Lines(s: Ac3Step | undefined): number[] {
	if (!s) return [];
	switch (s.kind) {
		case 'domain':
			return [];
		case 'init':
			return [3];
		case 'revise':
			return s.removed.length ? [5, 6, 7, 8, 12, 13, 14] : [5, 6, 12, 13];
		case 'end':
			return [4];
	}
}

export interface SplitItem {
	id: number;
	parent: number | null;
	label: string;
	/** Outcome once arc consistency on the node has finished (at or before the step). */
	outcome: 'empty' | 'unique' | 'several' | null;
	current: boolean;
	/** The solution of a 'unique' node. */
	solution: string | null;
}

/** The split tree up to `step` (domain splitting, slide 16). */
export function splitTreeAt(run: GacResult, step: number): SplitItem[] {
	const s = run.steps[Math.max(0, Math.min(step, run.steps.length - 1))];
	const outcomeAt = new Map<number, number>();
	run.steps.forEach((x, i) => {
		if (x.kind === 'outcome' && !outcomeAt.has(x.node)) outcomeAt.set(x.node, i);
	});
	const csp = run.csp;
	return run.tree
		.filter((t) => t.id === 0 || t.firstStep <= step)
		.map((t) => {
			const done = (outcomeAt.get(t.id) ?? Infinity) <= step;
			const outcome = done ? t.outcome : null;
			return {
				id: t.id,
				parent: t.parent,
				label:
					t.variable === null
						? 'All domains'
						: `dom(${csp.variables[t.variable].name}) = ${formatDomain(t.half ?? [])}`,
				outcome,
				current: s.node === t.id,
				solution:
					outcome === 'unique' && t.domains
						? csp.variables.map((v, i) => `${v.name} = ${formatValue(t.domains![i][0])}`).join(', ')
						: null
			};
		});
}

/** Depth of each split-tree item (for indentation). */
export function splitDepths(items: readonly SplitItem[]): Map<number, number> {
	const depth = new Map<number, number>();
	for (const it of items)
		depth.set(it.id, it.parent === null ? 0 : (depth.get(it.parent) ?? 0) + 1);
	return depth;
}
