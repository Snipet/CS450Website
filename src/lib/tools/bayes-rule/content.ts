/**
 * Statements and questions from Bayesian Inference and Naïve Bayes (and the
 * Bayesian Networks question the "burglary" preset answers), shown under the
 * Bayes' rule tool.
 */
import type { Citation } from '$lib/lectures';

export interface Note {
	id: string;
	title: string;
	cite: Citation;
	points: readonly string[];
}

export const NOTES: readonly Note[] = [
	{
		id: 'rule',
		title: 'Bayes’ rule',
		cite: { deck: 'bayes-inference', slide: 2 },
		points: [
			'The product rule gives two ways to factor a joint probability: P(A, B) = P(A | B) P(B) = P(B | A) P(A).',
			'Therefore P(A | B) = P(B | A) P(A) / P(B).',
			'A is an unobservable aspect of the world (the query); B is the observable evidence.',
			'P(A) is the prior and P(A | B) is the posterior: beliefs about A are updated with the evidence B.'
		]
	},
	{
		id: 'diagnostic',
		title: 'Diagnostic and causal probabilities',
		cite: { deck: 'bayes-inference', slide: 2 },
		points: [
			'A causal probability goes from cause to effect: P(Toothache = true | Cavity = true).',
			'A diagnostic probability goes from effect to cause: P(Cavity = true | Toothache = true).',
			'Bayes’ rule gets the diagnostic probability from the causal one.'
		]
	},
	{
		id: 'total',
		title: 'Law of total probability',
		cite: { deck: 'bayes-inference', slide: 5 },
		points: [
			'P(X = x) = Σᵢ P(X = x, Y = yᵢ) = Σᵢ P(X = x | Y = yᵢ) P(Y = yᵢ).',
			'With Y ∈ {h, ¬h} it gives the denominator of Bayes’ rule: P(e) = P(e | h) P(h) + P(e | ¬h) P(¬h).'
		]
	},
	{
		id: 'map',
		title: 'Posterior, likelihood, prior',
		cite: { deck: 'bayes-inference', slide: 11 },
		points: [
			'P(x | e) ∝ P(e | x) P(x): the posterior is proportional to the likelihood times the prior.',
			'P(e) does not depend on x, so the value of X with the highest posterior (the MAP decision) has the largest P(e | x) P(x).'
		]
	}
];

export interface Question {
	id: string;
	question: string;
	answer: string;
	cite: Citation;
	preset?: { id: string; label: string };
}

export const QUESTIONS: readonly Question[] = [
	{
		id: 'useful',
		question: 'Bayes’ rule: why is this useful?',
		answer:
			'It updates beliefs about A based on evidence B (from the prior P(A) to the posterior P(A | B)), and it gets a diagnostic probability from a causal probability, e.g. P(Cavity = true | Toothache = true) from P(Toothache = true | Cavity = true).',
		cite: { deck: 'bayes-inference', slide: 2 },
		preset: { id: 'cavity', label: 'Cavity from toothache' }
	},
	{
		id: 'wedding',
		question: 'What is the probability that it will rain on Marie’s wedding?',
		answer:
			'0.111, exactly 1/9: P(rain | predict) = 0.9 × 5/365 / (0.9 × 5/365 + 0.1 × 360/365) = 4.5 / 40.5. Slide 6 writes the numbers with the rounded prior 0.014 (0.9 × 0.014 / (0.9 × 0.014 + 0.1 × 0.986)), which gives 0.113. Rain is still unlikely: rain is rare, and forecasts of rain on dry days outnumber those on rainy days.',
		cite: { deck: 'bayes-inference', slide: 6 },
		preset: { id: 'wedding', label: 'Marie’s wedding' }
	},
	{
		id: 'screening',
		question: 'What is the probability that she actually has breast cancer?',
		answer:
			'0.0776: P(cancer | positive) = 0.8 × 0.01 / (0.8 × 0.01 + 0.096 × 0.99) = 0.008 / (0.008 + 0.095).',
		cite: { deck: 'bayes-inference', slide: 7 },
		preset: { id: 'screening', label: 'Screening test' }
	},
	{
		id: 'nova',
		question: 'The detector says yes. Has the sun gone nova?',
		answer:
			'P(¬nova | yes) / P(nova | yes) = (1/36)(1 − ε) / ((35/36) ε) = (1 − ε)/(35ε): for any small prior ε the sun almost certainly has not exploded. (The slide gives no number.)',
		cite: { deck: 'bayes-inference', slide: 8 },
		preset: { id: 'nova', label: 'Has the sun gone nova?' }
	},
	{
		id: 'burglary',
		question: 'Suppose the alarm went off. What is the probability of burglary?',
		answer:
			'About 0.374 with the slide 19 CPTs (computed; the slides do not answer it): P(b | a) = 0.94002 × 0.001 / (0.94002 × 0.001 + 0.001578 × 0.999).',
		cite: { deck: 'bayes-nets', slide: 6 },
		preset: { id: 'burglary', label: 'Burglary from the alarm' }
	}
];
