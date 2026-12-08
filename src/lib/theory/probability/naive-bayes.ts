/**
 * Naïve Bayes document classification with a bag of words (Bayesian
 * Inference and Naïve Bayes, slides 12–30):
 *
 *   P(class | document) ∝ P(class) Π P(wᵢ | class)
 *   L(class | document) = log P(class) + Σ log P(wᵢ | class)   (slide 30)
 *
 * Parameters are estimated from labeled training documents (slide 27):
 * P(word | class) = (count + k) / (total words in the class + k·V), with
 * k = 1 Laplacian smoothing (slide 28) and k = 0 the maximum likelihood
 * estimate. Conventions where the slides are silent:
 *
 * - Words are lower-cased runs of letters and digits (inner apostrophes
 *   kept); other characters separate words. Each occurrence counts.
 * - V is the number of distinct words in all training documents.
 * - The prior P(class) is the fraction of training documents in the class.
 * - A test word that never occurs in training (or, for given parameters, has
 *   no value for some class) is left out of every class's product.
 * - log is the natural logarithm; every base picks the same class.
 * - Ties (equal scores) go to the class with the larger prior, then to the
 *   class listed first. (Slide 15 labels a message spam only if
 *   P(spam | message) > P(¬spam | message); with the larger prior on ¬spam
 *   the two rules agree.)
 */
import type { HighlightToken } from '$lib/components/ui/types';
import type { Diagnostic } from '../diagnostics';
import { approxEqual } from './numbers';

export const MAX_DOCUMENTS = 100;
export const MAX_CLASSES = 6;
export const MAX_LABEL = 24;
export const MAX_CORPUS_TEXT = 20_000;
export const MAX_TEST_TEXT = 20_000;
export const MAX_K = 10;

const WORD = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;

/** The words of a text, lower-cased, in order (the bag of words keeps every occurrence). */
export function tokenize(text: string): string[] {
	return (text.toLowerCase().match(WORD) ?? []).map((w) => w.replace(/’/g, "'"));
}

/** Word counts in order of first appearance. */
export function countWords(tokens: readonly string[]): Map<string, number> {
	const m = new Map<string, number>();
	for (const t of tokens) m.set(t, (m.get(t) ?? 0) + 1);
	return m;
}

// ---------------------------------------------------------------------------
// Training corpus text: one document per line, "class: text"
// ---------------------------------------------------------------------------

export interface TrainingDocument {
	label: string;
	text: string;
	words: string[];
	/** Offset of the document's line in the corpus text. */
	start: number;
	end: number;
}

/**
 * Parses training documents, one per line as `class: words of the document`.
 * Blank lines and lines starting with `#` are skipped. Errors: a line without
 * a class and colon, an empty or long class name, too many documents,
 * classes or characters.
 */
