/**
 * The final review sheet in its order: eight sections (one module each in
 * sections/), their items, and for each item the key points from the lecture
 * decks (with slides), further details, questions with answers, a glossary, a
 * table and a worked example, links that open the tools on the slide
 * examples, and the practice drills that go with it.
 *
 * The text is written to be skimmed: short key points that open with a bold
 * lead, everything else folded away on the page. sections/readability.spec.ts
 * holds the limits, and text uses the inline markup of
 * $lib/components/ui/rich-text.ts (X_{i}, e^{z}, `code`), never a raw _ or ^.
 * The content was fact-checked against the slides; keep citations on the
 * statements they support.
 */
import type { PointGroup } from '$lib/components/review/types';
import { section as csp } from './sections/csp';
import { section as bayes } from './sections/bayes';
import { section as ml } from './sections/ml';
import { section as trees } from './sections/trees';
import { section as ensembles } from './sections/ensembles';
import { section as neural } from './sections/neural';
import { section as llm } from './sections/llm';
import { section as rl } from './sections/rl';
import type { FinalSection } from './sheet-types';

export type { FinalItem, FinalPractice, FinalSection, FinalTable } from './sheet-types';

/** The sheet's tentative point breakdown (100 points). */
export const POINT_GROUPS: readonly PointGroup[] = [
	{ label: 'Constraint satisfaction', weight: '10–15%', sections: ['csp'] },
	{ label: 'Probability and Bayesian networks', weight: '10–15%', sections: ['bayes'] },
	{ label: 'Machine learning: general', weight: '5–15%', sections: ['ml'] },
	{ label: 'Decision trees', weight: '15–20%', sections: ['trees'] },
	{ label: 'Ensemble methods', weight: '10–15%', sections: ['ensembles'] },
	{ label: 'Neural networks', weight: '5–15%', sections: ['neural'] },
	{ label: 'Large language models', weight: '10–15%', sections: ['llm'] },
	{ label: 'Reinforcement learning', weight: '10–15%', sections: ['rl'] }
];

/** The kinds of questions the sheet lists, and its examples of problem solving. */
export const QUESTION_TYPES = {
	kinds: [
		'short answer',
		'multiple choice (circle one)',
		'true/false',
		'fill-in-the-blank',
		'short essay',
		'problem solving'
	],
	problems: [
		'tracing arc consistency',
		'Bayes’ rule problems',
		'identifying independence in a Bayesian network',
		'building a decision tree',
		'neuron computation',
		'ensemble classification/voting',
		'RL value iteration'
	]
} as const;
export const SHEET: FinalSection[] = [csp, bayes, ml, trees, ensembles, neural, llm, rl];

/** Every item id in sheet order (the checklist order). */
export const ITEM_ORDER: readonly string[] = SHEET.flatMap((s) => s.items.map((i) => i.id));
