/**
 * One sentence per step of RECURSIVE-BACKTRACKING, in the words of the
 * slides (Constraint Satisfaction Problems, slides 19–40):
 *
 * | Step            | Sentence                                                                                                  |
 * | --------------- | --------------------------------------------------------------------------------------------------------- |
 * | start           | Start with the empty assignment: RECURSIVE-BACKTRACKING({}, csp).                                         |
 * | select (static) | SELECT-UNASSIGNED-VARIABLE: NT, the first unassigned variable in the list.                                |
 * | select (MRV)    | Minimum remaining values: NT and SA have 2 legal values, the fewest; NT comes first in the list.          |
 * | select (first)  | Assign V first, as listed under “Assign first”.                                                           |
 * | order           | ORDER-DOMAIN-VALUES(Q), least constraining value first: red rules out 1 value (NSW: red), blue rules out 2 (SA: blue; NSW: blue); green is not consistent. |
 * | try (rejected)  | NT = red is not consistent with the assignment: it violates WA ≠ NT.                                       |
 * | try             | NT = green is consistent: add {NT = green} to the assignment.                                             |
 * | infer           | Forward checking: NT loses red; SA loses red.  / … SA has no legal values left: terminate this branch.   |
 * | undo            | Remove {V = blue} from the assignment: no solution below it. / … (1 solution below it) and keep searching. |
 * | fail            | No values of NT left: return failure to the previous level. / … at the top level: the CSP has no solution. |
 * | solution        | The assignment is complete: return it.                                                                   |
 */
import { formatValue, type BacktrackResult, type BtStep, type Csp } from '$lib/theory/csp';
import { listText, plural, valuesText } from '$lib/tools/csp/view';

const nameOf = (csp: Csp, v: number) => csp.variables[v].name;
const names = (csp: Csp, vs: readonly number[]) => listText(vs.map((v) => nameOf(csp, v)));

const INFERENCE_NAME = { none: '', fc: 'Forward checking', mac: 'Arc consistency (MAC)' } as const;

function describeSelect(csp: Csp, s: Extract<BtStep, { kind: 'select' }>): string {
	const v = nameOf(csp, s.variable);
	const cand = s.candidates.find((c) => c.variable === s.variable)!;
	switch (s.reason) {
		case 'first':
			return `SELECT-UNASSIGNED-VARIABLE: ${v}, as listed under “Assign first”.`;
		case 'static':
			return `SELECT-UNASSIGNED-VARIABLE: ${v}, the first unassigned variable in the list.`;
		case 'mrv': {
			const values = plural(cand.legal, 'legal value');
			if (s.tied.length <= 1) return `Minimum remaining values: ${v} has ${values}, the fewest.`;
			return `Minimum remaining values: ${names(csp, s.tied)} have ${values}, the fewest; ${v} comes first in the list.`;
		}
		case 'degree': {
			const deg = plural(cand.degree, 'unassigned neighbor');
			if (s.tied.length <= 1)
				return `Most constraining variable: ${v} has the most unassigned neighbors (${cand.degree}).`;
			return `Most constraining variable: ${names(csp, s.tied)} have ${deg}, the most; ${v} comes first in the list.`;
		}
		case 'mrv-degree': {
			const best = Math.min(...s.candidates.map((c) => c.legal));
			const mrv = s.candidates.filter((c) => c.legal === best);
			const values = plural(best, 'legal value');
			if (mrv.length === 1) return `Minimum remaining values: ${v} has ${values}, the fewest.`;
			const head = `Minimum remaining values: ${names(
				csp,
				mrv.map((c) => c.variable)
			)} have ${values}`;
			if (s.tied.length <= 1)
				return `${head}; the tie-breaker picks ${v}, the most constraining (${plural(cand.degree, 'unassigned neighbor')}).`;
			return `${head}; ${names(csp, s.tied)} constrain the most unassigned variables (${cand.degree}); ${v} comes first in the list.`;
		}
	}
}