export function parseCorpus(text: string): {
	documents: TrainingDocument[];
	diagnostics: Diagnostic[];
} {
	const diagnostics: Diagnostic[] = [];
	const documents: TrainingDocument[] = [];
	const err = (message: string, start?: number, end?: number) =>
		diagnostics.push({
			severity: 'error',
			message,
			span: start === undefined ? undefined : { start, end: end ?? start + 1, source: null }
		});
	if (text.length > MAX_CORPUS_TEXT) {
		err(
			`The training text is too long (at most ${MAX_CORPUS_TEXT.toLocaleString('en-US')} characters).`
		);
		return { documents, diagnostics };
	}
	const labels: string[] = [];
	let start = 0;
	while (start <= text.length) {
		let end = text.indexOf('\n', start);
		if (end < 0) end = text.length;
		const line = text.slice(start, end).replace(/\r$/, '');
		const lead = line.length - line.trimStart().length;
		const body = line.trim();
		const lineEnd = start + line.length;
		if (body && !body.startsWith('#')) {
			const colon = body.indexOf(':');
			if (colon < 0) {
				err(
					'Start each document with its class and a colon, e.g. “spam: win money now”.',
					start + lead,
					lineEnd
				);
			} else {
				const label = body.slice(0, colon).trim();
				const labelStart = start + lead;
				if (!label)
					err('The class name before the colon is empty.', labelStart, labelStart + colon + 1);
				else if (label.length > MAX_LABEL)
					err(`Class names have at most ${MAX_LABEL} characters.`, labelStart, labelStart + colon);
				else if (documents.length >= MAX_DOCUMENTS) {
					err(`At most ${MAX_DOCUMENTS} training documents.`, labelStart, lineEnd);
					break;
				} else {
					if (!labels.includes(label)) {
						if (labels.length >= MAX_CLASSES) {
							err(`At most ${MAX_CLASSES} classes.`, labelStart, labelStart + colon);
							start = end + 1;
							continue;
						}
						labels.push(label);
					}
					const docText = body.slice(colon + 1);
					const words = tokenize(docText);
					if (!words.length)
						diagnostics.push({
							severity: 'warning',
							message: `This ${label} document has no words.`,
							span: { start: labelStart, end: lineEnd, source: null }
						});
					documents.push({ label, text: docText.trim(), words, start: labelStart, end: lineEnd });
				}
			}
		}
		start = end + 1;
	}
	if (!diagnostics.some((d) => d.severity === 'error')) {
		if (!documents.length)
			err('Write one training document per line: its class, a colon, then its text.');
		else if (labels.length < 2)
			diagnostics.push({
				severity: 'warning',
				message: `Every document is in the class “${labels[0]}”; add documents of another class to compare classes.`
			});
	}
	return { documents, diagnostics };
}

// ---------------------------------------------------------------------------
// Models
// ---------------------------------------------------------------------------

export interface TrainedClass {
	name: string;
	/** Training documents in the class. */
	documents: number;
	/** Total words (occurrences) in the class's documents. */
	words: number;
	/** Occurrences of each word in the class's documents. */
	counts: Map<string, number>;
	/** P(class): the class's share of the training documents. */
	prior: number;
}

export interface TrainedModel {
	kind: 'trained';
	classes: TrainedClass[];
	/** Distinct training words in order of first appearance; V = its length. */
	vocabulary: string[];
	/** The vocabulary as a set. */
	words: ReadonlySet<string>;
	/** The smoothing constant: 1 for Laplacian smoothing, 0 for the ML estimate. */
	k: number;
	documents: number;
}

export interface GivenClass {
	name: string;
	prior: number;
	/** P(word | class) for the listed words only. */
	likelihoods: ReadonlyMap<string, number>;
}

/** Parameters given directly, as on slide 26 (priors and the top words of each class). */
export interface GivenModel {
	kind: 'given';
	classes: GivenClass[];
}

export type NaiveBayesModel = TrainedModel | GivenModel;

/** Counts, priors and vocabulary from labeled documents (classes in order of first appearance). */
export function trainNaiveBayes(
	documents: readonly { label: string; words: readonly string[] }[],
	options: { k?: number } = {}
): TrainedModel {
	const k = options.k ?? 1;
	const classes: TrainedClass[] = [];
	const vocabulary: string[] = [];
	const seen = new Set<string>();
	for (const d of documents) {
		let c = classes.find((x) => x.name === d.label);
		if (!c) {
			c = { name: d.label, documents: 0, words: 0, counts: new Map(), prior: 0 };
			classes.push(c);
		}
		c.documents++;
		for (const w of d.words) {
			c.words++;
			c.counts.set(w, (c.counts.get(w) ?? 0) + 1);
			if (!seen.has(w)) {
				seen.add(w);
				vocabulary.push(w);
			}
		}
	}
	for (const c of classes) c.prior = documents.length ? c.documents / documents.length : 0;
	return { kind: 'trained', classes, vocabulary, words: seen, k, documents: documents.length };
}

export const classNames = (model: NaiveBayesModel): string[] => model.classes.map((c) => c.name);

