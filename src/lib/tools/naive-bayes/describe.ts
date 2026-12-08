/**
 * One sentence per classification step.
 *
 * | Step     | Sentence (slide 26 parameters, “the to and”)                                                                 |
 * | -------- | ------------------------------------------------------------------------------------------------------------ |
 * | priors   | Start with the priors: P(spam) = 0.33 (log −1.109), P(¬spam) = 0.67 (log −0.400).                              |
 * | word     | Word 2 of 3, “to”: multiply by P(to | spam) = 0.0153 and P(to | ¬spam) = 0.0133. Scores: spam 7.88 × 10⁻⁵ (log −9.449), ¬spam 0.000187 (log −8.586). |
 * | decision | Decision: ¬spam has the largest score (L = −13.140 against −13.914), P(¬spam | message) = 0.684.             |
 */
import { classNames, type NaiveBayesModel } from '$lib/theory/probability';
import { fmt, fmtLog, wordsIn, type ClassifyView } from './view';

const and = (items: string[]) =>
	items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

export function describeStep(model: NaiveBayesModel, v: ClassifyView, step: number): string {
	const names = classNames(model);
	const c = v.classification;
	const n = c.known.length;
	if (step <= 0) {
		const parts = c.scores.map(
			(s) => `P(${s.name}) = ${fmt(s.prior)} (log ${fmtLog(Math.log(s.prior))})`
		);
		return `Start with the priors: ${parts.join(', ')}.`;
	}
	if (step <= n) {
		const w = c.known[step - 1];
		const i = wordsIn(v, step);
		const factors = c.scores.map((s) => `P(${w} | ${s.name}) = ${fmt(s.factors[step - 1])}`);
		const scores = c.scores.map(
			(s, k) => `${s.name} ${fmt(v.products[k][i])} (log ${fmtLog(v.logs[k][i])})`
		);
		return `Word ${step} of ${n}, “${w}”: multiply by ${and(factors)}. Scores: ${scores.join(', ')}.`;
	}
	const best = c.scores[c.best];
	const others = c.scores.filter((_, k) => k !== c.best).map((s) => fmtLog(s.logScore));
	if (c.tied.length > 1) {
		return `Decision: the scores of ${and(c.tied.map((k) => names[k]))} tie (L = ${fmtLog(best.logScore)}); the tie goes to ${best.name}, ${c.tied.every((k) => c.scores[k].prior === best.prior) ? 'the class listed first' : 'the class with the larger prior'}.`;
	}
	const post = Number.isNaN(best.posterior)
		? ''
		: `, P(${best.name} | message) = ${fmt(best.posterior)}`;
	return `Decision: ${best.name} has the largest score (L = ${fmtLog(best.logScore)} against ${others.join(', ')})${post}.`;
}
