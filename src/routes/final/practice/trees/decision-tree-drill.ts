/**
 * Building a decision tree with ID3 (Decision Trees, slides 28, 31, 44–48): a
 * generated data set of 6–10 examples with three or four categorical
 * attributes and two classes. Part 1 asks for the entropy of the set, the
 * information gain of each attribute and the root split; part 2 takes the
 * largest mixed branch of the root and asks for its entropy, the gain of each
 * attribute left and the attribute ID3 splits it on. The answer works every
 * count and logarithm out and draws the finished ID3 tree.
 *
 * Everything is computed with the trees engine (`learnTree` with ID3 and
 * entropy, its step trace for the candidate splits, `entropyTerms` for the
 * written-out sums). Conventions (stated on the page):
 * - Entropy(S) = −Σ p_i log₂ p_i with log base 2 and 0 log 0 = 0 (slides 28,
 *   34); information gain = Entropy(S) − Σ (|S_i|/|S|) E(S_i) (slide 31).
 * - One branch per value seen at the node; each attribute is used at most
 *   once on a path; ties between attributes go to the attribute listed first
 *   (slide 45, the column order); a leaf takes the majority class, ties to the
 *   class listed first (the site's default).
 * - Entropies and gains are written with three decimals (slide 47); answers
 *   within ENTROPY_TOLERANCE / GAIN_TOLERANCE count, which allows rounding
 *   the intermediate values to three decimals.
 *
 * Problems are kept exam-sized and unambiguous: both classes have at least
 * two examples, every attribute shows at least two values, the root's best
 * gain beats the next by at least GAIN_MARGIN, the branch asked about has at
 * least three examples and is split by ID3 with a clear best (or an exact
 * tie, settled by the first-listed rule), and the finished tree has depth at
 * most 3 and at most 15 nodes. The data sets use attribute names from the
 * slides' examples (Play Tennis, loan default, spam, restaurant) but are
 * generated, not lecture data.
 */
import {
	type BuildStep,
	type Dataset,
	type LearnResult,
	classCounts,
	countsText,
	entropyTerms,
	formatDataset,
	formatMeasure,
	learnTree,
	makeDataset,
	seededRandom
} from '$lib/theory/trees';
import { fraction } from '$lib/tools/decision-tree/formulas';
import {
	fieldsLine,
	gradeChoice,
	gradeFields,
	gradeNumber,
	line,
	numberLine,
	type FeedbackLine,
	type FieldsGrade,
	type NumberGrade,
	type PartStatus
} from './answers';

/** Entropies (three decimals) within this count. */
export const ENTROPY_TOLERANCE = 0.003;
/** Information gains (three decimals) within this count. */
export const GAIN_TOLERANCE = 0.003;
/** The best gain beats the next by at least this much (unless they tie exactly). */
export const GAIN_MARGIN = 0.02;
/** Gains closer than this are an exact tie. */
const TIE = 1e-9;
/** Generated data sets tried per seed before the fallback is used. */
const ATTEMPTS = 600;

/** Sizes a problem draws from (6–10 examples). */
const SIZES = [6, 7, 8, 8, 9, 9, 10, 10];

interface ThemeAttribute {
	name: string;
	values: readonly string[];
}

export interface Theme {
	id: string;
	className: string;
	/** The two classes, the one ties go to first. */
	classes: readonly [string, string];
	attributes: readonly ThemeAttribute[];
}

/**
 * Attribute names and values from the slides' examples (Decision Trees slides
 * 5, 32, 46; Machine Learning slide 13), plus a few of the same kind.
 */
export const THEMES: readonly Theme[] = [
	{
		id: 'tennis',
		className: 'Play?',
		classes: ['Yes', 'No'],
		attributes: [
			{ name: 'Outlook', values: ['Sunny', 'Overcast', 'Rain'] },
			{ name: 'Temperature', values: ['Hot', 'Mild', 'Cool'] },
			{ name: 'Humidity', values: ['High', 'Normal'] },
			{ name: 'Wind', values: ['Weak', 'Strong'] }
		]
	},
	{
		id: 'loan',
		className: 'Defaulted Borrower',
		classes: ['Yes', 'No'],
		attributes: [
			{ name: 'Home Owner', values: ['Yes', 'No'] },
			{ name: 'Marital Status', values: ['Single', 'Married', 'Divorced'] },
			{ name: 'Income', values: ['Low', 'Medium', 'High'] },
			{ name: 'Employed', values: ['Yes', 'No'] }
		]
	},
	{
		id: 'spam',
		className: 'Class',
		classes: ['spam', 'ham'],
		attributes: [
			{ name: 'Suspicious Words', values: ['true', 'false'] },
			{ name: 'Unknown Sender', values: ['true', 'false'] },
			{ name: 'Contains Images', values: ['true', 'false'] },
			{ name: 'Contains Links', values: ['true', 'false'] }
		]
	},
	{
		id: 'restaurant',
		className: 'Wait',
		classes: ['T', 'F'],
		attributes: [
			{ name: 'Patrons', values: ['None', 'Some', 'Full'] },
			{ name: 'Hungry', values: ['T', 'F'] },
			{ name: 'Price', values: ['$', '$$', '$$$'] },
			{ name: 'Raining', values: ['T', 'F'] }
		]
	}
];

