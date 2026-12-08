/**
 * One sentence per step of arc consistency, in each deck's notation:
 * ⟨X, c⟩ arcs and the to-do list TDA for the constraint network (CSPs and Arc
 * Consistency), X → Y arcs and the queue for AC-3 (Constraint Satisfaction
 * Problems, slides 34–41).
 *
 * | Step              | Sentence                                                                                                  |
 * | ----------------- | --------------------------------------------------------------------------------------------------------- |
 * | domain            | Domain consistency: B = 3 violates B ≠ 3, so dom(B) = {1, 2, 4}.                                          |
 * | init (GAC)        | TDA starts with all 18 arcs ⟨X, c⟩ of the network, in constraint order.                                    |
 * | arc, consistent   | ⟨A, A ≠ B⟩ is arc consistent: every value of A has a support in dom(B).                                    |
 * | arc, removal      | ⟨C, C < D⟩: C = 4 has no value of D that satisfies C < D; delete it: dom(C) = {1, 3}. Add ⟨B, B ≠ C⟩ to TDA. |
 * | outcome           | TDA is empty. Each domain has a single value ⟹ unique solution.                                           |
 * | split             | Split dom(1A) = {bus, has} in half: {bus} and {has}.                                                       |
 * | branch            | Continue with dom(1A) = {bus}; put back the arcs of 1A’s constraints: …                                    |
 * | revise (AC-3)     | NSW → SA: NSW = blue has no allowed value of SA; delete it. Add (Q, NSW), (V, NSW) to the queue.           |
 */
import {
	arcText,
	formatDomain,
	formatValue,
	type Ac3Result,
	type Ac3Step,
	type Csp,
	type GacResult,
	type Outcome,
	type PmArc,
	type Value
} from '$lib/theory/csp';
import { listText, plural } from '$lib/tools/csp/view';

const name = (csp: Csp, v: number) => csp.variables[v].name;

/** "⟨C, C < D⟩". */
export const pmArcText = (csp: Csp, a: PmArc): string =>
	`⟨${name(csp, a.variable)}, ${csp.constraints[a.constraint].label}⟩`;

/** The slide 15 sentence for an outcome. */
export const OUTCOME_TEXT: Record<Outcome, string> = {
	empty: 'One domain is empty ⟹ no solution',
	unique: 'Each domain has a single value ⟹ unique solution',
	several: 'Some domains have more than one value ⟹ there may or may not be a solution'
};

/** The other variables of constraint c as words: "dom(D)", "dom(Ȳ) = dom(B), dom(C)". */
function othersOf(csp: Csp, a: PmArc): string {
	const others = csp.constraints[a.constraint].scope.filter((v) => v !== a.variable);
	return others.length === 1
		? `dom(${name(csp, others[0])})`
		: `the domains of ${listText(others.map((v) => name(csp, v)))}`;
}

function domainStep(
	csp: Csp,
	s: {
		variable: number;
		constraint: number;
		removed: Value[];
		domains: readonly (readonly Value[])[];
	}
) {
	const x = name(csp, s.variable);
	const vals = listText(s.removed.map((v) => `${x} = ${formatValue(v)}`));
	return `Domain consistency: ${vals} ${s.removed.length === 1 ? 'violates' : 'violate'} ${csp.constraints[s.constraint].label}, so dom(${x}) = ${formatDomain(s.domains[s.variable])}.`;
}