export interface Likelihood {
	value: number;
	/** Trained models: occurrences of the word in the class's documents. */
	count?: number;
	/** Trained models: value = (count + k) / denominator, denominator = total words + k·V. */
	denominator?: number;
}

/**
 * P(word | class i), or null when the model has no value for the word (not in
 * the training vocabulary; for given parameters, not listed for the class).
 */
export function likelihood(model: NaiveBayesModel, i: number, word: string): Likelihood | null {
	if (model.kind === 'given') {
		const v = model.classes[i]?.likelihoods.get(word);
		return v === undefined ? null : { value: v };
	}
	const c = model.classes[i];
	if (!c || !model.words.has(word)) return null;
	const count = c.counts.get(word) ?? 0;
	const denominator = c.words + model.k * model.vocabulary.length;
	return { value: denominator > 0 ? (count + model.k) / denominator : 0, count, denominator };
}

/** Whether every class has a value for the word (so it enters the products). */
export function isKnown(model: NaiveBayesModel, word: string): boolean {
	return model.classes.every((_, i) => likelihood(model, i, word) !== null);
}

export interface ClassScore {
	name: string;
	prior: number;
	/** P(wᵢ | class) for each known word of the document, in order. */
	factors: number[];
	/** P(class) Π P(wᵢ | class) multiplied out in floating point (may underflow to 0). */
	product: number;
	/** L(class | document) = log P(class) + Σ log P(wᵢ | class) (natural log). */
	logScore: number;
	/** P(class | document), normalized over the classes (from the log scores). */
	posterior: number;
	/** The product is 0 only because it underflowed (the log score is finite). */
	underflow: boolean;
}

export interface Classification {
	/** Words of the document that enter the products, in order. */
	known: string[];
	/** Words left out (no value for some class), in order of first appearance, with counts. */
	unknown: { word: string; count: number }[];
	scores: ClassScore[];
	/** Index of the chosen class. */
	best: number;
	/** Classes whose scores tie with the best one (best included); length 1 without a tie. */
	tied: number[];
}

const sameScore = (a: number, b: number) =>
	a === b || (Number.isFinite(a) && Number.isFinite(b) && approxEqual(a, b, 1e-12));

/** Scores, posteriors and the MAP class of a document (its words, in order). */
export function classify(model: NaiveBayesModel, words: readonly string[]): Classification {
	const known: string[] = [];
	const unknownCounts = new Map<string, number>();
	for (const w of words) {
		if (isKnown(model, w)) known.push(w);
		else unknownCounts.set(w, (unknownCounts.get(w) ?? 0) + 1);
	}
	const raw = model.classes.map((c, i) => {
		const factors = known.map((w) => likelihood(model, i, w)!.value);
		let product = c.prior;
		let logScore = Math.log(c.prior);
		for (const f of factors) {
			product *= f;
			logScore += Math.log(f);
		}
		return { name: c.name, prior: c.prior, factors, product, logScore };
	});
	const top = Math.max(...raw.map((r) => r.logScore));
	const exps = raw.map((r) => (Number.isFinite(top) ? Math.exp(r.logScore - top) : NaN));
	const z = exps.reduce((s, x) => s + x, 0);
	const scores: ClassScore[] = raw.map((r, i) => ({
		...r,
		posterior: z > 0 ? exps[i] / z : NaN,
		underflow: r.product === 0 && Number.isFinite(r.logScore)
	}));
	// MAP class: the largest log score; ties to the larger prior, then the first listed.
	let best = 0;
	for (let i = 1; i < scores.length; i++) {
		const a = scores[i];
		const b = scores[best];
		if (sameScore(a.logScore, b.logScore)) {
			if (a.prior > b.prior) best = i;
		} else if (a.logScore > b.logScore || Number.isNaN(b.logScore)) best = i;
	}
	const tied = scores.flatMap((s, i) => (sameScore(s.logScore, scores[best].logScore) ? [i] : []));
	return {
		known,
		unknown: [...unknownCounts].map(([word, count]) => ({ word, count })),
		scores,
		best,
		tied
	};
}

