/**
 * Step sentences for the Bayesian network tool.
 *
 * | Step                    | Sentence                                                                                     |
 * | ----------------------- | -------------------------------------------------------------------------------------------- |
 * | enumeration term        | Term 1 of 4 for b: P(b, e, a, j, m) = P(b) P(e) P(a | b, e) P(j | a) P(m | a) = .001 × .002 × .95 × .90 × .70 = 1.2 × 10⁻⁶. |
 * | enumeration sum         | Sum the 4 terms: P(b, j, m) = 0.000592.                                                       |
 * | normalize               | Normalize: P(j, m) = 0.000592 + 0.00149 = 0.00208, so P(b | j, m) = 0.284 and P(¬b | j, m) = 0.716. |
 * | construction, add       | Add Alarm (step 3 of 5). Its parents are chosen from MaryCalls and JohnCalls.                  |
 * | construction, arcs      | Parents of Alarm: MaryCalls, JohnCalls: P(A | M, J) = P(A | M, J). 4 numbers; 7 so far.        |
 */
import {
	jointProbability,
	nodeOf,
	valueText,
	variableText,
	type BayesNet,
	type Construction,
	type Enumeration
} from '$lib/theory/probability';
import {
	constructionSteps,
	factorNumber,
	factorText,
	fmt,
	inferenceSteps,
	listText,
	termAssignment,
	valuesText
} from './view';

export function describeInferenceStep(net: BayesNet, e: Enumeration, step: number): string {
	const steps = inferenceSteps(e);
	const s = steps[Math.min(step, steps.length - 1)];
	const q = nodeOf(net, e.query)!;
	const ev = valuesText(net, e.evidence);
	const half = e.terms.length / 2;
	if (s.kind === 'term') {
		const a = termAssignment(e, s.term);
		const { factors, product } = jointProbability(net, a);
		const qv = valueText(q, e.terms[s.term].queryValue);
		const k = (s.term % half) + 1;
		const all = valuesText(net, a);
		return `Term ${k} of ${half} for ${qv}: P(${all}) = ${factors.map((f) => factorText(net, f)).join(' ')} = ${factors.map((f) => factorNumber(net, f)).join(' × ')} = ${fmt(product)}.`;
	}
	if (s.kind === 'sum') {
		const qv = valueText(q, s.value);
		const args = ev ? `${qv}, ${ev}` : qv;
		return `Sum the ${half} term${half === 1 ? '' : 's'}: P(${args}) = ${fmt(e.sums[s.value ? 0 : 1])}.`;
	}
	const pe = ev ? `P(${ev})` : 'the total';
	if (!(e.evidenceProbability > 0)) return `Normalize: ${pe} = 0, so the posterior is not defined.`;
	const cond = ev ? ` | ${ev}` : '';
	return `Normalize: ${pe} = ${fmt(e.sums[0])} + ${fmt(e.sums[1])} = ${fmt(e.evidenceProbability)}, so P(${valueText(q, true)}${cond}) = ${fmt(e.posterior[0])} and P(${valueText(q, false)}${cond}) = ${fmt(e.posterior[1])}.`;
}

export function describeConstructionStep(net: BayesNet, c: Construction, step: number): string {
	const views = constructionSteps(c);
	const v = views[Math.min(step, views.length - 1)];
	const s = c.steps[v.index];
	const n = c.steps.length;
	if (v.kind === 'add') {
		return s.predecessors.length
			? `Add ${s.node} (step ${v.index + 1} of ${n}). Its parents are chosen from ${listText(s.predecessors)}.`
			: `Add ${s.node} (step 1 of ${n}). It is first in the ordering, so it has no parents.`;
	}
	const short = (name: string) => variableText(nodeOf(net, name)!);
	const so = c.steps.slice(0, v.index + 1).reduce((t, x) => t + x.numbers, 0);
	const count = `${s.numbers} ${s.numbers === 1 ? 'number' : 'numbers'}; ${so} so far.`;
	if (!s.predecessors.length) return `${s.node} has no parents: P(${short(s.node)}) needs ${count}`;
	const full = `P(${short(s.node)} | ${s.predecessors.map(short).join(', ')})`;
	const reduced = s.parents.length
		? `P(${short(s.node)} | ${s.parents.map(short).join(', ')})`
		: `P(${short(s.node)})`;
	const parents = s.parents.length
		? `Parents of ${s.node}: ${listText(s.parents)}`
		: `${s.node} gets no parents`;
	const dropped = s.dropped.length
		? ` Given ${s.parents.length ? listText(s.parents) : 'nothing'}, ${s.node} is independent of ${listText(s.dropped)}, so ${reduced} = ${full}.`
		: ' No earlier variable can be left out.';
	return `${parents}.${dropped} ${count}`;
}
