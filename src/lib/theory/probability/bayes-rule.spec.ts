import { describe, expect, it } from 'vitest';
import {
	BURGLARY_ALARM,
	CAVITY,
	NOVA,
	SCREENING,
	WEDDING,
	WEDDING_ROUNDED,
	type BayesProblemText
} from './builtins';
import {
	MAX_POPULATION,
	bayesRule,
	checkBayesInputs,
	naturalFrequencies,
	roundPopulation,
	wholePopulation
} from './bayes-rule';
import { formatSignificant, parseProbability, type Fraction } from './numbers';

const exact = (t: string): Fraction => parseProbability(t).exact!;
const solve = (p: BayesProblemText) =>
	bayesRule({
		prior: parseProbability(p.prior).value!,
		likelihood: parseProbability(p.likelihood).value!,
		falseAlarm: parseProbability(p.falseAlarm).value!
	});
const s3 = (x: number) => formatSignificant(x, 3);

describe("Bayes' rule golden values (Bayesian Inference and Naïve Bayes)", () => {
	it("Marie's wedding with the exact prior 5/365 gives the slide's 0.111 (= 1/9)", () => {
		const r = solve(WEDDING);
		expect(r.posterior).toBeCloseTo(1 / 9, 12);
		expect(s3(r.posterior)).toBe('0.111');
		expect(s3(r.notPrior)).toBe('0.986');
		expect(s3(r.joint)).toBe('0.0123');
		expect(s3(r.jointNot)).toBe('0.0986');
	});

	it('with the rounded prior 0.014 the intermediate numbers are slide 6’s but the quotient is 0.113', () => {
		const r = solve(WEDDING_ROUNDED);
		expect(s3(r.joint)).toBe('0.0126');
		expect(s3(r.jointNot)).toBe('0.0986');
		expect(s3(r.evidence)).toBe('0.111');
		expect(r.posterior).toBeCloseTo(0.11331, 5);
		expect(s3(r.posterior)).toBe('0.113');
	});

	it('the screening test gives 0.0776 = 25/322 (slide 7)', () => {
		const r = solve(SCREENING);
		expect(r.joint).toBeCloseTo(0.008, 15);
		expect(s3(r.jointNot)).toBe('0.095');
		expect(r.jointNot).toBeCloseTo(0.09504, 15);
		expect(r.posterior).toBeCloseTo(25 / 322, 12);
		expect(s3(r.posterior)).toBe('0.0776');
	});

	it('the neutrino detector: odds (1 − ε)/(35ε) (slide 8 notes)', () => {
		const r = solve(NOVA);
		const eps = 0.001;
		expect(r.oddsAgainst).toBeCloseTo((1 - eps) / (35 * eps), 9);
		expect(r.posterior).toBeCloseTo(0.0338491, 6);
		expect(r.evidence).toBeCloseTo(0.0287222, 6);
		for (const [e, post] of [
			[0.5, 0.972222],
			[0.1, 0.795455],
			[0.01, 0.261194]
		]) {
			const x = bayesRule({ prior: e, likelihood: 35 / 36, falseAlarm: 1 / 36 });
			expect(x.posterior).toBeCloseTo(post, 6);
		}
		const even = bayesRule({ prior: 1 / 36, likelihood: 35 / 36, falseAlarm: 1 / 36 });
		expect(even.posterior).toBeCloseTo(0.5, 12);
	});

	it('cavity from toothache gives slide 21’s 0.333 (Probability Review)', () => {
		const r = solve(CAVITY);
		expect(r.posterior).toBeCloseTo(1 / 3, 12);
		expect(r.evidence).toBeCloseTo(0.15, 12);
	});

	it('burglary from the alarm gives 0.374 (computed from the slide 19 CPTs)', () => {
		const r = solve(BURGLARY_ALARM);
		expect(r.evidence).toBeCloseTo(0.002516442, 12);
		expect(r.posterior).toBeCloseTo(0.373551, 6);
	});

	it('gives the complements and the posterior after the opposite evidence', () => {
		const r = bayesRule({ prior: 0.01, likelihood: 0.8, falseAlarm: 0.096 });
		expect(r.miss).toBeCloseTo(0.2, 12);
		expect(r.correctRejection).toBeCloseTo(0.904, 12);
		expect(r.posterior + r.posteriorNot).toBeCloseTo(1, 12);
		expect(r.notEvidence).toBeCloseTo(1 - 0.10304, 12);
		expect(r.posteriorGivenNotE).toBeCloseTo((0.2 * 0.01) / (1 - 0.10304), 12);
		const none = bayesRule({ prior: 0, likelihood: 1, falseAlarm: 0 });
		expect(Number.isNaN(none.posterior)).toBe(true);
		expect(Number.isNaN(none.oddsAgainst)).toBe(true);
		expect(bayesRule({ prior: 0, likelihood: 1, falseAlarm: 0.5 }).oddsAgainst).toBe(Infinity);
	});
});

describe('checkBayesInputs', () => {
	it('flags numbers outside [0, 1] and impossible evidence', () => {
		expect(checkBayesInputs({ prior: 0.5, likelihood: 0.5, falseAlarm: 0.5 })).toEqual([]);
		expect(
			checkBayesInputs({ prior: 1.5, likelihood: 0.5, falseAlarm: NaN }).map((d) => d.message)
		).toEqual([
			'P(h) must be a probability from 0 to 1.',
			'P(e | ¬h) must be a probability from 0 to 1.'
		]);
		expect(checkBayesInputs({ prior: 1, likelihood: 0, falseAlarm: 0.3 })[0].message).toMatch(
			/P\(e\) = 0/
		);
	});
});

describe('natural frequencies', () => {
	it("Marie's wedding: 730 days, 10 rain, 9 forecasts of rain on rainy days, 72 on dry days", () => {
		const n = wholePopulation(exact('5/365'), exact('0.9'), exact('0.1'));
		expect(n).toBe(730);
		const f = naturalFrequencies(solve(WEDDING), n!);
		expect([f.withH, f.hAndE, f.withoutH, f.notHAndE, f.withE].map((x) => Math.round(x))).toEqual([
			10, 9, 720, 72, 81
		]);
		expect(f.whole).toBe(true);
	});

	it('the screening test: 12,500 women, 100 true and 1,188 false positives', () => {
		const n = wholePopulation(exact('0.01'), exact('0.8'), exact('0.096'));
		expect(n).toBe(12_500);
		const f = naturalFrequencies(solve(SCREENING), n!);
		expect(
			[f.withH, f.hAndE, f.notHAndE, f.hAndNotE, f.notHAndNotE].map((x) => Math.round(x))
		).toEqual([125, 100, 1188, 25, 11187]);
		const tenK = naturalFrequencies(solve(SCREENING), 10_000);
		expect(tenK.notHAndE).toBeCloseTo(950.4, 9);
		expect(tenK.whole).toBe(false);
	});

	it('scales small populations up and gives up on huge ones', () => {
		expect(wholePopulation(exact('1/2'), exact('1/2'), exact('1/2'))).toBe(400);
		expect(wholePopulation(exact('1/1000'), exact('35/36'), exact('1/36'))).toBe(36_000);
		expect(wholePopulation(exact('1/9973'), exact('1/9967'), exact('1/9949'))).toBeNull();
		expect(roundPopulation(0.01)).toBe(1000);
		expect(roundPopulation(0.5)).toBe(100);
		expect(roundPopulation(1e-9)).toBe(MAX_POPULATION);
	});
});
