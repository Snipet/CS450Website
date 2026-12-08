/**
 * One sentence per derivation step, announced as the steps are played.
 *
 * | Step | Sentence (Marie's wedding)                                                                                       |
 * | ---- | ----------------------------------------------------------------------------------------------------------------- |
 * | 0    | Bayes’ rule: the posterior P(rain | predict) is the likelihood P(predict | rain) times the prior P(rain), divided by the evidence P(predict). |
 * | 1    | Law of total probability: P(predict) = P(predict | rain) P(rain) + P(predict | ¬rain) P(¬rain).                   |
 * | 2    | The numbers: P(rain) = 0.0137, so P(¬rain) = 1 − 0.0137 = 0.986; P(predict | rain) = 0.9; P(predict | ¬rain) = 0.1. |
 * | 3    | Multiply: P(predict | rain) P(rain) = 0.0123 and P(predict | ¬rain) P(¬rain) = 0.0986, so P(predict) = 0.111.      |
 * | 4    | Divide: P(rain | predict) = 0.0123 / 0.111 = 0.111.                                                                |
 */
import { approxEqual } from '$lib/theory/probability';
import { fmt, type BayesAnalysis } from './view';

export function describeStep(a: BayesAnalysis, step: number): string {
	const s = a.sym;
	const r = a.result;
	switch (step) {
		case 0:
			return `Bayes’ rule: the posterior ${s.posterior} is the likelihood ${s.likelihood} times the prior ${s.prior}, divided by the evidence ${s.evidence}.`;
		case 1:
			return `Law of total probability: ${s.evidence} = ${s.likelihood} ${s.prior} + ${s.falseAlarm} ${s.notPrior}.`;
		case 2:
			if (!r) return 'The numbers: fix the inputs first.';
			return `The numbers: ${s.prior} = ${fmt(r.prior)}, so ${s.notPrior} = 1 − ${fmt(r.prior)} = ${fmt(r.notPrior)}; ${s.likelihood} = ${fmt(r.likelihood)}; ${s.falseAlarm} = ${fmt(r.falseAlarm)}.`;
		case 3:
			if (!r) return 'Multiply: fix the inputs first.';
			return `Multiply: ${s.likelihood} ${s.prior} = ${fmt(r.joint)} and ${s.falseAlarm} ${s.notPrior} = ${fmt(r.jointNot)}, so ${s.evidence} = ${fmt(r.evidence)}.`;
		default:
			if (!r) return 'Divide: fix the inputs first.';
			return `Divide: ${s.posterior} = ${fmt(r.joint)} / ${fmt(r.evidence)} = ${fmt(r.posterior)}.`;
	}
}

/** The closing summary: the posterior against the prior. */
export function describeResult(a: BayesAnalysis): string {
	const r = a.result;
	if (!r) return 'The inputs have problems; see above.';
	const s = a.sym;
	if (approxEqual(r.posterior, r.prior))
		return `Observing ${s.e} does not change the probability of ${s.h}: the prior and the posterior are both ${fmt(r.posterior)}.`;
	const change = r.posterior > r.prior ? 'raises' : 'lowers';
	return `Observing ${s.e} ${change} the probability of ${s.h} from the prior ${fmt(r.prior)} to the posterior ${fmt(r.posterior)}.`;
}

/** The natural-frequency reading of the posterior, in counts. */
export function describeFrequencies(a: BayesAnalysis, cases: string): string {
	const f = a.frequencies;
	if (!f) return '';
	const n = (x: number) =>
		Math.abs(x - Math.round(x)) < 1e-6
			? Math.round(x).toLocaleString('en-US')
			: x.toLocaleString('en-US', { maximumFractionDigits: 1 });
	const s = a.sym;
	return `Of ${n(f.population)} ${cases}, ${n(f.withE)} have ${s.e}: ${n(f.hAndE)} with ${s.h} and ${n(f.notHAndE)} with ${s.nh}. So ${s.posterior} = ${n(f.hAndE)} / ${n(f.withE)} = ${fmt(f.withE > 0 ? f.hAndE / f.withE : NaN)}.`;
}
