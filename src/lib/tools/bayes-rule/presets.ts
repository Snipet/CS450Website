/**
 * Presets for the Bayes' rule tool: the worked problems of Bayesian Inference
 * and Naïve Bayes (slides 3–8), and two problems built from other decks'
 * numbers. Each carries the problem as stated and notes on the slides'
 * rounding.
 */
import type { Preset } from '$lib/components/ui/types';
import {
	BURGLARY_ALARM,
	CAVITY,
	NOVA,
	SCREENING,
	WEDDING,
	WEDDING_ROUNDED,
	type BayesProblemText
} from '$lib/theory/probability';

/** What a preset sets: the names, the three typed probabilities and the population (null: automatic). */
export interface BayesScenario extends BayesProblemText {
	population: number | null;
}

export interface BayesPreset extends Preset<BayesScenario> {
	/** The problem as the slide states it. */
	statement: string;
	/** What the slide prints and how it differs from the tool's numbers. */
	note?: string;
	/** Population noun for natural frequencies ("days", "women"). */
	cases: string;
}

const scenario = (p: BayesProblemText, population: number | null = null): BayesScenario => ({
	...p,
	population
});

const SLIDES = 'Worked problems';
const MORE = 'From other decks';

export const BAYES_PRESETS: readonly BayesPreset[] = [
	{
		id: 'wedding',
		group: SLIDES,
		label: 'Marie’s wedding',
		description:
			'P(rain) = 5/365, P(predict | rain) = 0.9, P(predict | ¬rain) = 0.1: the posterior P(rain | predict) is 1/9 = 0.111.',
		cite: { deck: 'bayes-inference', slide: [3, 6] },
		statement:
			'Marie is getting married tomorrow, at an outdoor ceremony in the desert. In recent years, it has rained only 5 days each year (5/365 = 0.014). Unfortunately, the weatherman has predicted rain for tomorrow. When it actually rains, the weatherman correctly forecasts rain 90% of the time. When it doesn’t rain, he incorrectly forecasts rain 10% of the time. What is the probability that it will rain on Marie’s wedding?',
		note: 'Slide 6 prints 0.9×0.014 / (0.9×0.014 + 0.1×0.986) = 0.0126 / (0.0126 + 0.0986) = 0.111. Its intermediate numbers use the rounded prior 0.014, which gives 0.113; its result 0.111 is the exact value 1/9 from P(rain) = 5/365, used here.',
		cases: 'days',
		value: scenario(WEDDING)
	},
	{
		id: 'wedding-rounded',
		group: SLIDES,
		label: 'Marie’s wedding, prior rounded to 0.014',
		description:
			'The slide’s intermediate numbers: 0.0126 / (0.0126 + 0.0986). With the rounded prior the quotient is 0.113, not the 0.111 printed on slide 6.',
		cite: { deck: 'bayes-inference', slide: 6 },
		statement: 'The wedding problem with P(rain) rounded to 0.014, as in the numbers of slide 6.',
		note: 'Slide 6 prints 0.0126 / (0.0126 + 0.0986) = 0.111, but 0.0126 / 0.1112 = 0.113. The 0.111 on the slide is the exact answer with P(rain) = 5/365 (the “Marie’s wedding” preset).',
		cases: 'days',
		value: scenario(WEDDING_ROUNDED)
	},
	{
		id: 'screening',
		group: SLIDES,
		label: 'Screening test',
		description:
			'P(cancer) = 0.01, P(positive | cancer) = 0.8, P(positive | ¬cancer) = 0.096: P(cancer | positive) = 0.0776.',
		cite: { deck: 'bayes-inference', slide: 7 },
		statement:
			'1% of women at age forty who participate in routine screening have breast cancer. 80% of women with breast cancer will get positive mammographies. 9.6% of women without breast cancer will also get positive mammographies. A woman in this age group had a positive mammography in a routine screening. What is the probability that she actually has breast cancer?',
		note: 'Slide 7 prints 0.096×0.99 as 0.095 (rounded from 0.09504); its result 0.0776 comes from the unrounded 0.09504 (0.095 would give 0.0777).',
		cases: 'women',
		value: scenario(SCREENING)
	},
	{
		id: 'nova',
		group: SLIDES,
		label: 'Has the sun gone nova?',
		description:
			'A detector that lies when two dice both come up six: P(yes | nova) = 35/36, P(yes | ¬nova) = 1/36. With a small prior ε the posterior stays small.',
		cite: { deck: 'bayes-inference', slide: 8 },
		statement:
			'A neutrino detector measures whether the sun has gone nova. Then it rolls two dice; if they both come up six, it lies, otherwise it tells the truth. Asked whether the sun has gone nova, it says yes. With a prior P(nova) = ε, how likely is a nova?',
		note: 'The slide keeps the prior as ε and writes the posterior odds P(¬nova | yes) / P(nova | yes) = (1 − ε)/(35ε). ε = 1/1000 is this tool’s choice; edit P(nova) to try others (the posterior is 1/2 at ε = 1/36).',
		cases: 'cases',
		value: scenario(NOVA)
	},
	{
		id: 'cavity',
		group: MORE,
		label: 'Cavity from toothache',
		description:
			'Diagnostic from causal probability (slide 2’s example) with the Probability Review numbers: P(cavity) = 0.1, P(toothache | cavity) = 0.5, P(toothache | ¬cavity) = 1/9. The posterior is 1/3, the 0.333 of that deck’s slide 21.',
		cite: { deck: 'bayes-inference', slide: 2 },
		statement:
			'Get the diagnostic probability P(cavity | toothache) from the causal probability P(toothache | cavity), with P(cavity) = 0.1 and the conditional distributions of the Probability Review deck (slides 20–21).',
		note: 'P(toothache | ¬cavity) is printed 0.111 on Probability Review slide 21; the exact value 0.1 / 0.9 = 1/9 is used here.',
		cases: 'patients',
		value: scenario(CAVITY)
	},
	{
		id: 'burglary',
		group: MORE,
		label: 'Burglary from the alarm',
		description:
			'“Suppose the alarm went off. What is the probability of burglary?” With the burglar alarm CPTs: P(b) = 0.001, P(a | b) = 0.94002, P(a | ¬b) = 0.001578, so P(b | a) = 0.374.',
		cite: { deck: 'bayes-nets', slide: 6 },
		statement:
			'Suppose the alarm went off. What is the probability of burglary? (Bayesian Networks, slide 6, with the CPTs of slide 19.)',
		note: 'The slides do not answer this question. P(a | b) = .95 × .002 + .94 × .998 and P(a | ¬b) = .29 × .002 + .001 × .998 sum out Earthquake (computed from the slide 19 CPTs).',
		cases: 'days',
		value: scenario(BURGLARY_ALARM)
	}
];

export const presetById = (id: string): BayesPreset | undefined =>
	BAYES_PRESETS.find((p) => p.id === id);

/** The preset whose names and numbers equal the scenario's (the population is ignored). */
export function matchPreset(s: BayesProblemText): BayesPreset | undefined {
	const keys = ['h', 'e', 'prior', 'likelihood', 'falseAlarm'] as const;
	return BAYES_PRESETS.find((p) => keys.every((k) => p.value[k].trim() === s[k].trim()));
}
