/**
 * Presets for the Bayesian network tool: the networks of the Bayesian
 * Networks deck with the question each slide asks (independence, parameter
 * counts, the joint probability of slide 20, slide 6's inference questions,
 * and constructing a network from a variable ordering).
 */
import type { Preset } from '$lib/components/ui/types';
import {
	BURGLARY_NET,
	CAR_NET,
	CHAIN_NET,
	COINS_NET,
	COMMON_CAUSE_NET,
	COMMON_EFFECT_NET,
	DENTIST_NET,
	NAIVE_BAYES_NET
} from '$lib/theory/probability';
import type { BayesNetScenario, NetTab } from './state';

const B = 'Burglary';
const E = 'Earthquake';
const A = 'Alarm';
const J = 'JohnCalls';
const M = 'MaryCalls';

function scenario(
	network: string,
	tab: NetTab,
	patch: Partial<Omit<BayesNetScenario, 'network' | 'tab'>> = {}
): BayesNetScenario {
	return {
		network,
		tab,
		xs: [],
		ys: [],
		given: [],
		assignment: {},
		query: '',
		evidence: {},
		ordering: [],
		...patch
	};
}

const indep = (network: string, xs: string[], ys: string[], given: string[]) =>
	scenario(network, 'independence', { xs, ys, given });

const ALARM = 'Burglar alarm';
const CI = 'Independence in the burglar alarm network';
const PATTERNS = 'Chain, common cause, common effect';
const STRUCTURES = 'Other networks';
const ORDERING = 'Constructing a network';

