/**
 * Bayes' rule practice (Bayesian Inference and Naïve Bayes, slides 2–7): a
 * worded problem of the screening-test or weather-forecast kind gives a prior
 * P(h), a hit rate P(e | h) and a false-positive rate P(e | ¬h); the answers
 * are the evidence P(e), by the law of total probability (slide 5), and the
 * posterior P(h | e) (slides 4, 6, 7). Some problems observe the opposite
 * evidence (a negative test result), so P(e | h) is 1 minus the stated rate.
 *
 * Everything is computed with the engine's `bayesRule` (and the Bayes' rule
 * tool's `analyze` for the natural-frequency population). Conventions, stated
 * on the page:
 * - stated percentages are exact; P(¬h) = 1 − P(h);
 * - forecast problems state the prior as days per year, N/365, rounded to
 *   three decimals in the statement as slide 3 does (5/365 = 0.014); the
 *   exact fraction is used, and answers computed with the rounded prior also
 *   count (slide 6 mixes the two: its numbers use 0.014, its result 1/9);
 * - typed answers within RELATIVE_TOLERANCE (1.5%) of the exact value count,
 *   so three significant digits are always enough.
 */
import { seededRandom } from '$lib/theory/games';
import {
	bayesRule,
	formatCount,
	formatSignificant,
	fraction,
	fractionTimes,
	oneMinus,
	parseNumber,
	type BayesResult,
	type Fraction
} from '$lib/theory/probability';
import type { BayesScenario } from '$lib/tools/bayes-rule/presets';
import { analyze, negate, type BayesAnalysis } from '$lib/tools/bayes-rule/view';
import { close, gradeProbability, verdict, type FeedbackLine, type NumberGrade } from './answers';
import { pick, type Random } from './random-network';

export type BayesTemplateId = 'screening' | 'forecast' | 'spam' | 'drug' | 'inspection';

interface Phrases {
	/** "have the disease" */
	h: string;
	/** "do not" */
	notH: string;
	/** "test positive" */
	e: string;
	/** "who test positive" (after "Of the 1,288 …") */
	group: string;
}

interface Template {
	id: BayesTemplateId;
	/** Hypothesis, evidence, and the evidence's opposite (null: no negative variant). */
	h: string;
	e: string;
	notE: string | null;
	/** Population noun for natural frequencies. */
	cases: string;
	/** Priors in basis points (1/10,000), or days per year for the forecast. */
	priors: readonly number[];
	/** P(e | h) and P(e | ¬h) in basis points. */
	hits: readonly number[];
	falses: readonly number[];
	statement(n: StatedNumbers, negative: boolean): string;
	phrases(negative: boolean): Phrases;
}

/** The numbers as the statement writes them. */
interface StatedNumbers {
	/** "2%" or "5 days each year (5/365 ≈ 0.014)" pieces. */
	prior: string;
	hit: string;
	falseRate: string;
}

/** Basis points as a percentage without trailing zeros (960 → "9.6"). */
const pct = (bp: number): string => String(bp / 100);
/** Basis points as an exact decimal (960 → "0.096"). */
const dec = (bp: number): string => String(bp / 10_000);

