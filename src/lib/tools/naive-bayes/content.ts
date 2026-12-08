/**
 * Statements from Bayesian Inference and Naïve Bayes shown under the naïve
 * Bayes tool, and the conventions the tool adds where the slides are silent.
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
		id: 'model',
		title: 'Naïve Bayes model',
		cite: { deck: 'bayes-inference', slide: [12, 14] },
		points: [
			'Observations E₁, …, Eₙ give evidence about a hypothesis X: P(X = x | E₁ = e₁, …, Eₙ = eₙ) ∝ P(X = x) P(E₁ = e₁, …, Eₙ = eₙ | X = x).',
			'The features are assumed conditionally independent given the hypothesis: P(E₁ = e₁, …, Eₙ = eₙ | X = x) = Πᵢ P(Eᵢ = eᵢ | X = x).',
			'MAP decision: x̂ = argmaxₓ P(x) Πᵢ P(eᵢ | x).'
		]
	},
	{
		id: 'bag',
		title: 'Bag of words',
		cite: { deck: 'bayes-inference', slide: [15, 18] },
		points: [
			'Assign a document to the class with the highest posterior P(class | document) ∝ P(document | class) P(class); classify a message as spam if P(spam | message) > P(¬spam | message).',
			'The document is a sequence of words (w₁, …, wₙ); their order is not important, and each word is conditionally independent of the others given the class.',
			'P(document | class) = P(w₁, …, wₙ | class) = Πᵢ P(wᵢ | class).'
		]
	},
	{
		id: 'estimation',
		title: 'Parameter estimation and smoothing',
		cite: { deck: 'bayes-inference', slide: [27, 28] },
		points: [
			'Maximum likelihood: P(word | class) = (# of occurrences of this word in docs from this class) / (total # of words in docs from this class).',
			'Laplacian smoothing: pretend you have seen every vocabulary word one more time than you actually did: P(word | class) = (# occurrences + 1) / (total # of words + V), V the number of unique words.',
			'Add-k smoothing uses k instead of 1: (# occurrences + k) / (total # of words + k·V). k = 0 is the maximum likelihood estimate.'
		]
	},
	{
		id: 'logs',
		title: 'Log probabilities',
		cite: { deck: 'bayes-inference', slide: 30 },
		points: [
			'L(class | document) = log P(class) + Σᵢ log P(wᵢ | class).',
			'Working with logs can help to avoid underflow; it picks the same class.'
		]
	}
];

/** The tool's choices where the slides leave them open. */
export const CONVENTIONS: readonly string[] = [
	'Words are lower-cased runs of letters and digits (apostrophes inside a word are kept); every occurrence counts.',
	'P(class) is the fraction of training documents in the class (the slides give no formula for the prior).',
	'V is the number of different words in all the training documents.',
	'A word of the message that never occurs in training (or, with slide 26’s parameters, is not listed for every class) is left out of every product.',
	'log is the natural logarithm; any base picks the same class.',
	'Equal scores go to the class with the larger prior, then to the class listed first. With the larger prior on ¬spam this agrees with slide 15’s rule P(spam | message) > P(¬spam | message).'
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
		id: 'parameters',
		question: 'How do we obtain the values of the parameters P(word | class) and P(class)?',
		answer:
			'From a training set of labeled samples from both classes: P(word | class) = occurrences of the word in the class’s documents over the total words in them (the maximum likelihood estimate), smoothed so unseen words do not get probability 0.',
		cite: { deck: 'bayes-inference', slide: [26, 28] },
		preset: { id: 'hand-corpus', label: 'Counting by hand, Laplacian smoothing' }
	},
	{
		id: 'smoothing',
		question: 'Why smooth the estimates?',
		answer:
			'To deal with words that were never seen, or seen too few times, in a class: without smoothing a single unseen word makes the whole product 0 for that class.',
		cite: { deck: 'bayes-inference', slide: 28 },
		preset: { id: 'no-smoothing', label: 'Counting by hand, no smoothing (k = 0)' }
	},
	{
		id: 'logs',
		question: 'Why work with logs of probabilities?',
		answer:
			'A product of many small probabilities underflows (becomes 0 in floating point); the sum of logs does not, and the largest log score is the largest posterior.',
		cite: { deck: 'bayes-inference', slide: 30 },
		preset: { id: 'underflow', label: 'A long message: underflow' }
	},
	{
		id: 'order',
		question: 'True or false: in the bag-of-words model the order of the words matters.',
		answer: 'False: the order of the words in the document is not important.',
		cite: { deck: 'bayes-inference', slide: 17 }
	}
];
