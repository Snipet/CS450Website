/**
 * Presets for the probability tool: the Probability Review examples and the
 * questions the slides pose, each on the tab that answers it.
 */
import type { Preset } from '$lib/components/ui/types';
import {
	CAVITY_TOOTHACHE,
	DENTIST,
	TOOTHACHE_WEATHER,
	TWO_DICE,
	parseJointText,
	rowIndex,
	rowsMatching
} from '$lib/theory/probability';
import type { ProbabilityScenario } from './state';

const rows = (table: string, assignment: Record<string, string>): number[] =>
	rowsMatching(parseJointText(table).joint!, assignment);
const row = (table: string, values: string[]): number =>
	rowIndex(parseJointText(table).joint!, values);

function scenario(
	table: string,
	patch: Partial<ProbabilityScenario> & { tab: ProbabilityScenario['tab'] }
): ProbabilityScenario {
	const joint = parseJointText(table).joint!;
	const names = joint.variables.map((v) => v.name);
	return {
		table,
		keep: [names[0]],
		query: [names[0]],
		evidence: {},
		a: [],
		b: [],
		x: names[0],
		y: names[1] ?? names[0],
		given: [],
		order: names,
		row: 0,
		...patch
	};
}

const JOINT = 'The joint distribution';
const CONDITIONAL = 'Conditional probability';
const EVENTS = 'Events and axioms';
const INDEPENDENCE = 'Independence';