const TEMPLATES: readonly Template[] = [
	{
		id: 'screening',
		h: 'disease',
		e: 'positive',
		notE: 'negative',
		cases: 'people',
		priors: [50, 100, 200, 300, 400, 500],
		hits: [8000, 8500, 9000, 9500, 9900],
		falses: [200, 500, 800, 960, 1000],
		statement: (n, neg) =>
			`${n.prior}% of the people who take part in a routine screening have the disease. ${n.hit}% of the people with the disease get a positive test result. ${n.falseRate}% of the people without the disease also get a positive result. ` +
			(neg
				? 'A person in the screening gets a negative result. What is the probability that the person has the disease anyway?'
				: 'A person in the screening gets a positive result. What is the probability that the person actually has the disease?'),
		phrases: (neg) => ({
			h: 'have the disease',
			notH: 'do not',
			e: neg ? 'test negative' : 'test positive',
			group: neg ? 'who test negative' : 'who test positive'
		})
	},
	{
		id: 'forecast',
		h: 'rain',
		e: 'predict',
		notE: null,
		cases: 'days',
		priors: [5, 7, 10, 15, 20, 25, 30, 40, 50],
		hits: [8000, 8500, 9000, 9500],
		falses: [500, 1000, 1500, 2000],
		statement: (n) =>
			`An outdoor event is planned for tomorrow. In recent years it has rained on ${n.prior}. The forecaster has predicted rain for tomorrow. When it actually rains, the forecaster correctly forecasts rain ${n.hit}% of the time. When it does not rain, the forecaster incorrectly forecasts rain ${n.falseRate}% of the time. What is the probability that it will rain tomorrow?`,
		phrases: () => ({
			h: 'are rainy',
			notH: 'are dry',
			e: 'have a rain forecast',
			group: 'days with a rain forecast'
		})
	},
	{
		id: 'spam',
		h: 'spam',
		e: 'flagged',
		notE: 'passed',
		cases: 'messages',
		priors: [2000, 3000, 4000, 5000, 6000],
		hits: [9000, 9500, 9800],
		falses: [100, 200, 500],
		statement: (n, neg) =>
			`${n.prior}% of the email a mail server receives is spam. A spam filter flags ${n.hit}% of the spam messages and ${n.falseRate}% of the other messages. ` +
			(neg
				? 'A message passes the filter (it is not flagged). What is the probability that it is spam anyway?'
				: 'A message is flagged. What is the probability that it is spam?'),
		phrases: (neg) => ({
			h: 'are spam',
			notH: 'are not',
			e: neg ? 'pass the filter' : 'are flagged',
			group: neg ? 'messages that pass' : 'flagged messages'
		})
	},
	{
		id: 'drug',
		h: 'user',
		e: 'positive',
		notE: 'negative',
		cases: 'employees',
		priors: [100, 200, 400, 500, 1000],
		hits: [9000, 9500, 9800, 9900],
		falses: [100, 200, 300, 500],
		statement: (n, neg) =>
			`${n.prior}% of the employees of a company use a certain drug. A drug test is positive for ${n.hit}% of the employees who use the drug and for ${n.falseRate}% of those who do not. ` +
			(neg
				? 'An employee tests negative. What is the probability that the employee uses the drug anyway?'
				: 'An employee tests positive. What is the probability that the employee uses the drug?'),
		phrases: (neg) => ({
			h: 'use the drug',
			notH: 'do not',
			e: neg ? 'test negative' : 'test positive',
			group: neg ? 'who test negative' : 'who test positive'
		})
	},
	{
		id: 'inspection',
		h: 'defective',
		e: 'rejected',
		notE: 'accepted',
		cases: 'parts',
		priors: [200, 300, 500, 800, 1000],
		hits: [8500, 9000, 9500, 9800],
		falses: [200, 400, 500, 1000],
		statement: (n, neg) =>
			`${n.prior}% of the parts a machine makes are defective. An inspection rejects ${n.hit}% of the defective parts and ${n.falseRate}% of the good parts. ` +
			(neg
				? 'A part passes the inspection. What is the probability that it is defective anyway?'
				: 'A part is rejected. What is the probability that it is defective?'),
		phrases: (neg) => ({
			h: 'are defective',
			notH: 'are good',
			e: neg ? 'are accepted' : 'are rejected',
			group: neg ? 'accepted parts' : 'rejected parts'
		})
	}
];

export const BAYES_TEMPLATES: readonly BayesTemplateId[] = TEMPLATES.map((t) => t.id);

/** Share of problems (with a negative variant) that observe the opposite evidence. */
const NEGATIVE_SHARE = 0.3;

export interface BayesDrill {
	seed: number;
	template: BayesTemplateId;
	/** The evidence observed is the opposite of the stated test result. */
	negative: boolean;
	statement: string;
	/** Hypothesis h and observed evidence e, as in P(h | e). */
	h: string;
	e: string;
	/** The stated result when the opposite one is observed ("positive"), else null. */
	statedE: string | null;
	/** P(h), P(stated e | h), P(stated e | ¬h) as exact text ("0.01", "5/365"). */
	stated: { prior: string; hit: string; falseRate: string };
	/** The problem for the Bayes' rule tool: P(h), P(e | h), P(e | ¬h) for the observed e. */
	scenario: BayesScenario;
	result: BayesResult;
	/** The posterior as an exact fraction when it is short ("1/9", "25/322"), else null. */
	posteriorFraction: string | null;
	/** Forecasts: the prior as the statement rounds it, and the results with it. */
	rounded: { prior: string; result: BayesResult } | null;
	/** Values that count as right. */
	accepted: { evidence: number[]; posterior: number[] };
	/** Natural frequencies: the tool's analysis with a population in which the counts read well. */
	analysis: BayesAnalysis;
	cases: string;
	phrases: Phrases;
}

