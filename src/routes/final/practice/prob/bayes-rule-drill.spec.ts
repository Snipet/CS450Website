import { describe, expect, it } from 'vitest';
import {
	BAYES_TEMPLATES,
	bayesDrill,
	bayesFeedback,
	drillSymbols,
	equationString,
	frequencySentence,
	gradeBayes,
	templateForSeed,
	workedSolution,
	type BayesDrill
} from './bayes-rule-drill';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);
const drills = SEEDS.map(bayesDrill);

/** The first drill with these stated numbers (the slide problems come up among the seeds). */
function find(prior: string, hit: string, falseRate: string, negative = false): BayesDrill {
	const d = drills.find(
		(x) =>
			x.stated.prior === prior &&
			x.stated.hit === hit &&
			x.stated.falseRate === falseRate &&
			x.negative === negative
	);
	if (!d) throw new Error(`no drill with ${prior}, ${hit}, ${falseRate}`);
	return d;
}

describe('bayesDrill', () => {
	it('is reproducible from the seed', () => {
		expect(bayesDrill(17)).toEqual(bayesDrill(17));
	});

	it('takes the templates in turn and observes the stated result in the first round', () => {
		expect(SEEDS.slice(0, 5).map(templateForSeed)).toEqual(BAYES_TEMPLATES);
		expect(templateForSeed(6)).toBe(BAYES_TEMPLATES[0]);
		expect(drills.slice(0, 5).every((d) => !d.negative)).toBe(true);
		expect(drills.some((d) => d.negative)).toBe(true);
		expect(drills.filter((d) => d.template === 'forecast').every((d) => !d.negative)).toBe(true);
	});

	it('computes P(e) by the law of total probability and P(h | e) by Bayes’ rule', () => {
		for (const d of drills) {
			const r = d.result;
			expect(r.evidence).toBeCloseTo(r.likelihood * r.prior + r.falseAlarm * (1 - r.prior), 12);
			expect(r.posterior).toBeCloseTo((r.likelihood * r.prior) / r.evidence, 12);
			expect(r.posterior).toBeGreaterThan(0);
			expect(r.posterior).toBeLessThan(1);
			expect(d.accepted.evidence[0]).toBe(r.evidence);
			expect(d.accepted.posterior[0]).toBe(r.posterior);
		}
	});

	it('observes the opposite result with the complements of the stated rates', () => {
		for (const d of drills.filter((x) => x.negative)) {
			expect(d.statedE).not.toBeNull();
			expect(d.result.likelihood).toBeCloseTo(1 - Number(d.stated.hit), 12);
			expect(d.result.falseAlarm).toBeCloseTo(1 - Number(d.stated.falseRate), 12);
			expect(d.statement).toMatch(/anyway\?$/);
		}
	});

	it('states every number in the problem', () => {
		for (const d of drills) {
			if (d.template === 'forecast') expect(d.statement).toContain(`(${d.stated.prior} `);
			else expect(d.statement).toContain(`${Math.round(Number(d.stated.prior) * 10_000) / 100}%`);
			expect(d.statement).toContain(`${Math.round(Number(d.stated.hit) * 10_000) / 100}%`);
			expect(d.statement).toContain(`${Math.round(Number(d.stated.falseRate) * 10_000) / 100}%`);
		}
	});

	it('accepts answers from the rounded prior of a forecast', () => {
		const forecasts = drills.filter((d) => d.template === 'forecast');
		expect(forecasts.length).toBeGreaterThan(0);
		for (const d of forecasts) {
			const days = Number(d.stated.prior.split('/')[0]);
			if (days === 73) expect(d.rounded).toBeNull();
			else {
				expect(d.rounded).not.toBeNull();
				expect(d.accepted.posterior).toHaveLength(2);
			}
		}
	});

	it('finds natural frequencies in which every count of the sentence is at least 2', () => {
		for (const d of drills) {
			const f = d.analysis.frequencies!;
			expect(f.population).toBe(d.analysis.population);
			expect(Math.min(f.withH, f.hAndE, f.withoutH, f.notHAndE)).toBeGreaterThanOrEqual(2);
			expect(f.hAndE / f.withE).toBeCloseTo(d.result.posterior, 9);
		}
	});
});

