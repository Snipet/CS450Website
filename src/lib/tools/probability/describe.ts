/**
 * Step sentences for the probability tool, in the slides' words.
 *
 * | Step                  | Sentence                                                                                     |
 * | --------------------- | -------------------------------------------------------------------------------------------- |
 * | marginal entry        | P(Cavity = false): sum the atomic events with Cavity = false, summing out Toothache: 0.8 + 0.1 = 0.9. |
 * | select                | Select the 2 entries with Cavity = false: 0.8 and 0.1.                                        |
 * | sum out               | Sum out Catch: P(Cavity = false, Toothache = true) = 0.064 + 0.016 = 0.08; …                  |
 * | total                 | They sum to P(Cavity = false) = 0.9.                                                          |
 * | renormalize           | Renormalize: divide each by 0.9, so P(Toothache | Cavity = false) is 0.889, 0.111.           |
 */
import type { ConditionalDistribution, JointDistribution, Marginal } from '$lib/theory/probability';
import { assignmentText, conditionalTitle, evidenceText, fmt, sumText, type Stage } from './view';

const list = (items: readonly string[]) =>
	items.length <= 1
		? (items[0] ?? '')
		: `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

export function describeMarginalStep(
	joint: JointDistribution,
	texts: readonly string[],
	m: Marginal,
	step: number
): string {
	const e = m.entries[Math.min(step, m.entries.length - 1)];
	if (!e) return '';
	const which = assignmentText(m.variables, e.values);
	const out = joint.variables.filter((v) => !m.variables.includes(v)).map((v) => v.name);
	const summing = out.length ? `, summing out ${list(out)}` : '';
	return `P(${which}): sum the atomic events with ${assignmentText(m.variables, e.values, ' and ')}${summing}: ${sumText(texts, e.rows)} = ${fmt(e.value)}.`;
}

export function describeStage(
	joint: JointDistribution,
	texts: readonly string[],
	dist: ConditionalDistribution,
	stage: Stage
): string {
	const ev = Object.entries(dist.evidence).map(([k, v]) => `${k} = ${v}`);
	switch (stage) {
		case 'select': {
			const n = dist.selected.length;
			const vals = dist.selected.map((s) => texts[s.row]);
			const shown = vals.length <= 8 ? list(vals) : `${vals.slice(0, 3).join(', ')}, …`;
			return ev.length
				? `Select the ${n} ${n === 1 ? 'entry' : 'entries'} with ${ev.join(' and ')}: ${shown}.`
				: `No evidence: every one of the ${n} entries is selected.`;
		}
		case 'sum-out': {
			const parts = dist.summed
				.slice(0, 4)
				.map(
					(e) =>
						`P(${[assignmentText(dist.query, e.values), ...ev].join(', ')}) = ${sumText(texts, e.rows, 4)} = ${fmt(e.value)}`
				);
			const more = dist.summed.length > 4 ? '; …' : '';
			return `Sum out ${list(dist.hidden.map((v) => v.name))}: ${parts.join('; ')}${more}.`;
		}
		case 'total':
			return dist.total > 0
				? `They sum to ${evidenceText(dist)} = ${fmt(dist.total)}${ev.length ? ' (by marginalization)' : ''}.`
				: `They sum to 0: ${evidenceText(dist)} = 0, so the conditional distribution is not defined.`;
		case 'renormalize':
			if (!(dist.total > 0)) return 'Nothing to renormalize: the evidence has probability 0.';
			return `Renormalize: divide each by ${fmt(dist.total)}, so ${conditionalTitle(dist)} is ${dist.entries.map((e) => fmt(e.value)).join(', ')}.`;
	}
}