/** One branch of a candidate split: a value and the examples with it. */
export interface Branch {
	value: string;
	/** Indices into the training examples. */
	rows: number[];
	/** Class counts, in class order. */
	counts: number[];
	size: number;
	entropy: number;
}

/** A candidate attribute at a node, as the gain tables of slides 47–48 list it. */
export interface GainRow {
	/** Index into `data.attributes`. */
	attribute: number;
	name: string;
	/** One branch per value seen at the node, in the attribute's value order. */
	branches: Branch[];
	/** Σ (|S_i|/|S|) E(S_i). */
	weighted: number;
	/** Entropy(S) − weighted (0 when every example has the same value). */
	gain: number;
}

/** What a node asks: its examples, their entropy, and the gain of each attribute left. */
export interface NodeQuestion {
	/** Indices into the training examples. */
	rows: number[];
	counts: number[];
	entropy: number;
	/** One row per attribute not yet used on the path, in column order. */
	gains: GainRow[];
	/** Index into `gains` of the attribute ID3 splits on. */
	best: number;
	/** Indices into `gains` tied with the best (more than one only on a tie). */
	ties: number[];
}

export interface TreeDrill {
	seed: number;
	theme: string;
	data: Dataset;
	/** Part 1: the whole set. */
	root: NodeQuestion;
	/** Part 2: the branch of the root split asked about. */
	branch: {
		/** The root attribute's value on this branch. */
		value: string;
		/** The branch's node in the finished tree. */
		node: number;
		question: NodeQuestion;
	};
	/** The finished ID3 tree with its step trace. */
	result: LearnResult;
}

type Random = () => number;
const pick = <T>(rand: Random, list: readonly T[]): T => list[Math.floor(rand() * list.length)];

/** The question at a node, from the ID3 step that decided it. */
export function nodeQuestion(data: Dataset, step: BuildStep): NodeQuestion {
	const gains: GainRow[] = step.candidates.map((c) => {
		const attr = data.attributes[c.attribute];
		if (!c.best) {
			// Every example at the node has the same value: one branch, gain 0.
			const v = data.training[step.rows[0]]?.values[c.attribute];
			return {
				attribute: c.attribute,
				name: attr.name,
				branches: [
					{
						value: String(v),
						rows: [...step.rows],
						counts: [...step.counts],
						size: step.rows.length,
						entropy: step.impurity
					}
				],
				weighted: step.impurity,
				gain: 0
			};
		}
		return {
			attribute: c.attribute,
			name: attr.name,
			branches: c.best.parts.map((p) => ({
				value: p.condition.op === 'in' ? p.condition.values[0] : '',
				rows: [...p.rows],
				counts: [...p.counts],
				size: p.size,
				entropy: p.impurity
			})),
			weighted: c.best.weighted,
			gain: c.best.gain
		};
	});
	return {
		rows: [...step.rows],
		counts: [...step.counts],
		entropy: step.impurity,
		gains,
		best: step.best ?? 0,
		ties: step.ties.length > 1 ? [...step.ties] : []
	};
}

/** Whether the best gain is clear: GAIN_MARGIN ahead of the rest, or tied exactly. */
export function clearBest(q: NodeQuestion, allowTies: boolean): boolean {
	const top = q.gains[q.best].gain;
	if (!(top > 0.05)) return false;
	return q.gains.every((g, i) => {
		if (i === q.best) return true;
		const gap = top - g.gain;
		return gap >= GAIN_MARGIN || (allowTies && Math.abs(gap) < TIE);
	});
}