export interface WordWeight {
	word: string;
	/** Occurrences in the document. */
	count: number;
	/** P(word | class) per class. */
	likelihoods: number[];
	/** count × log P(word | class) per class: what the word adds to each log score. */
	contributions: number[];
	/** Class with the largest P(word | class) (first on ties). */
	favors: number;
	/**
	 * How much the word separates the classes: count × (log of the largest
	 * P(word | class) − log of the second largest). 0 when it favors none.
	 */
	weight: number;
}

/** The document's known words with their pull toward each class, heaviest first. */
export function wordWeights(model: NaiveBayesModel, words: readonly string[]): WordWeight[] {
	const counts = countWords(words.filter((w) => isKnown(model, w)));
	const out = [...counts].map(([word, count]) => {
		const likelihoods = model.classes.map((_, i) => likelihood(model, i, word)!.value);
		const logs = likelihoods.map((p) => Math.log(p));
		const order = logs.map((_, i) => i).sort((a, b) => logs[b] - logs[a] || a - b);
		const gap = order.length > 1 ? logs[order[0]] - logs[order[1]] : 0;
		return {
			word,
			count,
			likelihoods,
			contributions: logs.map((l) => count * l),
			favors: order[0],
			weight: Number.isFinite(gap) ? count * gap : Infinity
		};
	});
	return out.sort((a, b) => b.weight - a.weight);
}

/** The `n` words with the largest P(word | class), ties in vocabulary order (slide 26's lists). */
export function topWords(
	model: NaiveBayesModel,
	i: number,
	n = 8
): { word: string; value: number }[] {
	const words =
		model.kind === 'given' ? [...(model.classes[i]?.likelihoods.keys() ?? [])] : model.vocabulary;
	return words
		.map((word) => ({ word, value: likelihood(model, i, word)?.value ?? 0 }))
		.sort((a, b) => b.value - a.value)
		.slice(0, n);
}

/** Problems with a test document: too long, no words, words left out of the products. */
export function documentDiagnostics(
	model: NaiveBayesModel,
	text: string,
	classification: Classification
): Diagnostic[] {
	const out: Diagnostic[] = [];
	if (text.length > MAX_TEST_TEXT)
		out.push({
			severity: 'error',
			message: `The message is too long (at most ${MAX_TEST_TEXT.toLocaleString('en-US')} characters).`
		});
	else if (!tokenize(text).length)
		out.push({ severity: 'info', message: 'The message has no words: only the priors decide.' });
	if (classification.unknown.length) {
		const list = classification.unknown.slice(0, 8).map((u) => `“${u.word}”`);
		const more =
			classification.unknown.length > 8 ? ` and ${classification.unknown.length - 8} more` : '';
		out.push({
			severity: 'info',
			message:
				model.kind === 'trained'
					? `Not in the training vocabulary, so left out of every product: ${list.join(', ')}${more}.`
					: `Not listed for every class, so left out of every product: ${list.join(', ')}${more}.`
		});
	}
	return out;
}

/** Token colors for the training text: comments, class names and their colons. */
export function highlightCorpus(text: string): HighlightToken[] {
	const out: HighlightToken[] = [];
	let start = 0;
	while (start <= text.length) {
		let end = text.indexOf('\n', start);
		if (end < 0) end = text.length;
		const line = text.slice(start, end);
		const lead = line.length - line.trimStart().length;
		const body = line.trim();
		if (body.startsWith('#')) out.push({ from: start + lead, to: end, className: 'hl-comment' });
		else {
			const colon = line.indexOf(':');
			if (colon > lead) {
				out.push({ from: start + lead, to: start + colon, className: 'hl-keyword' });
				out.push({ from: start + colon, to: start + colon + 1, className: 'hl-operator' });
			}
		}
		start = end + 1;
	}
	return out;
}
