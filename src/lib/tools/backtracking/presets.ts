/**
 * Presets of the backtracking tool: the search figures of Constraint
 * Satisfaction Problems (slides 15–40) on the map, 4-queens, and the
 * scheduling example of CSPs and Arc Consistency.
 */
import type { Preset } from '$lib/components/ui/types';
import { AUSTRALIA_TEXT, SCHEDULING_TEXT, australiaText, queensText } from '$lib/theory/csp';
import { defaultBacktrackingState, type BacktrackingScenario } from './state';

function scenario(patch: Partial<BacktrackingScenario>): BacktrackingScenario {
	const { step: _step, ...d } = defaultBacktrackingState();
	void _step;
	return { ...d, ...patch };
}

/** The map with the values listed blue, green, red: the colors of the slide 23 figure. */
export const AUSTRALIA_BGR_TEXT = australiaText({
	colors: ['blue', 'green', 'red'],
	title: 'Map coloring, values listed blue, green, red (the colors of slide 23)'
});

const MAP = 'Map coloring';
const OTHER = 'Other problems';

export const BACKTRACKING_PRESETS: readonly Preset<BacktrackingScenario>[] = [
	{
		id: 'backtracking',
		group: MAP,
		label: 'Backtracking search',
		description:
			'Variables in the slide 4 order and values red, green, blue. The tree shows only the consistent values, as the slides draw it: WA = red, then NT = green or blue, then Q = red or blue. This run never backtracks.',
		cite: { deck: 'csp', slide: [15, 19] },
		value: scenario({ text: AUSTRALIA_TEXT, rejected: false })
	},
	{
		id: 'mrv',
		group: MAP,
		label: 'Minimum remaining values',
		description:
			'After WA = red, NT and SA have the fewest legal values (2); NT comes first in the list. After NT = green, SA has one value left and is assigned next: WA, NT, SA as in the slide 21 figure.',
		cite: { deck: 'csp', slide: [20, 21] },
		value: scenario({ text: AUSTRALIA_TEXT, variableOrdering: 'mrv' })
	},
	{
		id: 'degree',
		group: MAP,
		label: 'Most constraining variable',
		description:
			'MRV with the most-constraining-variable tie-breaker: SA first (5 unassigned neighbors), then NT, then Q, as in the slide 23 figure. The values are listed blue, green, red so the colors match the figure.',
		cite: { deck: 'csp', slide: [22, 23] },
		value: scenario({ text: AUSTRALIA_BGR_TEXT, variableOrdering: 'mrv-degree' })
	},
	{
		id: 'lcv',
		group: MAP,
		label: 'Least constraining value',
		description:
			'With WA = red and NT = green, Q = red allows 1 value for SA and Q = blue allows 0, so red is tried first.',
		cite: { deck: 'csp', slide: [24, 25] },
		value: scenario({ text: AUSTRALIA_TEXT, valueOrdering: 'lcv' })
	},
	{
		id: 'no-inference',
		group: MAP,
		label: 'WA = red, Q = green without inference',
		description:
			'No solution extends WA = red, Q = green (NT and SA would both need blue), but without inference the search only finds out several levels deeper.',
		cite: { deck: 'csp', slide: [26, 27] },
		value: scenario({ text: AUSTRALIA_TEXT, first: 'WA = red, Q = green' })
	},
	{
		id: 'forward-checking',
		group: MAP,
		label: 'Forward checking',
		description:
			'WA = red, Q = green, V = blue as on slides 29–32: the domain table loses values after each assignment, and after V = blue SA has no legal values, so the branch is terminated.',
		cite: { deck: 'csp', slide: [28, 32] },
		value: scenario({
			text: AUSTRALIA_TEXT,
			inference: 'fc',
			first: 'WA = red, Q = green, V = blue'
		})
	},
	{
		id: 'mac',
		group: MAP,
		label: 'Maintaining arc consistency',
		description:
			'Forward checking leaves NT = {blue} and SA = {blue} after WA = red, Q = green (slide 33). Arc consistency after the assignment detects the failure at once.',
		cite: { deck: 'csp', slide: [33, 40] },
		value: scenario({ text: AUSTRALIA_TEXT, inference: 'mac', first: 'WA = red, Q = green' })
	},
	{
		id: 'queens',
		group: OTHER,
		label: '4-queens',
		description:
			'Qᵢ is the column of the queen in row i (slide 8). Plain backtracking backtracks out of Q₁ = 1 before it finds Q₁ = 2, Q₂ = 4, Q₃ = 1, Q₄ = 3.',
		cite: { deck: 'csp', slide: [8, 19] },
		value: scenario({ text: queensText(4) })
	},
	{
		id: 'queens-fc',
		group: OTHER,
		label: '4-queens with forward checking and MRV',
		description:
			'Forward checking crosses out the squares the queens placed so far attack; MRV takes the row with the fewest squares left.',
		cite: { deck: 'csp', slide: [20, 32] },
		value: scenario({ text: queensText(4), variableOrdering: 'mrv', inference: 'fc' })
	},
	{
		id: 'scheduling',
		group: OTHER,
		label: 'Scheduling activities, all solutions',
		description:
			'A to E in order, values 1 to 4, each constraint checked as soon as its variables are assigned. The whole tree: 164 values tried, 41 consistent, one solution A = 4, B = 2, C = 3, D = 4, E = 1 (computed).',
		cite: { deck: 'csp-pm', slide: [3, 6] },
		value: scenario({ text: SCHEDULING_TEXT, all: true })
	}
];

export const presetById = (id: string): BacktrackingScenario | null =>
	BACKTRACKING_PRESETS.find((p) => p.id === id)?.value ?? null;

const KEYS = ['text', 'variableOrdering', 'valueOrdering', 'inference', 'first', 'all'] as const;

/** The preset whose problem and search settings equal `s` (the tree display does not matter). */
export function matchPreset(s: BacktrackingScenario): Preset<BacktrackingScenario> | undefined {
	return BACKTRACKING_PRESETS.find((p) => KEYS.every((k) => p.value[k] === s[k]));
}