/** One generated data set: random rows labelled by a hidden rule, sometimes with one label flipped. */
function randomDataset(rand: Random): Dataset {
	const theme = pick(rand, THEMES);
	const attributes = [...theme.attributes];
	if (rand() < 0.5) attributes.splice(Math.floor(rand() * attributes.length), 1);
	const n = pick(rand, SIZES);
	const rows = Array.from({ length: n }, () =>
		attributes.map((a) => pick(rand, a.values) as string)
	);
	// A hidden rule: one key attribute decides most values; the others mix with a second one.
	const key = Math.floor(rand() * attributes.length);
	let second = Math.floor(rand() * (attributes.length - 1));
	if (second >= key) second++;
	const byKey = attributes[key].values.map(() => Math.floor(rand() * 3)); // 0, 1 pure; 2 mixed
	const bySecond = attributes[second].values.map(() => (rand() < 0.5 ? 0 : 1));
	const labels = rows.map((r) => {
		const k = byKey[attributes[key].values.indexOf(r[key])];
		const c = k < 2 ? k : bySecond[attributes[second].values.indexOf(r[second])];
		return theme.classes[c];
	});
	if (rand() < 0.3) {
		const i = Math.floor(rand() * n);
		labels[i] = labels[i] === theme.classes[0] ? theme.classes[1] : theme.classes[0];
	}
	return makeDataset({
		attributes: attributes.map((a) => ({ name: a.name, kind: 'categorical', values: a.values })),
		className: theme.className,
		classes: theme.classes,
		training: rows.map((values, i) => ({ values, label: labels[i] }))
	});
}

/** The ID3 run on a data set. */
export function id3(data: Dataset): LearnResult {
	return learnTree(data, { algorithm: 'id3', measure: 'entropy' });
}

/** The branch of the root asked about: the largest mixed one that ID3 splits (first on ties). */
function branchOf(data: Dataset, result: LearnResult): TreeDrill['branch'] | null {
	const { tree, steps } = result;
	let chosen: number | null = null;
	for (const id of tree.nodes[0].children) {
		const s = steps[id];
		if (s.kind !== 'split' || s.rows.length < 3) continue;
		if (chosen === null || s.rows.length > steps[chosen].rows.length) chosen = id;
	}
	if (chosen === null) return null;
	const condition = tree.nodes[chosen].condition;
	const value = condition?.op === 'in' ? condition.values[0] : '';
	return { value, node: chosen, question: nodeQuestion(data, steps[chosen]) };
}

/** A drill from a data set, or null when the data set does not make a good problem. */
export function drillOf(seed: number, theme: string, data: Dataset): TreeDrill | null {
	if (classCounts(data.classes, data.training).some((c) => c < 2)) return null;
	const spread = data.attributes.every(
		(_, j) => new Set(data.training.map((e) => e.values[j])).size >= 2
	);
	if (!spread) return null;
	const result = id3(data);
	const rootStep = result.steps[0];
	if (rootStep.kind !== 'split') return null;
	const root = nodeQuestion(data, rootStep);
	if (!clearBest(root, false)) return null;
	const branch = branchOf(data, result);
	if (!branch || !clearBest(branch.question, true)) return null;
	const nodes = result.tree.nodes;
	if (nodes.length > 15 || nodes.some((nd) => nd.depth > 3)) return null;
	return { seed, theme, data, root, branch, result };
}

/** Used only if no generated data set passes: a fixed problem in the same style. */
export const FALLBACK_TEXT_ROWS: readonly (readonly string[])[] = [
	['Sunny', 'Hot', 'High', 'Weak', 'No'],
	['Sunny', 'Mild', 'High', 'Strong', 'No'],
	['Overcast', 'Hot', 'High', 'Weak', 'Yes'],
	['Rain', 'Mild', 'High', 'Weak', 'Yes'],
	['Rain', 'Cool', 'Normal', 'Strong', 'No'],
	['Sunny', 'Cool', 'Normal', 'Weak', 'Yes'],
	['Overcast', 'Cool', 'Normal', 'Strong', 'Yes'],
	['Rain', 'Mild', 'Normal', 'Weak', 'Yes']
];

function fallback(seed: number): TreeDrill {
	const theme = THEMES[0];
	const data = makeDataset({
		attributes: theme.attributes.map((a) => ({
			name: a.name,
			kind: 'categorical',
			values: a.values
		})),
		className: theme.className,
		classes: theme.classes,
		training: FALLBACK_TEXT_ROWS.map((r) => ({ values: r.slice(0, 4), label: r[4] }))
	});
	return drillOf(seed, theme.id, data)!;
}