export const BAYES_NET_PRESETS: readonly Preset<BayesNetScenario>[] = [
	{
		id: 'burglary',
		group: ALARM,
		label: 'The burglar alarm network: 10 numbers',
		description:
			'The CPTs of slide 19 are the model parameters. Each node needs 2ᵏ numbers for k parents: 1 + 1 + 4 + 2 + 2 = 10, against 2⁵ − 1 = 31 for the full joint distribution.',
		cite: { deck: 'bayes-nets', slide: [19, 23] },
		value: scenario(BURGLARY_NET, 'counts')
	},
	{
		id: 'joint',
		group: ALARM,
		label: 'P(j, m, a, ¬b, ¬e)',
		description:
			'The product of one CPT entry per node, in topological order: P(¬b) P(¬e) P(a | ¬b, ¬e) P(j | a) P(m | a). The slide stops at the product; its value 0.000628 is computed.',
		cite: { deck: 'bayes-nets', slide: 20 },
		value: scenario(BURGLARY_NET, 'joint', {
			assignment: { [B]: false, [E]: false, [A]: true, [J]: true, [M]: true }
		})
	},
	{
		id: 'mary-not-john',
		group: ALARM,
		label: 'Mary calls, John doesn’t: burglary?',
		description:
			'“Suppose Mary calls and John doesn’t call. What is the probability of a burglary?” P(B | m, ¬j) ≈ 0.00688 (computed; the slides do not answer).',
		cite: { deck: 'bayes-nets', slide: 6 },
		value: scenario(BURGLARY_NET, 'inference', { query: B, evidence: { [J]: false, [M]: true } })
	},
	{
		id: 'john-calls',
		group: ALARM,
		label: 'Burglary, no earthquake: John calls?',
		description:
			'“Suppose there is a burglary and no earthquake. What is the probability of John calling?” P(J | b, ¬e) = .94 × .90 + .06 × .05 = 0.849 (computed).',
		cite: { deck: 'bayes-nets', slide: 6 },
		value: scenario(BURGLARY_NET, 'inference', {
			query: J,
			evidence: { [B]: true, [E]: false }
		})
	},
	{
		id: 'alarm-burglary',
		group: ALARM,
		label: 'The alarm went off: burglary?',
		description:
			'“Suppose the alarm went off. What is the probability of burglary?” P(B | a) ≈ 0.374 (computed).',
		cite: { deck: 'bayes-nets', slide: 6 },
		value: scenario(BURGLARY_NET, 'inference', { query: B, evidence: { [A]: true } })
	},
	{
		id: 'john-and-mary',
		group: ALARM,
		label: 'John and Mary call: burglary?',
		description:
			'P(B | j, m) = α Σₑ Σₐ P(B, j, m, e, a) ≈ 0.284: a sum over the hidden Earthquake and Alarm, then normalization (slide 1’s formula; computed).',
		cite: { deck: 'bayes-nets', slide: 1 },
		value: scenario(BURGLARY_NET, 'inference', { query: B, evidence: { [J]: true, [M]: true } })
	},
	{
		id: 'slide-9',
		group: CI,
		label: 'Alarm went off: does Burglary change P(John)?',
		description: 'No: P(John | Alarm, Burglary) = P(John | Alarm).',
		cite: { deck: 'bayes-nets', slide: 9 },
		value: indep(BURGLARY_NET, [J], [B], [A])
	},
	{
		id: 'slide-10',
		group: CI,
		label: 'Alarm went off: does John change P(Mary)?',
		description: 'No: P(Mary | Alarm, John) = P(Mary | Alarm).',
		cite: { deck: 'bayes-nets', slide: 10 },
		value: indep(BURGLARY_NET, [M], [J], [A])
	},
	{
		id: 'slide-11',
		group: CI,
		label: 'Alarm went off: does Earthquake change P(Burglary)?',
		description: 'Yes: P(Burglary | Alarm, Earthquake) != P(Burglary | Alarm).',
		cite: { deck: 'bayes-nets', slide: 11 },
		value: indep(BURGLARY_NET, [B], [E], [A])
	},
	{
		id: 'slide-12',
		group: CI,
		label: 'Burglary: does John change P(Alarm)?',
		description: 'Yes: P(Alarm | Burglary, John) != P(Alarm | Burglary).',
		cite: { deck: 'bayes-nets', slide: 12 },
		value: indep(BURGLARY_NET, [A], [J], [B])
	},
	{
		id: 'slide-13',
		group: CI,
		label: 'Children and ancestors',
		description:
			'John and Mary are conditionally independent of Burglary and Earthquake given Alarm: children are conditionally independent of ancestors given parents.',
		cite: { deck: 'bayes-nets', slide: 13 },
		value: indep(BURGLARY_NET, [J, M], [B, E], [A])
	},
	{
		id: 'slide-14',
		group: CI,
		label: 'Siblings',
		description:
			'John and Mary are conditionally independent of each other given Alarm: siblings are conditionally independent of each other given parents.',
		cite: { deck: 'bayes-nets', slide: 14 },
		value: indep(BURGLARY_NET, [J], [M], [A])
	},
	{
		id: 'slide-15',
		group: CI,
		label: 'Parents given a child',
		description:
			'Burglary and Earthquake are not conditionally independent of each other given Alarm: parents are not conditionally independent given children.',
		cite: { deck: 'bayes-nets', slide: 15 },
		value: indep(BURGLARY_NET, [B], [E], [A])
	},
	{
		id: 'slide-16',
		group: CI,
		label: 'A node and its children',
		description:
			'Alarm is not conditionally independent of John and Mary given Burglary and Earthquake: nodes are not conditionally independent of children given parents. General rule: each node is conditionally independent of its non-descendants given its parents.',
		cite: { deck: 'bayes-nets', slide: [16, 17] },
		value: indep(BURGLARY_NET, [A], [J, M], [B, E])
	},
	{
		id: 'chain',
		group: PATTERNS,
		label: 'Causal chain: are X and Z independent?',
		description:
			'X: Low pressure, Y: Rain, Z: Traffic. No: the path X → Y → Z is active while Y is not observed. (The slide does not answer.)',
		cite: { deck: 'bayes-nets', slide: 21 },
		value: indep(CHAIN_NET, ['X'], ['Z'], [])
	},
	{
		id: 'chain-given',
		group: PATTERNS,
		label: 'Causal chain: Z independent of X given Y?',
		description:
			'Yes: observing Y blocks the chain. It is also the general rule: Y is Z’s parent and X is a non-descendant of Z. (The slide does not answer.)',
		cite: { deck: 'bayes-nets', slide: 21 },
		value: indep(CHAIN_NET, ['Z'], ['X'], ['Y'])
	},
	{
		id: 'common-cause',
		group: PATTERNS,
		label: 'Common cause: are X and Z independent?',
		description: 'Y: Project due, X: Newsgroup busy, Z: Lab full. No.',
		cite: { deck: 'bayes-nets', slide: 22 },
		value: indep(COMMON_CAUSE_NET, ['X'], ['Z'], [])
	},
	{
		id: 'common-cause-given',
		group: PATTERNS,
		label: 'Common cause: independent given Y?',
		description: 'Yes: observing the common cause blocks the path.',
		cite: { deck: 'bayes-nets', slide: 22 },
		value: indep(COMMON_CAUSE_NET, ['X'], ['Z'], ['Y'])
	},
	{
		id: 'common-effect',
		group: PATTERNS,
		label: 'Common effect: are X and Z independent?',
		description:
			'X: Raining, Z: Ballgame, Y: Traffic. Yes: the unobserved common effect blocks the path.',
		cite: { deck: 'bayes-nets', slide: 22 },
		value: indep(COMMON_EFFECT_NET, ['X'], ['Z'], [])
	},
	{
		id: 'common-effect-given',
		group: PATTERNS,
		label: 'Common effect: independent given Y?',
		description:
			'No: observing Traffic makes Raining and Ballgame dependent. So the notes’ question “Is P(Raining | Traffic) the same as P(Raining | Traffic, Ballgame)?” has the answer no (not answered on the slide).',
		cite: { deck: 'bayes-nets', slide: 22 },
		value: indep(COMMON_EFFECT_NET, ['X'], ['Z'], ['Y'])
	},
	{
		id: 'dentist',
		group: STRUCTURES,
		label: 'Weather, Cavity, Toothache, Catch',
		description:
			'Slide 3’s network: Weather has no arcs, so it is independent of the rest; Toothache and Catch are independent given Cavity.',
		cite: { deck: 'bayes-nets', slide: 3 },
		value: indep(DENTIST_NET, ['Toothache'], ['Catch'], ['Cavity'])
	},
	{
		id: 'coins',
		group: STRUCTURES,
		label: 'Independent coin flips',
		description: 'Complete independence, no interactions: one number per coin.',
		cite: { deck: 'bayes-nets', slide: 4 },
		value: scenario(COINS_NET, 'counts')
	},
	{
		id: 'naive-bayes',
		group: STRUCTURES,
		label: 'Naïve Bayes document model',
		description:
			'X: document class; W1, …, Wn: words in the document. The words are independent given the class; Boolean variables need 1 + 2n numbers.',
		cite: { deck: 'bayes-nets', slide: 5 },
		value: indep(NAIVE_BAYES_NET, ['W1'], ['W2'], ['X'])
	},
	{
		id: 'car',
		group: STRUCTURES,
		label: 'Car diagnosis',
		description:
			'Red: initial observation; orange: “broken, so fix it”; green: testable evidence; gray: hidden variables. Are lights and no oil independent given oil light? No: on the path lights ← battery flat → oil light ← no oil, the common effect oil light is observed. (Computed; the slide asks no question.)',
		cite: { deck: 'bayes-nets', slide: 34 },
		value: indep(CAR_NET, ['lights'], ['no oil'], ['oil light'])
	},
	{
		id: 'ordering-mjabe',
		group: ORDERING,
		label: 'Ordering M, J, A, B, E: 13 numbers',
		description:
			'Adding the variables in the order MaryCalls, JohnCalls, Alarm, Burglary, Earthquake gives a less compact network: 1 + 2 + 4 + 2 + 4 = 13 numbers, against 10 for the causal ordering.',
		cite: { deck: 'bayes-nets', slide: [24, 33] },
		value: scenario(BURGLARY_NET, 'ordering', { ordering: [M, J, A, B, E] })
	},
	{
		id: 'ordering-causal',
		group: ORDERING,
		label: 'Causal ordering B, E, A, J, M: 10 numbers',
		description: 'Causes before effects gives back the network of slide 8.',
		cite: { deck: 'bayes-nets', slide: [23, 24] },
		value: scenario(BURGLARY_NET, 'ordering', { ordering: [B, E, A, J, M] })
	},
	{
		id: 'ordering-mjeba',
		group: ORDERING,
		label: 'Ordering M, J, E, B, A: 31 numbers',
		description:
			'Every earlier variable becomes a parent: 1 + 2 + 4 + 8 + 16 = 31, as many as the full joint. (Computed; this ordering is not on the slides.)',
		cite: { deck: 'bayes-nets', slide: 24 },
		value: scenario(BURGLARY_NET, 'ordering', { ordering: [M, J, E, B, A] })
	}
];

