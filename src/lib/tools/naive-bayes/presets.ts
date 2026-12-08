/**
 * Presets for the naïve Bayes tool: slide 26's spam parameters with
 * messages made of its listed words, the slides' three messages as a tiny
 * training set, and a small made-up corpus for counting by hand (with and
 * without smoothing, and a long message whose product underflows).
 */
import type { Preset } from '$lib/components/ui/types';
import { SLIDE_MESSAGES } from '$lib/theory/probability';

export type ModelSource = 'trained' | 'slide';

export interface NaiveBayesScenario {
	source: ModelSource;
	/** Training documents, one per line: "class: text". */
	corpus: string;
	/** Smoothing constant k: 1 is Laplacian smoothing, 0 the maximum likelihood estimate. */
	k: number;
	/** The message to classify. */
	message: string;
}

/** A small corpus made up for this tool (the slides give no training counts). */
export const HAND_CORPUS = `# A small made-up corpus: class, colon, document
spam: win money now
spam: win a free prize at noon
¬spam: lunch money at noon
¬spam: meeting at noon today
`;

const UNDERFLOW_MESSAGE = Array.from({ length: 250 }, () => 'win money now').join(' ');

const scenario = (p: Partial<NaiveBayesScenario>): NaiveBayesScenario => ({
	source: 'trained',
	corpus: HAND_CORPUS,
	k: 1,
	message: '',
	...p
});

const SLIDE = 'Slide 26 parameters';
const TRAIN = 'Training on documents';

export const NAIVE_BAYES_PRESETS: readonly Preset<NaiveBayesScenario>[] = [
	{
		id: 'spam-slide',
		group: SLIDE,
		label: 'Spam: “the to and”',
		description:
			'Priors spam 0.33, ¬spam 0.67 and the word likelihoods of slide 26. The two to- and and-factors favor spam, but the prior and “the” favor ¬spam: L(spam) = −13.914, L(¬spam) = −13.140.',
		cite: { deck: 'bayes-inference', slide: 26 },
		value: scenario({ source: 'slide', message: 'the to and' })
	},
	{
		id: 'spam-slide-long',
		group: SLIDE,
		label: 'Spam: seven listed words',
		description:
			'“the and a to of with from”: the products are about 4.4 × 10⁻¹⁵ and 2.7 × 10⁻¹⁴, so the log form is easier to read: −33.048 against −31.242.',
		cite: { deck: 'bayes-inference', slide: [29, 30] },
		value: scenario({ source: 'slide', message: 'the and a to of with from' })
	},
	{
		id: 'spam-slide-unlisted',
		group: SLIDE,
		label: 'Spam: words without values',
		description:
			'“you” is listed only for spam and “2002” only for ¬spam (the slide’s lists end in “...”), so both are left out of the products.',
		cite: { deck: 'bayes-inference', slide: 26 },
		value: scenario({ source: 'slide', message: 'you and the 2002 offer' })
	},
	{
		id: 'hand-corpus',
		group: TRAIN,
		label: 'Counting by hand, Laplacian smoothing',
		description:
			'Four short documents (made up). With k = 1, P(now | ¬spam) = (0 + 1) / (8 + 11) = 1/19, and “money at noon now” goes to ¬spam.',
		cite: { deck: 'bayes-inference', slide: [27, 28] },
		value: scenario({ message: 'money at noon now' })
	},
	{
		id: 'no-smoothing',
		group: TRAIN,
		label: 'Counting by hand, no smoothing (k = 0)',
		description:
			'The maximum likelihood estimate: “now” never occurs in ¬spam, so P(now | ¬spam) = 0 and P(¬spam | message) = 0 whatever the other words say. Spam wins with certainty.',
		cite: { deck: 'bayes-inference', slide: [27, 28] },
		value: scenario({ k: 0, message: 'money at noon now' })
	},
	{
		id: 'underflow',
		group: TRAIN,
		label: 'A long message: underflow',
		description:
			'750 words: the products fall below the smallest floating-point number and print as 0, while the log scores stay finite and still pick a class.',
		cite: { deck: 'bayes-inference', slide: 30 },
		value: scenario({ message: UNDERFLOW_MESSAGE })
	},
	{
		id: 'slide-messages',
		group: TRAIN,
		label: 'The slides’ three messages',
		description:
			'The two spam messages and the one non-spam message of slides 9, 15 and 17 as training documents (the slides give no counts for them). The message to classify is this tool’s.',
		cite: { deck: 'bayes-inference', slide: [15, 17] },
		value: scenario({ corpus: SLIDE_MESSAGES, message: 'I plugged it in but nothing happened' })
	}
];

export const presetById = (id: string): Preset<NaiveBayesScenario> | undefined =>
	NAIVE_BAYES_PRESETS.find((p) => p.id === id);

/** The preset with these settings (the corpus and k only matter for trained models). */
export function matchPreset(s: NaiveBayesScenario): Preset<NaiveBayesScenario> | undefined {
	return NAIVE_BAYES_PRESETS.find(
		(p) =>
			p.value.source === s.source &&
			p.value.message === s.message &&
			(s.source === 'slide' || (p.value.corpus === s.corpus && p.value.k === s.k))
	);
}
