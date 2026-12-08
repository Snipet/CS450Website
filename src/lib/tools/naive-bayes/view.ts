/**
 * What the naïve Bayes tool shows: the model built from the scenario, the
 * classification of the message, and the running products and log sums
 * word by word (the stepper's trace).
 */
import type { Diagnostic } from '$lib/theory/diagnostics';
import {
	SPAM_PARAMETERS,
	classify,
	documentDiagnostics,
	formatLog,
	formatSignificant,
	likelihood,
	parseCorpus,
	tokenize,
	trainNaiveBayes,
	type Classification,
	type NaiveBayesModel,
	type TrainingDocument
} from '$lib/theory/probability';
import type { NaiveBayesScenario } from './presets';

/** Probabilities with three significant digits (tiny ones as 6.64 × 10⁻⁵). */
export const fmt = (x: number): string => formatSignificant(x, 3);
/** Logs with three decimals. */
export const fmtLog = (x: number): string => formatLog(x, 3);

export interface ModelView {
	model: NaiveBayesModel | null;
	documents: TrainingDocument[];
	/** Problems with the training text (null source: the corpus editor). */
	diagnostics: Diagnostic[];
}

/** The model of the scenario: trained on its corpus with its k, or slide 26's parameters. */
export function buildModel(s: NaiveBayesScenario): ModelView {
	if (s.source === 'slide') return { model: SPAM_PARAMETERS, documents: [], diagnostics: [] };
	const { documents, diagnostics } = parseCorpus(s.corpus);
	const ok = !diagnostics.some((d) => d.severity === 'error') && documents.length > 0;
	return { model: ok ? trainNaiveBayes(documents, { k: s.k }) : null, documents, diagnostics };
}

export interface ClassifyView {
	words: string[];
	classification: Classification;
	diagnostics: Diagnostic[];
	/**
	 * Running values per class after 0, 1, …, n known words: the product
	 * P(class) Π P(wᵢ | class) multiplied out (it may underflow to 0) and the
	 * log score log P(class) + Σ log P(wᵢ | class).
	 */
	products: number[][];
	logs: number[][];
}

export function classifyMessage(model: NaiveBayesModel, message: string): ClassifyView {
	const words = tokenize(message);
	const classification = classify(model, words);
	const products = classification.scores.map((sc) => {
		const out = [sc.prior];
		for (const f of sc.factors) out.push(out[out.length - 1] * f);
		return out;
	});
	const logs = classification.scores.map((sc) => {
		const out = [Math.log(sc.prior)];
		for (const f of sc.factors) out.push(out[out.length - 1] + Math.log(f));
		return out;
	});
	return {
		words,
		classification,
		diagnostics: documentDiagnostics(model, message, classification),
		products,
		logs
	};
}

/** Steps: the priors, one per known word, the decision. */
export const stepCount = (v: ClassifyView): number => v.classification.known.length + 2;

/** Known words multiplied in after `step` steps (0 at the priors, n at the decision). */
export const wordsIn = (v: ClassifyView, step: number): number =>
	Math.min(Math.max(step, 0), v.classification.known.length);

/**
 * P(word | class) as computed: "(1 + 1) / (9 + 11) = 0.1" for a trained
 * model (count + k over total words + k·V; "1 / 9 = 0.111" with k = 0), the
 * listed value for given parameters (four decimals, as on slide 26), "—"
 * when the model has none.
 */
export function likelihoodText(model: NaiveBayesModel, i: number, word: string): string {
	const l = likelihood(model, i, word);
	if (!l) return '—';
	// Slide 26 prints its likelihoods with four decimals (0.0080).
	if (model.kind === 'given') return l.value.toFixed(4);
	const k = model.k;
	const total = model.classes[i].words;
	const V = model.vocabulary.length;
	if (k === 0) return `${l.count} / ${total} = ${fmt(l.value)}`;
	const den = k === 1 ? `${total} + ${V}` : `${total} + ${k} × ${V}`;
	return `(${l.count} + ${k}) / (${den}) = ${fmt(l.value)}`;
}

/** Up to `size` rows around the current word, for long messages. */
export function windowAround(n: number, current: number, size = 30): [number, number] {
	if (n <= size) return [0, n];
	const start = Math.max(0, Math.min(n - size, current - Math.floor(size / 2)));
	return [start, start + size];
}