/** The template a seed uses: the templates in turn, so consecutive problems differ. */
export function templateForSeed(seed: number): BayesTemplateId {
	const n = TEMPLATES.length;
	return TEMPLATES[(((seed - 1) % n) + n) % n].id;
}

const exactOf = (text: string): Fraction => parseNumber(text).exact!;

/** P(h | e) as an exact fraction from the exact inputs. */
function posteriorExact(prior: Fraction, like: Fraction, alarm: Fraction): Fraction {
	const joint = fractionTimes(prior, like);
	const other = fractionTimes(oneMinus(prior), alarm);
	const den = fraction(joint.num * other.den + other.num * joint.den, joint.den * other.den);
	return fraction(joint.num * den.den, joint.den * den.num || 1n);
}

/** Largest population used for natural frequencies. */
const MAX_POPULATION = 10_000_000;

/**
 * The tool's analysis of the scenario, with its automatic population scaled
 * up (by tens) until every count in the sentence is at least 2.
 */
function frequencyAnalysis(scenario: BayesScenario): BayesAnalysis {
	let a = analyze(scenario);
	const small = (x: BayesAnalysis) => {
		const f = x.frequencies!;
		return Math.min(f.withH, f.hAndE, f.withoutH, f.notHAndE) < 2;
	};
	let population = a.population;
	while (a.frequencies && small(a) && population * 10 <= MAX_POPULATION) {
		population *= 10;
		a = analyze({ ...scenario, population });
	}
	return a;
}

/** A drill for `seed`: the same seed always gives the same problem. */
export function bayesDrill(seed: number): BayesDrill {
	const template = TEMPLATES.find((t) => t.id === templateForSeed(seed))!;
	const rand: Random = seededRandom(seed * 7907 + 13);
	const prior = pick(rand, template.priors);
	const hit = pick(rand, template.hits);
	const falseRate = pick(rand, template.falses);
	// The first round of templates observes the stated result; later rounds sometimes its opposite.
	const negative = rand() < NEGATIVE_SHARE && template.notE !== null && seed > TEMPLATES.length;

	const days = template.id === 'forecast';
	const priorText = days ? `${prior}/365` : dec(prior);
	let roundedPrior: string | null = null;
	let statedPrior: string;
	if (days) {
		const r = Math.round((prior / 365) * 1000) / 1000;
		const exactly = Math.abs(r * 365 - prior) < 1e-9;
		if (!exactly) roundedPrior = String(r);
		statedPrior = `${prior} days each year (${prior}/365 ${exactly ? '=' : '≈'} ${r})`;
	} else statedPrior = pct(prior);
	const statement = template.statement(
		{ prior: statedPrior, hit: pct(hit), falseRate: pct(falseRate) },
		negative
	);

	const e = negative ? template.notE! : template.e;
	const likelihood = negative ? dec(10_000 - hit) : dec(hit);
	const falseAlarm = negative ? dec(10_000 - falseRate) : dec(falseRate);
	const scenario: BayesScenario = {
		h: template.h,
		e,
		prior: priorText,
		likelihood,
		falseAlarm,
		population: null
	};
	const inputs = {
		prior: parseNumber(priorText).value!,
		likelihood: Number(likelihood),
		falseAlarm: Number(falseAlarm)
	};
	const result = bayesRule(inputs);
	const rounded = roundedPrior
		? { prior: roundedPrior, result: bayesRule({ ...inputs, prior: Number(roundedPrior) }) }
		: null;
	const exact = posteriorExact(exactOf(priorText), exactOf(likelihood), exactOf(falseAlarm));
	const posteriorFraction =
		exact.den > 1n && exact.den < 10_000n ? `${exact.num}/${exact.den}` : null;

	return {
		seed,
		template: template.id,
		negative,
		statement,
		h: template.h,
		e,
		statedE: negative ? template.e : null,
		stated: { prior: priorText, hit: dec(hit), falseRate: dec(falseRate) },
		scenario,
		result,
		posteriorFraction,
		rounded,
		accepted: {
			evidence: [result.evidence, ...(rounded ? [rounded.result.evidence] : [])],
			posterior: [result.posterior, ...(rounded ? [rounded.result.posterior] : [])]
		},
		analysis: frequencyAnalysis(scenario),
		cases: template.cases,
		phrases: template.phrases(negative)
	};
}

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------