/** A drill for `seed`: the same seed always gives the same problem. */
export function decisionTreeDrill(seed: number): TreeDrill {
	const rand = seededRandom(seed * 104729 + 23);
	for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
		const data = randomDataset(rand);
		const theme = THEMES.find((t) => t.className === data.className)?.id ?? '';
		const drill = drillOf(seed, theme, data);
		if (drill) return drill;
	}
	return fallback(seed);
}

/** The data set in the decision-tree tool's text format (for "Open in the tool"). */
export function drillDataText(drill: Pick<TreeDrill, 'data'>): string {
	return formatDataset(drill.data);
}

/** The attribute ID3 splits on at a node. */
export const bestRow = (q: NodeQuestion): GainRow => q.gains[q.best];

// ---------------------------------------------------------------------------
// Worked answers
// ---------------------------------------------------------------------------

/** A logarithm or term with three decimals and a real minus sign. */
const d3 = (x: number) => {
	const s = x.toFixed(3);
	return s.startsWith('-') ? `−${s.slice(1)}` : s;
};

/**
 * The entropy of class counts written out with every logarithm (slides 28, 46):
 * "−(2/5) log₂(2/5) − (3/5) log₂(3/5) = −(2/5)(−1.322) − (3/5)(−0.737) =
 * 0.529 + 0.442 = 0.971". A pure node: "−(4/4) log₂(4/4) − (0/4) log₂(0/4) = 0".
 */
export function entropyWork(counts: readonly number[]): string {
	const n = counts.reduce((s, c) => s + c, 0);
	if (n <= 0) return '0 (no examples)';
	const terms = entropyTerms(counts);
	const f = (c: number) => fraction(c, n);
	const formula = counts.map((c, i) => `${i ? ' − ' : '−'}(${f(c)}) log₂(${f(c)})`).join('');
	const nonzero = terms.filter((t) => t.term > 0);
	if (nonzero.length === 0) return `${formula} = 0`;
	const logs = terms
		.filter((t) => t.log !== null)
		.map((t, i) => `${i ? ' − ' : '−'}(${f(t.count)})(${d3(t.log!)})`)
		.join('');
	const value = formatMeasure(
		terms.reduce((s, t) => s + t.term, 0),
		3
	);
	return `${formula} = ${logs} = ${nonzero.map((t) => d3(t.term)).join(' + ')} = ${value}`;
}

/** Σ (|S_i|/|S|) E(S_i) written out: "5/14 × 0.971 + 4/14 × 0 + 5/14 × 0.971 = 0.694". */
export function weightedWork(row: GainRow): string {
	const n = row.branches.reduce((s, b) => s + b.size, 0);
	const terms = row.branches.map((b) => `${fraction(b.size, n)} × ${formatMeasure(b.entropy, 3)}`);
	return `${terms.join(' + ')} = ${formatMeasure(row.weighted, 3)}`;
}

/** Entropy(S) − weighted: "0.940 − 0.694 = 0.247". */
export function gainWork(q: NodeQuestion, row: GainRow): string {
	return `${formatMeasure(q.entropy, 3)} − ${formatMeasure(row.weighted, 3)} = ${formatMeasure(row.gain, 3)}`;
}

/** "2 Yes, 3 No". */
export function countsLabel(data: Dataset, counts: readonly number[]): string {
	return countsText(data.classes, counts);
}

