/**
 * Tables, splits and questions from Large Language Models shown in the
 * tokenizer tool, each with its slide.
 */
import type { Citation } from '$lib/lectures';

/** Slide 9: the illustrative split of "Tokenization is unbelievably useful" ("·" marks a leading space). */
export const SLIDE_9_SPLIT: readonly string[] = [
	'Token',
	'ization',
	'·is',
	'·un',
	'believ',
	'ably',
	'·useful'
];

/** Slide 9's table: Pieces | Vocabulary | Sequence length | New words? */
export const PIECES_TABLE: readonly {
	pieces: string;
	vocabulary: string;
	length: string;
	newWords: string;
	key: 'letters' | 'words' | 'subwords';
}[] = [
	{ key: 'letters', pieces: 'Letters', vocabulary: 'tiny', length: 'very long', newWords: 'yes' },
	{ key: 'words', pieces: 'Whole words', vocabulary: 'huge', length: 'short', newWords: 'no' },
	{
		key: 'subwords',
		pieces: 'Subwords',
		vocabulary: '~50,000',
		length: 'medium',
		newWords: 'yes (split up)'
	}
];

/** Slide 11's rules of thumb. */
export const RULES_OF_THUMB: readonly { value: string; text: string }[] = [
	{ value: '~4', text: 'characters per token (English)' },
	{ value: '~75', text: 'words ≈ 100 tokens' },
	{ value: '50,257', text: 'tokens in GPT-2’s vocabulary' }
];

export interface Question {
	id: string;
	question: string;
	cite: Citation;
	answer: string;
	preset?: { id: string; label: string };
}

export const QUESTIONS: readonly Question[] = [
	{
		id: 'ids',
		question: 'Why not feed raw token IDs to the network?',
		cite: { deck: 'llm', slide: 22 },
		answer:
			'A token ID is an arbitrary label with no notion of similarity: id 4 is not “closer” to id 5 than to id 900. Embeddings give each token a learned vector, so tokens used in similar contexts get similar numbers.'
	},
	{
		id: 'position',
		question: 'Why does the model need position information?',
		cite: { deck: 'llm', slide: 22 },
		answer:
			'Attention alone ignores word order: it treats the inputs as a bag of vectors, so “dog bites man” and “man bites dog” would look the same. Adding a position vector to each token embedding makes them differ.'
	},
	{
		id: 'tie',
		question: 'Why does step 2 of the slide merge ab and not Za?',
		cite: { deck: 'llm', slide: 10 },
		answer:
			'Both pairs occur twice in ZabdZabac; the slide does not say how ties are broken. Preferring pairs of single characters over pairs with merged tokens picks ab, as the slide does; taking the first pair in the text picks Za and gives YbdYbac, then XdXac.',
		preset: { id: 'slide-10-first', label: 'The same text, tie to the first pair' }
	},
	{
		id: 'subwords',
		question: 'Why subwords rather than letters or whole words?',
		cite: { deck: 'llm', slide: 9 },
		answer:
			'Letters make sequences very long; whole words need a huge vocabulary and cannot handle new words, names or typos. Subwords are the compromise: common words are single tokens and rare words are split into pieces.'
	}
];