export interface BayesAnswer {
	evidence: string;
	posterior: string;
}

export interface BayesGrade {
	evidence: NumberGrade;
	posterior: NumberGrade;
}

export function gradeBayes(drill: BayesDrill, answer: BayesAnswer): BayesGrade {
	return {
		evidence: gradeProbability(answer.evidence, drill.accepted.evidence),
		posterior: gradeProbability(answer.posterior, drill.accepted.posterior)
	};
}

/** The symbols of the drill: "P(positive)", "P(disease | positive)", … */
export function drillSymbols(drill: Pick<BayesDrill, 'h' | 'e'>) {
	const nh = negate(drill.h);
	return {
		evidence: `P(${drill.e})`,
		posterior: `P(${drill.h} | ${drill.e})`,
		prior: `P(${drill.h})`,
		notPrior: `P(${nh})`,
		likelihood: `P(${drill.e} | ${drill.h})`,
		falseAlarm: `P(${drill.e} | ${nh})`
	};
}

const UNREADABLE = 'not a number (write 0.0776, 25/322 or 7.76%).';

/** One line per part, right or wrong, with a hint when a wrong value is a known intermediate. */
export function bayesFeedback(drill: BayesDrill, grade: BayesGrade): FeedbackLine[] {
	const s = drillSymbols(drill);
	const r = drill.result;
	const line = (name: string, g: NumberGrade, hints: [number, string][]): FeedbackLine => {
		if (g.status !== 'wrong') return { status: g.status, text: `${name}: ${verdict(g.status)}` };
		if (g.unreadable) return { status: 'wrong', text: `${name}: ${UNREADABLE}` };
		const hint = hints.find(([v]) => g.value !== null && close(g.value, v));
		return { status: 'wrong', text: `${name}: wrong.${hint ? ` ${hint[1]}` : ''}` };
	};
	const evidenceHints: [number, string][] = [
		[
			r.joint,
			`That is only the term ${s.likelihood} ${s.prior}; the law of total probability adds ${s.falseAlarm} ${s.notPrior}.`
		]
	];
	if (drill.negative && drill.statedE)
		evidenceHints.push([
			1 - r.evidence,
			`That is P(${drill.statedE}); the evidence here is ${drill.e}.`
		]);
	const posteriorHints: [number, string][] = [
		[r.likelihood, `That is ${s.likelihood}; the question asks for ${s.posterior}.`],
		[r.joint, `That is the numerator ${s.likelihood} ${s.prior}; divide it by ${s.evidence}.`],
		[r.prior, `That is the prior ${s.prior}.`]
	];
	if (drill.negative && drill.statedE)
		posteriorHints.push([
			bayesRule({
				prior: r.prior,
				likelihood: 1 - r.likelihood,
				falseAlarm: 1 - r.falseAlarm
			}).posterior,
			`That is P(${drill.h} | ${drill.statedE}); the evidence here is ${drill.e}.`
		]);
	return [
		line(s.evidence, grade.evidence, evidenceHints),
		line(s.posterior, grade.posterior, posteriorHints)
	];
}

// ---------------------------------------------------------------------------
// The worked solution
// ---------------------------------------------------------------------------

/** Exact-looking intermediate numbers: up to six significant digits (0.09504, 0.10304). */
export const exact = (x: number): string => formatSignificant(x, 6);
/** Results as the slides print them: three significant digits (0.0776, 0.111). */
export const fmt3 = (x: number): string => formatSignificant(x, 3);

/** One step of an equation: "= 0.008 + 0.09504" or "≈ 0.0776". */
export interface Step {
	rel: '=' | '≈';
	text: string;
}

/** A left-hand side and its steps, shown one step per line where space runs out. */
export interface Equation {
	lhs: string;
	steps: Step[];
}

const eq = (text: string): Step => ({ rel: '=', text });