describe('the slide problems (golden)', () => {
	it('reproduces Marie’s wedding (slides 3–6): 1/9, and 0.113 with the rounded prior', () => {
		const d = find('5/365', '0.9', '0.1');
		expect(d.result.posterior).toBeCloseTo(1 / 9, 12);
		expect(d.posteriorFraction).toBe('1/9');
		expect(d.statement).toContain('5 days each year (5/365 ≈ 0.014)');
		const w = workedSolution(d);
		expect(equationString(w.notPrior)).toBe('P(¬rain) = 1 − P(rain) = 1 − 5/365 = 360/365');
		expect(equationString(w.evidence)).toBe(
			'P(predict) = P(predict | rain) P(rain) + P(predict | ¬rain) P(¬rain) = 0.9 × 5/365 + 0.1 × 360/365 = 0.0123288 + 0.0986301 = 0.110959'
		);
		expect(equationString(w.posterior)).toBe(
			'P(rain | predict) = P(predict | rain) P(rain) / P(predict) = 0.0123288 / 0.110959 = 1/9 ≈ 0.111'
		);
		expect(w.rounded!.prior).toBe('0.014');
		expect(equationString(w.rounded!.evidence)).toBe(
			'P(predict) = P(predict | rain) P(rain) + P(predict | ¬rain) P(¬rain) = 0.9 × 0.014 + 0.1 × 0.986 = 0.0126 + 0.0986 = 0.1112'
		);
		expect(equationString(w.rounded!.posterior)).toBe(
			'P(rain | predict) = P(predict | rain) P(rain) / P(predict) = 0.0126 / 0.1112 ≈ 0.113'
		);
		expect(w.frequencies).toBe(
			'Out of 730 days, 10 are rainy and 9 of them have a rain forecast; the other 720 are dry, and 72 of them have a rain forecast. Of the 81 days with a rain forecast, 9 are rainy: 9 / 81 ≈ 0.111.'
		);
		const g = gradeBayes(d, { evidence: '0.111', posterior: '0.113' });
		expect(g.evidence.status).toBe('right');
		expect(g.posterior.status).toBe('right');
	});

	it('reproduces the screening test (slide 7): 0.008 + 0.09504, 25/322 = 0.0776', () => {
		const d = find('0.01', '0.8', '0.096');
		expect(d.template).toBe('screening');
		const w = workedSolution(d);
		expect(equationString(w.evidence)).toBe(
			'P(positive) = P(positive | disease) P(disease) + P(positive | ¬disease) P(¬disease) = 0.8 × 0.01 + 0.096 × 0.99 = 0.008 + 0.09504 = 0.10304'
		);
		expect(equationString(w.posterior)).toBe(
			'P(disease | positive) = P(positive | disease) P(disease) / P(positive) = 0.008 / 0.10304 = 25/322 ≈ 0.0776'
		);
		expect(w.frequencies).toBe(
			'Out of 12,500 people, 125 have the disease and 100 of them test positive; the other 12,375 do not, and 1,188 of them test positive. Of the 1,288 who test positive, 100 have the disease: 100 / 1,288 ≈ 0.0776.'
		);
		for (const typed of ['0.0776', '7.76%', '25/322', '0.078'])
			expect(gradeBayes(d, { evidence: '0.103', posterior: typed }).posterior.status).toBe('right');
		expect(gradeBayes(d, { evidence: '0.103', posterior: '0.08' }).posterior.status).toBe('wrong');
	});
});

describe('feedback', () => {
	const d = find('0.01', '0.8', '0.096');
	const s = drillSymbols(d);

	it('says right, wrong or not answered per part', () => {
		const lines = bayesFeedback(d, gradeBayes(d, { evidence: '0.10304', posterior: '' }));
		expect(lines).toEqual([
			{ status: 'right', text: `${s.evidence}: right.` },
			{ status: 'blank', text: `${s.posterior}: not answered.` }
		]);
	});

	it('names a known intermediate without giving the answer', () => {
		const [ev, post] = bayesFeedback(d, gradeBayes(d, { evidence: '0.008', posterior: '0.8' }));
		expect(ev.status).toBe('wrong');
		expect(ev.text).toContain('only the term P(positive | disease) P(disease)');
		expect(post.text).toContain(
			'That is P(positive | disease); the question asks for P(disease | positive).'
		);
		const [, num] = bayesFeedback(d, gradeBayes(d, { evidence: '', posterior: '0.008' }));
		expect(num.text).toContain('the numerator');
		for (const line of bayesFeedback(d, gradeBayes(d, { evidence: '0.5', posterior: '0.5' })))
			expect(line.text).not.toMatch(/0\.0776|0\.103/);
	});

	it('flags text that is not a number', () => {
		const [ev] = bayesFeedback(d, gradeBayes(d, { evidence: 'ten', posterior: '' }));
		expect(ev).toEqual({
			status: 'wrong',
			text: `${s.evidence}: not a number (write 0.0776, 25/322 or 7.76%).`
		});
	});

	it('notices the stated result where the opposite one is observed', () => {
		const neg = drills.find((x) => x.negative)!;
		const stated = 1 - neg.result.evidence;
		const [ev] = bayesFeedback(
			neg,
			gradeBayes(neg, { evidence: stated.toFixed(6), posterior: '' })
		);
		expect(ev.text).toContain(`That is P(${neg.statedE}); the evidence here is ${neg.e}.`);
		const w = workedSolution(neg);
		expect(w.complements).toHaveLength(2);
		expect(equationString(w.complements[0])).toContain(
			`= 1 − ${neg.stated.hit} = ${neg.scenario.likelihood}`
		);
	});

	it('writes a natural-frequency sentence for every drill', () => {
		for (const x of drills) expect(frequencySentence(x)).toMatch(/^Out of [\d,]+ \w+, /);
	});
});