/** Example names in a list: "1, 2, 8, 9 and 11". */
export function rowNames(data: Dataset, rows: readonly number[]): string {
	const names = rows.map((r) => data.training[r].id);
	if (names.length <= 1) return names.join('');
	return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** "example 6" or "examples 1, 3 and 9". */
export function examplesText(data: Dataset, rows: readonly number[]): string {
	return `${rows.length === 1 ? 'example' : 'examples'} ${rowNames(data, rows)}`;
}

/** The tests on the path to a node: "Outlook = Sunny and Wind = Weak" ("the root" for the root). */
export function nodePathText(drill: Pick<TreeDrill, 'result'>, id: number): string {
	const nodes = drill.result.tree.nodes;
	const parts: string[] = [];
	for (let n = nodes[id]; n.parent !== null; n = nodes[n.parent]) {
		const c = n.condition;
		parts.unshift(`${nodes[n.parent].attribute} = ${c?.op === 'in' ? c.values.join(', ') : ''}`);
	}
	return parts.length ? parts.join(' and ') : 'the root';
}

/** Why ID3 (slide 44) stops at a leaf that is not pure. */
const STOP_TEXT: Partial<Record<string, string>> = {
	'no-attributes': 'no attributes are left',
	'zero-gain': 'even the best gain is 0',
	identical: 'its examples agree on every attribute left, so every gain is 0'
};

/** A leaf of the finished tree whose examples are not all in one class. */
export interface MixedLeaf {
	node: number;
	path: string;
	counts: number[];
	/** Why ID3 stopped there. */
	reason: string;
	/** The majority is tied; the leaf takes the class listed first. */
	tie: boolean;
	label: string | null;
}

/** The leaves that are not pure, with why ID3 made them leaves (slide 44). */
export function mixedLeaves(drill: Pick<TreeDrill, 'result'>): MixedLeaf[] {
	const { tree, steps } = drill.result;
	return steps
		.filter(
			(s) => s.kind === 'leaf' && s.rows.length > 0 && s.counts.filter((c) => c > 0).length > 1
		)
		.map((s) => ({
			node: s.node,
			path: nodePathText(drill, s.node),
			counts: [...s.counts],
			reason: STOP_TEXT[s.reason ?? ''] ?? 'it cannot be split further',
			tie: s.counts.every((c) => c === s.counts[0]),
			label: tree.nodes[s.node].label
		}));
}

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------

export interface TreeAnswer {
	entropy: string;
	/** One per root candidate, in `root.gains` order. */
	gains: readonly string[];
	/** Attribute index (into `data.attributes`) chosen for the root, or null. */
	root: number | null;
	branchEntropy: string;
	/** One per branch candidate, in `branch.question.gains` order. */
	branchGains: readonly string[];
	/** Attribute index chosen for the branch, or null. */
	branchSplit: number | null;
}

export function blankTreeAnswer(drill: Pick<TreeDrill, 'root' | 'branch'>): TreeAnswer {
	return {
		entropy: '',
		gains: drill.root.gains.map(() => ''),
		root: null,
		branchEntropy: '',
		branchGains: drill.branch.question.gains.map(() => ''),
		branchSplit: null
	};
}

export interface TreeGrade {
	entropy: NumberGrade;
	gains: FieldsGrade;
	root: PartStatus;
	branchEntropy: NumberGrade;
	branchGains: FieldsGrade;
	branchSplit: PartStatus;
	/** The branch choice ties with the answer on gain but is not the first listed. */
	branchTiedOther: boolean;
}

export function gradeTree(drill: TreeDrill, answer: TreeAnswer): TreeGrade {
	const q = drill.branch.question;
	const branchSplit = gradeChoice(answer.branchSplit, bestRow(q).attribute);
	return {
		entropy: gradeNumber(answer.entropy, drill.root.entropy, ENTROPY_TOLERANCE),
		gains: gradeFields(
			answer.gains,
			drill.root.gains.map((g) => g.gain),
			GAIN_TOLERANCE
		),
		root: gradeChoice(answer.root, bestRow(drill.root).attribute),
		branchEntropy: gradeNumber(answer.branchEntropy, q.entropy, ENTROPY_TOLERANCE),
		branchGains: gradeFields(
			answer.branchGains,
			q.gains.map((g) => g.gain),
			GAIN_TOLERANCE
		),
		branchSplit,
		branchTiedOther:
			branchSplit === 'wrong' && q.ties.some((i) => q.gains[i].attribute === answer.branchSplit)
	};
}

/**
 * One feedback line per part, without giving the answers away. Part 2 is
 * graded only when it was open; `opened` says this check opened it.
 */
export function treeFeedback(
	drill: TreeDrill,
	grade: TreeGrade,
	part2: boolean,
	opened = false
): FeedbackLine[] {
	const rootLine = line('Root split', grade.root);
	if (opened) rootLine.text += ' Part 2 is open below.';
	const lines = [
		numberLine('Entropy(S)', grade.entropy),
		fieldsLine('Information gain', grade.gains, drill.root.gains.length),
		rootLine
	];
	if (!part2) return lines;
	const q = drill.branch.question;
	return [
		...lines,
		numberLine('Entropy of the branch', grade.branchEntropy),
		fieldsLine('Information gain in the branch', grade.branchGains, q.gains.length),
		line(
			'Split of the branch',
			grade.branchSplit,
			grade.branchTiedOther
				? 'wrong: that attribute ties for the highest gain, and ties go to the attribute listed first.'
				: 'wrong.'
		)
	];
}