function describeOrder(csp: Csp, s: Extract<BtStep, { kind: 'order' }>): string {
	const v = nameOf(csp, s.variable);
	const list = s.values.map(formatValue).join(', ');
	const first =
		s.first !== null
			? ` ${v} = ${formatValue(s.first)} first, as listed under “Assign first”.`
			: '';
	if (!s.values.length) return `ORDER-DOMAIN-VALUES(${v}): no values left.`;
	if (!s.ranks) return `ORDER-DOMAIN-VALUES(${v}): ${list}.${first}`;
	const ok = s.ranks.filter((r) => r.ruledOut !== null);
	const bad = s.ranks.filter((r) => r.ruledOut === null);
	const parts = ok.map((r) => {
		const gone = r.effects
			.filter((e) => e.removed.length)
			.map((e) => `${nameOf(csp, e.variable)}: ${e.removed.map(formatValue).join(', ')}`);
		return `${formatValue(r.value)} rules out ${plural(r.ruledOut!, 'value')}${gone.length ? ` (${gone.join('; ')})` : ''}`;
	});
	let text = `ORDER-DOMAIN-VALUES(${v}), least constraining value first: ${parts.join(', ')}`;
	if (bad.length)
		text += `; ${listText(bad.map((r) => formatValue(r.value)))} ${bad.length === 1 ? 'is' : 'are'} not consistent with the assignment`;
	return `${text}.${first}`;
}

/** The sentence for step `index` of a run. */
export function describeStep(run: BacktrackResult, index: number): string {
	const steps = run.steps;
	const s = steps[Math.max(0, Math.min(index, steps.length - 1))];
	if (!s) return 'No steps.';
	const csp = run.csp;
	switch (s.kind) {
		case 'start':
			return 'Start with the empty assignment: RECURSIVE-BACKTRACKING({}, csp).';
		case 'select':
			return describeSelect(csp, s);
		case 'order':
			return describeOrder(csp, s);
		case 'try': {
			const a = `${nameOf(csp, s.variable)} = ${formatValue(s.value)}`;
			if (!s.consistent)
				return `${a} is not consistent with the assignment: it violates ${csp.constraints[s.violated!].label}.`;
			return `${a} is consistent with the assignment: add {${a}} to the assignment.`;
		}
		case 'infer': {
			const who = INFERENCE_NAME[run.options.inference];
			const lost = s.pruned.map((p) => `${nameOf(csp, p.variable)} loses ${valuesText(p.values)}`);
			const head = lost.length ? `${who}: ${lost.join('; ')}.` : `${who} removes no values.`;
			if (s.emptied === null) return head;
			return `${head} ${nameOf(csp, s.emptied)} has no legal values left: terminate this branch.`;
		}
		case 'undo': {
			const a = `${nameOf(csp, s.variable)} = ${formatValue(s.value)}`;
			if (s.wipeout)
				return `Remove {${a}} from the assignment (its inference left a variable without values).`;
			// With "find all solutions" the search also backs out of branches that held solutions.
			const below = s.counts.solutions - steps[run.nodes[s.node].created].counts.solutions;
			return below > 0
				? `Remove {${a}} from the assignment (${plural(below, 'solution')} below it) and keep searching.`
				: `Remove {${a}} from the assignment: no solution below it.`;
		}
		case 'fail': {
			const v = nameOf(csp, s.variable);
			if (s.path.length > 1) return `No values of ${v} left: return failure to the previous level.`;
			return s.counts.solutions > 0
				? `No values of ${v} left at the top level: every branch has been searched.`
				: `No values of ${v} left at the top level: the CSP has no solution.`;
		}
		case 'solution':
			return run.options.all
				? `The assignment is complete: solution ${s.counts.solutions}. Keep searching for more.`
				: 'The assignment is complete: return it.';
		case 'end':
			return describeResult(run);
	}
}

/** The closing summary of a run. */
export function describeResult(run: BacktrackResult): string {
	const c = run.counts;
	const counts = `${plural(c.tried, 'value')} tried, ${plural(c.assigned, 'assignment')}, ${plural(c.backtracks, 'backtrack')}${run.options.inference !== 'none' ? `, ${plural(c.pruned, 'value')} removed by inference` : ''}.`;
	switch (run.result) {
		case 'solution':
			return `Solution: ${solutionText(run)}. ${counts}`;
		case 'all':
			return `Search finished: ${plural(c.solutions, 'solution')}. ${counts}`;
		case 'failure':
			return `No solution: every value failed. ${counts}`;
		case 'limit':
			return `Stopped after ${plural(c.tried, 'value')} tried (the limit for this run); ${plural(c.solutions, 'solution')} found so far.`;
	}
}

/** "WA = red, NT = green, …" for the first solution. */
export function solutionText(run: BacktrackResult): string {
	const s = run.solution;
	if (!s) return '';
	return run.csp.variables.map((v, i) => `${v.name} = ${formatValue(s[i]!)}`).join(', ');
}