export const presetById = (id: string): Preset<BayesNetScenario> | undefined =>
	BAYES_NET_PRESETS.find((p) => p.id === id);

const same = (x: unknown, y: unknown) => JSON.stringify(x) === JSON.stringify(y);

/**
 * The preset whose network and tab choices equal the scenario's; `preferred`
 * (the preset last loaded) wins when several match (slides 11 and 15 ask the
 * same question).
 */
export function matchPreset(
	s: BayesNetScenario,
	preferred: string | null = null
): Preset<BayesNetScenario> | undefined {
	const matches = (p: Preset<BayesNetScenario>) => {
		const v = p.value;
		if (v.network !== s.network || v.tab !== s.tab) return false;
		switch (s.tab) {
			case 'independence':
				return same(v.xs, s.xs) && same(v.ys, s.ys) && same(v.given, s.given);
			case 'joint':
				return same(v.assignment, s.assignment);
			case 'inference':
				return v.query === s.query && same(v.evidence, s.evidence);
			case 'ordering':
				return same(v.ordering, s.ordering);
			case 'counts':
				return true;
		}
	};
	const first = BAYES_NET_PRESETS.find((p) => p.id === preferred);
	if (first && matches(first)) return first;
	return BAYES_NET_PRESETS.find(matches);
}