export function describeGacStep(
	run: GacResult,
	index: number,
	opts: { split?: boolean; restart?: boolean } = {}
): string {
	const steps = run.steps;
	const s = steps[Math.max(0, Math.min(index, steps.length - 1))];
	if (!s) return 'No steps.';
	const csp = run.csp;
	switch (s.kind) {
		case 'domain':
			return domainStep(csp, s);
		case 'init':
			return `TDA starts with all ${plural(s.todo.length, 'arc')} ⟨X, c⟩ of the network, in constraint order.`;
		case 'arc': {
			const head = pmArcText(csp, s.arc);
			const x = name(csp, s.arc.variable);
			if (!s.removed.length) {
				if (!s.kept.length) return `${head}: dom(${x}) is empty; nothing to check.`;
				return `${head} is arc consistent: every value of ${x} has a support in ${othersOf(csp, s.arc)}.`;
			}
			const label = csp.constraints[s.arc.constraint].label;
			const vals = listText(s.removed.map((v) => `${x} = ${formatValue(v)}`));
			let text = `${head}: ${vals} ${s.removed.length === 1 ? 'has' : 'have'} no support in ${othersOf(csp, s.arc)} that satisfies ${label}; delete ${s.removed.length === 1 ? 'it' : 'them'}: dom(${x}) = ${formatDomain(s.domains[s.arc.variable])}.`;
			if (s.added.length) text += ` Add ${listText(s.added.map((a) => pmArcText(csp, a)))} to TDA.`;
			if (s.already.length)
				text += ` ${listText(s.already.map((a) => pmArcText(csp, a)))} ${s.already.length === 1 ? 'is' : 'are'} already on TDA.`;
			if (!s.added.length && !s.already.length) text += ' No arc needs to be revisited.';
			if (!s.domains[s.arc.variable].length) text += ` dom(${x}) is empty.`;
			return text;
		}
		case 'outcome': {
			const tail =
				s.outcome === 'unique'
					? `: ${csp.variables.map((v, i) => `${v.name} = ${formatValue(s.domains[i][0])}`).join(', ')}.`
					: s.outcome === 'empty'
						? ` (dom(${name(csp, s.empty!)}) = {}).`
						: opts.split
							? '. Split a domain.'
							: '.';
			const where = s.node === 0 ? 'TDA is empty.' : 'TDA is empty in this half.';
			return `${where} ${OUTCOME_TEXT[s.outcome]}${tail}`;
		}
		case 'split': {
			const x = name(csp, s.variable);
			return `Split dom(${x}) = ${formatDomain([...s.halves[0], ...s.halves[1]])} in half: ${formatDomain(s.halves[0])} and ${formatDomain(s.halves[1])}; solve each half.`;
		}
		case 'branch': {
			const x = name(csp, s.variable);
			const arcs = s.added.map((a) => pmArcText(csp, a));
			return opts.restart
				? `Continue with dom(${x}) = ${formatDomain(s.half)} and every arc back on TDA (restart from scratch).`
				: `Continue with dom(${x}) = ${formatDomain(s.half)}. Only the arcs of ${x}’s constraints go back on TDA: ${arcs.join(', ') || 'none'}.`;
		}
		case 'end': {
			if (s.result === 'limit') {
				if (s.limit === 'nodes')
					return `Stopped after ${plural(run.tree.length, 'split')} of the domain-splitting tree (the limit for this run).`;
				if (s.limit === 'tuples')
					return `Stopped after ${plural(run.checks, 'arc check')}: finding supports for an arc of a constraint on many variables tried too many combinations of values (the limit for this run).`;
				return `Stopped after ${plural(run.checks, 'arc check')} (the limit for this run).`;
			}
			if (run.tree.length > 1)
				return `Done: domain splitting found ${plural(s.solutions.length, 'solution')} (${plural(run.checks, 'arc check')} in all).`;
			return `Done: ${OUTCOME_TEXT[run.outcome].toLowerCase()} (${plural(run.checks, 'arc check')}).`;
		}
	}
}

export function describeAc3Step(
	run: Ac3Result,
	index: number,
	opts: { script?: boolean } = {}
): string {
	const steps = run.steps;
	const s = steps[Math.max(0, Math.min(index, steps.length - 1))];
	if (!s) return 'No steps.';
	const csp = run.csp;
	switch (s.kind) {
		case 'domain':
			return domainStep(csp, s);
		case 'init':
			return opts.script
				? `Check the arcs in the order listed: ${s.queue.map((a) => arcText(csp, a)).join(', ')}.`
				: `The queue starts with all ${plural(s.queue.length, 'arc')} (Xi, Xj) of the CSP.`;
		case 'revise':
			return reviseText(csp, s, opts.script ?? false);
		case 'end': {
			if (s.limited) return `Stopped after ${plural(run.checks, 'arc')} (the limit for this run).`;
			const head = opts.script ? 'All listed arcs checked.' : 'The queue is empty.';
			const empties = s.domains.flatMap((d, i) => (d.length ? [] : [name(csp, i)]));
			const tail = s.outcome === 'empty' ? ` (${listText(empties)} empty)` : '';
			return `${head} ${OUTCOME_TEXT[s.outcome]}${tail}.`;
		}
	}
}

function reviseText(csp: Csp, s: Extract<Ac3Step, { kind: 'revise' }>, script: boolean): string {
	const [i, j] = s.arc;
	const x = name(csp, i);
	const y = name(csp, j);
	const head = `${x} → ${y}`;
	if (!s.removed.length) {
		if (!s.kept.length) return `${head}: DOMAIN[${x}] is empty; nothing to delete.`;
		const support = s.kept
			.map((k) => `${formatValue(k.value)}: ${formatValue(k.support)}`)
			.join(', ');
		return `${head} is consistent: every value of ${x} has an allowed value of ${y} (${support}).`;
	}
	const vals = listText(s.removed.map((v) => `${x} = ${formatValue(v)}`));
	let text = `${head}: ${vals} ${s.removed.length === 1 ? 'has' : 'have'} no allowed value of ${y}; delete ${s.removed.length === 1 ? 'it' : 'them'}.`;
	if (!s.domains[i].length) text += ` DOMAIN[${x}] is empty: no solution.`;
	if (script) {
		if (s.recheck.length)
			text += ` All pairs Z → ${x} need to be rechecked: ${s.recheck.map((a) => arcText(csp, a)).join(', ')}.`;
		return text;
	}
	if (s.added.length)
		text += ` Add ${listText(s.added.map((a) => `(${name(csp, a[0])}, ${name(csp, a[1])})`))} to the queue.`;
	if (s.already.length)
		text += ` ${listText(s.already.map((a) => `(${name(csp, a[0])}, ${name(csp, a[1])})`))} ${s.already.length === 1 ? 'is' : 'are'} already in the queue.`;
	return text;
}
