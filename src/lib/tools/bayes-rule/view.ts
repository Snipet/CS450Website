/**
 * What the Bayes' rule tool shows for a scenario: the parsed inputs with
 * their problems, the result, the derivation lines of slides 4, 6 and 7, and
 * the natural frequencies. Numbers are printed with three significant digits
 * as on the Bayesian Inference slides (0.0776, 0.0126, 0.111).
 */
import type { Diagnostic } from '$lib/theory/diagnostics';
import {
	bayesRule,
	checkBayesInputs,
	formatSignificant,
	naturalFrequencies,
	parseProbability,
	roundPopulation,
	wholePopulation,
	type BayesResult,
	type NaturalFrequencies,
	type ParsedProbability
} from '$lib/theory/probability';
import type { BayesScenario } from './presets';

export type InputKey = 'prior' | 'likelihood' | 'falseAlarm';
export const INPUT_KEYS: readonly InputKey[] = ['prior', 'likelihood', 'falseAlarm'];

/** Three significant digits, as on the slides. */
export const fmt = (x: number): string => formatSignificant(x, 3);

/** "¬rain"; names with spaces or "=" in parentheses: "¬(Cavity = true)". */
export const negate = (name: string): string =>
	/[\s=]/.test(name.trim()) ? `¬(${name.trim()})` : `¬${name.trim()}`;

/** The symbols of a scenario: P(h | e) and friends with the scenario's names. */
export function symbols(s: { h: string; e: string }) {
	const h = s.h.trim();
	const e = s.e.trim();
	const nh = negate(h);
	const ne = negate(e);
	return {
		h,
		e,
		nh,
		ne,
		prior: `P(${h})`,
		notPrior: `P(${nh})`,
		likelihood: `P(${e} | ${h})`,
		falseAlarm: `P(${e} | ${nh})`,
		evidence: `P(${e})`,
		posterior: `P(${h} | ${e})`,
		posteriorNot: `P(${nh} | ${e})`
	};
}

export type Symbols = ReturnType<typeof symbols>;

export interface DerivationLine {
	/** The left-hand side (first line only). */
	lhs: string | null;
	/** A fraction, or a single value. */
	num: string | null;
	den: string | null;
	value: string | null;
	/** What the line does, for labels. */
	title: string;
}

export interface BayesAnalysis {
	sym: Symbols;
	parsed: Record<InputKey, ParsedProbability>;
	/** Input problems by field, and problems with the inputs together. */
	fieldDiagnostics: Record<InputKey, Diagnostic[]>;
	diagnostics: Diagnostic[];
	result: BayesResult | null;
	/** The population used, whether it was chosen automatically, and the counts. */
	population: number;
	automatic: boolean;
	frequencies: NaturalFrequencies | null;
	lines: DerivationLine[];
}

const DECIMAL = /^(\d+(\.\d*)?|\.\d+)$/;

/** A typed number as the derivation shows it: plain decimals as typed, others to 3 significant digits. */
function shown(text: string, value: number): string {
	const t = text.trim();
	return DECIMAL.test(t) ? t : fmt(value);
}

export function analyze(s: BayesScenario): BayesAnalysis {
	const sym = symbols(s);
	const parsed = {
		prior: parseProbability(s.prior, { source: 'prior' }),
		likelihood: parseProbability(s.likelihood, { source: 'likelihood' }),
		falseAlarm: parseProbability(s.falseAlarm, { source: 'falseAlarm' })
	};
	const fieldDiagnostics = {
		prior: parsed.prior.diagnostics,
		likelihood: parsed.likelihood.diagnostics,
		falseAlarm: parsed.falseAlarm.diagnostics
	};
	const ok = INPUT_KEYS.every((k) => parsed[k].value !== null);
	let result: BayesResult | null = null;
	const diagnostics: Diagnostic[] = [];
	if (ok) {
		const inputs = {
			prior: parsed.prior.value!,
			likelihood: parsed.likelihood.value!,
			falseAlarm: parsed.falseAlarm.value!
		};
		diagnostics.push(
			...checkBayesInputs(inputs).map((d) => ({
				...d,
				message: d.message
					.replace('P(e) = 0', `${sym.evidence} = 0`)
					.replace('P(h | e)', sym.posterior)
			}))
		);
		if (!diagnostics.length) result = bayesRule(inputs);
	}
	let population = s.population ?? 1000;
	let automatic = s.population === null;
	if (result && automatic) {
		population =
			wholePopulation(parsed.prior.exact!, parsed.likelihood.exact!, parsed.falseAlarm.exact!) ??
			roundPopulation(result.prior);
	}
	if (!result) automatic = s.population === null;
	const frequencies = result ? naturalFrequencies(result, population) : null;
	return {
		sym,
		parsed,
		fieldDiagnostics,
		diagnostics,
		result,
		population,
		automatic,
		frequencies,
		lines: derivation(s, sym, result)
	};
}

/** The five lines of the slide 7 derivation, numbers filled in when the inputs are valid. */
export function derivation(
	s: BayesScenario,
	sym: Symbols,
	r: BayesResult | null
): DerivationLine[] {
	const num = `${sym.likelihood} ${sym.prior}`;
	const lines: DerivationLine[] = [
		{ lhs: sym.posterior, num, den: sym.evidence, value: null, title: 'Bayes’ rule' },
		{
			lhs: null,
			num,
			den: `${num} + ${sym.falseAlarm} ${sym.notPrior}`,
			value: null,
			title: 'Law of total probability'
		}
	];
	if (!r) {
		lines.push(
			{ lhs: null, num: '—', den: '—', value: null, title: 'The numbers' },
			{ lhs: null, num: '—', den: '—', value: null, title: 'Products' },
			{ lhs: null, num: null, den: null, value: '—', title: 'Posterior' }
		);
		return lines;
	}
	const p = shown(s.prior, r.prior);
	const l = shown(s.likelihood, r.likelihood);
	const f = shown(s.falseAlarm, r.falseAlarm);
	const np = fmt(r.notPrior);
	lines.push(
		{
			lhs: null,
			num: `${l} × ${p}`,
			den: `${l} × ${p} + ${f} × ${np}`,
			value: null,
			title: 'The numbers'
		},
		{
			lhs: null,
			num: fmt(r.joint),
			den: `${fmt(r.joint)} + ${fmt(r.jointNot)}`,
			value: null,
			title: 'Products'
		},
		{ lhs: null, num: null, den: null, value: fmt(r.posterior), title: 'Posterior' }
	);
	return lines;
}

/** Number of derivation steps (one per line). */
export const STEPS = 5;