/** The equation on one line. */
export const equationString = (e: Equation): string =>
	e.lhs + e.steps.map((s) => ` ${s.rel} ${s.text}`).join('');

export interface WorkedSolution {
	/** Negative evidence: the complements of the stated rates. */
	complements: Equation[];
	/** P(¬h) = 1 − P(h) = … */
	notPrior: Equation;
	/** The law of total probability with the numbers. */
	evidence: Equation;
	/** Bayes' rule with the numbers. */
	posterior: Equation;
	/** The same two with the rounded prior (forecasts), or null. */
	rounded: { prior: string; evidence: Equation; posterior: Equation } | null;
	/** The natural-frequency sentence. */
	frequencies: string;
}

/** P(¬h) as typed: "0.99", or "360/365" for a prior in days. */
function notPriorText(prior: string, value: number): string {
	const slash = prior.indexOf('/');
	if (slash < 0) return exact(1 - value);
	const n = Number(prior.slice(0, slash));
	const d = Number(prior.slice(slash + 1));
	return `${d - n}/${d}`;
}

export function workedSolution(drill: BayesDrill): WorkedSolution {
	const s = drillSymbols(drill);
	const r = drill.result;
	const sc = drill.scenario;
	const complements: Equation[] = [];
	if (drill.negative && drill.statedE) {
		complements.push(
			{
				lhs: s.likelihood,
				steps: [
					eq(`1 − P(${drill.statedE} | ${drill.h})`),
					eq(`1 − ${drill.stated.hit}`),
					eq(sc.likelihood)
				]
			},
			{
				lhs: s.falseAlarm,
				steps: [
					eq(`1 − P(${drill.statedE} | ${negate(drill.h)})`),
					eq(`1 − ${drill.stated.falseRate}`),
					eq(sc.falseAlarm)
				]
			}
		);
	}
	const np = notPriorText(sc.prior, r.prior);
	const lawOf = (prior: string, notPrior: string, res: BayesResult): Equation => ({
		lhs: s.evidence,
		steps: [
			eq(`${s.likelihood} ${s.prior} + ${s.falseAlarm} ${s.notPrior}`),
			eq(`${sc.likelihood} × ${prior} + ${sc.falseAlarm} × ${notPrior}`),
			eq(`${exact(res.joint)} + ${exact(res.jointNot)}`),
			eq(exact(res.evidence))
		]
	});
	const rule = (res: BayesResult, fractionText: string | null): Equation => ({
		lhs: s.posterior,
		steps: [
			eq(`${s.likelihood} ${s.prior} / ${s.evidence}`),
			eq(`${exact(res.joint)} / ${exact(res.evidence)}`),
			...(fractionText ? [eq(fractionText)] : []),
			{ rel: '≈', text: fmt3(res.posterior) }
		]
	});
	let rounded: WorkedSolution['rounded'] = null;
	if (drill.rounded) {
		const rr = drill.rounded.result;
		rounded = {
			prior: drill.rounded.prior,
			evidence: lawOf(drill.rounded.prior, exact(1 - rr.prior), rr),
			posterior: rule(rr, null)
		};
	}
	return {
		complements,
		notPrior: {
			lhs: s.notPrior,
			steps: [eq(`1 − ${s.prior}`), eq(`1 − ${sc.prior}`), eq(np)]
		},
		evidence: lawOf(sc.prior, np, r),
		posterior: rule(r, drill.posteriorFraction),
		rounded,
		frequencies: frequencySentence(drill)
	};
}

/** "Out of 12,500 people, 125 have the disease and 100 of them test positive; …" */
export function frequencySentence(drill: BayesDrill): string {
	const f = drill.analysis.frequencies;
	if (!f) return '';
	const c = formatCount;
	const p = drill.phrases;
	return (
		`Out of ${c(f.population)} ${drill.cases}, ${c(f.withH)} ${p.h} and ${c(f.hAndE)} of them ${p.e}; ` +
		`the other ${c(f.withoutH)} ${p.notH}, and ${c(f.notHAndE)} of them ${p.e}. ` +
		`Of the ${c(f.withE)} ${p.group}, ${c(f.hAndE)} ${p.h}: ${c(f.hAndE)} / ${c(f.withE)} ≈ ${fmt3(drill.result.posterior)}.`
	);
}
