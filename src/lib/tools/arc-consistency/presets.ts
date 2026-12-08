/**
 * Presets of the arc-consistency tool: the networks of CSPs and Arc
 * Consistency (scheduling, crossword) and the AC-3 examples of Constraint
 * Satisfaction Problems (slides 34–45).
 */
import type { Preset } from '$lib/components/ui/types';
import {
	AUSTRALIA_FC_DOMAINS,
	AUSTRALIA_TEXT,
	CROSSWORD_TEXT,
	K4_TEXT,
	SCHEDULING_TEXT,
	TREE_TEXT,
	australiaText
} from '$lib/theory/csp';
import { defaultArcState, type ArcScenario } from './state';

function scenario(patch: Partial<ArcScenario>): ArcScenario {
	const d: Partial<ReturnType<typeof defaultArcState>> = defaultArcState();
	delete d.step;
	return { ...(d as ArcScenario), ...patch };
}

/** The map after WA = red and Q = green with forward checking: the start of slides 34–40. */
export const AUSTRALIA_FC_TEXT = australiaText({
	domains: AUSTRALIA_FC_DOMAINS,
	title: 'Map coloring after WA = red, Q = green and forward checking (slides 32–34)'
});

/** The arcs slides 34–40 check, in their order. */
export const SLIDE_ARCS = 'SA → NSW, NSW → SA, V → NSW, SA → NT';

const PM = 'Constraint network (CSPs and Arc Consistency)';
const AC3 = 'AC-3 (Constraint Satisfaction Problems)';

export const ARC_PRESETS: readonly Preset<ArcScenario>[] = [
	{
		id: 'scheduling',
		group: PM,
		label: 'Scheduling: a unique solution',
		description:
			'Domain consistency removes B = 3 and C = 2 (the slide 10 network); 36 arc checks then leave one value in each domain: A = 4, B = 2, C = 3, D = 4, E = 1 (computed).',
		cite: { deck: 'csp-pm', slide: [10, 15] },
		value: scenario({ text: SCHEDULING_TEXT })
	},
	{
		id: 'scheduling-slide-14',
		group: PM,
		label: 'Scheduling, revisit rule as written',
		description:
			'Slide 14 as written also revisits the other arcs of the constraint just used; the textbook’s c′ ≠ c leaves them out because they cannot lose values. Same domains, 43 arc checks instead of 36.',
		cite: { deck: 'csp-pm', slide: [13, 14] },
		value: scenario({ text: SCHEDULING_TEXT, revisit: 'all' })
	},
	{
		id: 'crossword',
		group: PM,
		label: 'Crossword: splitting finds two solutions',
		description:
			'Arc consistency leaves two words in every slot (there may or may not be a solution). Splitting dom(1A) into {bus} and {has} and running arc consistency on each half gives the two solutions.',
		cite: { deck: 'csp-pm', slide: [15, 17] },
		value: scenario({ text: CROSSWORD_TEXT, split: true })
	},
	{
		id: 'no-solution',
		group: PM,
		label: 'Arc consistent, no solution',
		description:
			'A = {green}; B, C, D = {blue, red}, all different. Every arc is consistent, so arc consistency removes nothing, yet B, C, D cannot get three different colors from two. Turn on domain splitting: every branch ends with an empty domain.',
		cite: { deck: 'csp', slide: 42 },
		value: scenario({ text: K4_TEXT })
	},
	{
		id: 'ac3-slides',
		group: AC3,
		label: 'The arcs of slides 34–40',
		description:
			'After WA = red, Q = green with forward checking: SA → NSW is consistent; NSW → SA deletes blue from NSW; V → NSW deletes red from V; SA → NT deletes blue from SA, which is left empty. The slides pick these arcs by hand.',
		cite: { deck: 'csp', slide: [34, 40] },
		value: scenario({ algorithm: 'ac3', text: AUSTRALIA_FC_TEXT, arcs: SLIDE_ARCS })
	},
	{
		id: 'ac3-queue',
		group: AC3,
		label: 'AC-3 on the same domains',
		description:
			'The AC-3 queue starts with every arc in variable order. The fifth arc, NT → SA, empties NT (computed). As printed on slide 41, the loop does not stop there: every arc into an empty domain empties its tail too.',
		cite: { deck: 'csp', slide: 41 },
		value: scenario({ algorithm: 'ac3', text: AUSTRALIA_FC_TEXT })
	},
	{
		id: 'ac3-map',
		group: AC3,
		label: 'AC-3 on the empty map',
		description:
			'With three colors per region every arc is consistent: AC-3 checks the 18 arcs and removes nothing (computed).',
		cite: { deck: 'csp', slide: 41 },
		value: scenario({ algorithm: 'ac3', text: AUSTRALIA_TEXT })
	},
	{
		id: 'ac3-k4',
		group: AC3,
		label: 'Does arc consistency always detect the lack of a solution?',
		description:
			'The slide 42 graph: AC-3 checks all 12 arcs and removes nothing, but there is no solution.',
		cite: { deck: 'csp', slide: 42 },
		value: scenario({ algorithm: 'ac3', text: K4_TEXT })
	},
	{
		id: 'ac3-tree',
		group: AC3,
		label: 'The tree-structured CSP',
		description:
			'The slide 45 domains: AC-3 removes blue from D, green from B and blue from A, the values the backward removal phase of slide 46 crosses out (computed).',
		cite: { deck: 'csp', slide: [45, 46] },
		value: scenario({ algorithm: 'ac3', text: TREE_TEXT })
	}
];

export const presetById = (id: string): ArcScenario | null =>
	ARC_PRESETS.find((p) => p.id === id)?.value ?? null;

/** The preset whose settings equal `s` (options of the other algorithm do not matter). */
export function matchPreset(s: ArcScenario): Preset<ArcScenario> | undefined {
	return ARC_PRESETS.find((p) => {
		const v = p.value;
		if (v.algorithm !== s.algorithm || v.text !== s.text || v.stopOnEmpty !== s.stopOnEmpty)
			return false;
		return s.algorithm === 'gac'
			? v.revisit === s.revisit && v.split === s.split && v.restart === s.restart
			: v.arcs.trim() === s.arcs.trim() && v.excludeSource === s.excludeSource;
	});
}