export const PROBABILITY_PRESETS: readonly Preset<ProbabilityScenario>[] = [
	{
		id: 'marginals',
		group: JOINT,
		label: 'Marginals P(Cavity) and P(Toothache)',
		description:
			'Sum the atomic events where Cavity = false: 0.8 + 0.1 = 0.9; where Cavity = true: 0.05 + 0.05 = 0.1. Keep Toothache instead for 0.85 and 0.15.',
		cite: { deck: 'probability', slide: [17, 20] },
		value: scenario(CAVITY_TOOTHACHE, { tab: 'marginal', keep: ['Cavity'] })
	},
	{
		id: 'cavity-given-no-toothache',
		group: CONDITIONAL,
		label: 'P(Cavity = true | Toothache = false)',
		description: '0.05 / 0.85 = 0.059.',
		cite: { deck: 'probability', slide: 20 },
		value: scenario(CAVITY_TOOTHACHE, {
			tab: 'conditional',
			query: ['Cavity'],
			evidence: { Toothache: 'false' }
		})
	},
	{
		id: 'cavity-given-toothache',
		group: CONDITIONAL,
		label: 'P(Cavity = false | Toothache = true)',
		description:
			'0.1 / 0.15 = 0.667; the whole conditional distribution P(Cavity | Toothache = true) is 0.667, 0.333.',
		cite: { deck: 'probability', slide: [20, 21] },
		value: scenario(CAVITY_TOOTHACHE, {
			tab: 'conditional',
			query: ['Cavity'],
			evidence: { Toothache: 'true' }
		})
	},
	{
		id: 'normalization',
		group: CONDITIONAL,
		label: 'Normalization trick: P(Toothache | Cavity = false)',
		description:
			'Select the entries with Cavity = false (0.8, 0.1) and renormalize them to sum to one: 0.889, 0.111.',
		cite: { deck: 'probability', slide: [22, 23] },
		value: scenario(CAVITY_TOOTHACHE, {
			tab: 'conditional',
			query: ['Toothache'],
			evidence: { Cavity: 'false' }
		})
	},
	{
		id: 'axioms',
		group: EVENTS,
		label: 'P(A ∨ B) for Cavity = true and Toothache = true',
		description:
			'P(A ∨ B) = P(A) + P(B) − P(A ∧ B) = 0.1 + 0.15 − 0.05 = 0.2: the subtraction accounts for double-counting. P(¬A) = 1 − P(A) = 0.9.',
		cite: { deck: 'probability', slide: 12 },
		value: scenario(CAVITY_TOOTHACHE, {
			tab: 'events',
			a: rows(CAVITY_TOOTHACHE, { Cavity: 'true' }),
			b: rows(CAVITY_TOOTHACHE, { Toothache: 'true' })
		})
	},
	{
		id: 'dice',
		group: EVENTS,
		label: 'Two dice: the sum is 11',
		description:
			'The event D ∈ {(5,6), (6,5)} is two of the 36 atomic events: P = 2/36 = 0.056 with fair dice (an assumption; the slide gives no probabilities).',
		cite: { deck: 'probability', slide: [10, 11] },
		value: scenario(TWO_DICE, {
			tab: 'events',
			a: [row(TWO_DICE, ['5', '6']), row(TWO_DICE, ['6', '5'])],
			b: rows(TWO_DICE, { Die1: '6' })
		})
	},
	{
		id: 'mutually-exclusive',
		group: EVENTS,
		label: 'Mutually exclusive events',
		description:
			'“The sum is 11” and “both dice show 1” cannot both happen: P(A ∧ B) = 0 ≠ P(A) P(B), so they are not independent, and P(A ∨ B) = P(A) + P(B).',
		cite: { deck: 'probability', slide: 26 },
		value: scenario(TWO_DICE, {
			tab: 'events',
			a: [row(TWO_DICE, ['5', '6']), row(TWO_DICE, ['6', '5'])],
			b: [row(TWO_DICE, ['1', '1'])]
		})
	},
	{
		id: 'weather-event',
		group: EVENTS,
		label: 'The weather is either cloudy or snowy',
		description:
			'W = Cloudy ∨ W = Snow is a set of atomic events. The weather probabilities are this site’s; the slides give none.',
		cite: { deck: 'probability', slide: 11 },
		value: scenario(TOOTHACHE_WEATHER, {
			tab: 'events',
			a: [
				...rows(TOOTHACHE_WEATHER, { Weather: 'Cloudy' }),
				...rows(TOOTHACHE_WEATHER, { Weather: 'Snow' })
			].sort((x, y) => x - y),
			b: rows(TOOTHACHE_WEATHER, { Toothache: 'true' })
		})
	},
	{
		id: 'cavity-toothache-independent',
		group: INDEPENDENCE,
		label: 'Are Cavity and Toothache independent?',
		description:
			'No: P(Cavity = true, Toothache = true) = 0.05 but P(Cavity = true) P(Toothache = true) = 0.1 × 0.15 = 0.015. (Computed; the slides do not ask.)',
		cite: { deck: 'probability', slide: 26 },
		value: scenario(CAVITY_TOOTHACHE, { tab: 'independence', x: 'Cavity', y: 'Toothache' })
	},
	{
		id: 'toothache-weather',
		group: INDEPENDENCE,
		label: 'Toothache and Weather',
		description:
			'Independent, as the slide assumes: every entry is P(Toothache) P(Weather). The table needs 1 + 3 = 4 numbers instead of 2 × 4 − 1 = 7. (Weather probabilities chosen for this site.)',
		cite: { deck: 'probability', slide: 26 },
		value: scenario(TOOTHACHE_WEATHER, { tab: 'independence', x: 'Toothache', y: 'Weather' })
	},
	{
		id: 'dentist-ci',
		group: INDEPENDENCE,
		label: 'Toothache and Catch given Cavity',
		description:
			'P(Toothache, Catch | Cavity) = P(Toothache | Cavity) P(Catch | Cavity), but Toothache and Catch are not independent without Cavity. The numbers are the textbook’s dentist table; the slides give none.',
		cite: { deck: 'probability', slide: [27, 28] },
		value: scenario(DENTIST, {
			tab: 'independence',
			x: 'Toothache',
			y: 'Catch',
			given: ['Cavity']
		})
	},
	{
		id: 'chain-rule',
		group: INDEPENDENCE,
		label: 'Chain rule: 7 numbers become 5',
		description:
			'P(Toothache, Catch, Cavity) = P(Cavity) P(Catch | Cavity) P(Toothache | Catch, Cavity) = P(Cavity) P(Catch | Cavity) P(Toothache | Cavity): 1 + 2 + 2 = 5 numbers instead of 2³ − 1 = 7. The numbers are the textbook’s dentist table; the slides give none.',
		cite: { deck: 'probability', slide: 29 },
		value: scenario(DENTIST, {
			tab: 'chain',
			order: ['Cavity', 'Catch', 'Toothache'],
			row: row(DENTIST, ['true', 'true', 'true'])
		})
	}
];

export const presetById = (id: string): Preset<ProbabilityScenario> | undefined =>
	PROBABILITY_PRESETS.find((p) => p.id === id);

const same = (x: unknown, y: unknown) => JSON.stringify(x) === JSON.stringify(y);

/** The preset whose table and tab choices equal the scenario's. */
export function matchPreset(s: ProbabilityScenario): Preset<ProbabilityScenario> | undefined {
	return PROBABILITY_PRESETS.find((p) => {
		const v = p.value;
		if (v.table !== s.table || v.tab !== s.tab) return false;
		switch (s.tab) {
			case 'marginal':
				return same(v.keep, s.keep);
			case 'conditional':
				return same(v.query, s.query) && same(v.evidence, s.evidence);
			case 'events':
				return same(v.a, s.a) && same(v.b, s.b);
			case 'independence':
				return v.x === s.x && v.y === s.y && same(v.given, s.given);
			case 'chain':
				return same(v.order, s.order) && v.row === s.row;
		}
	});
}
