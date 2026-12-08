/**
 * Ensemble classification by voting (Ensemble Methods, slides 3–7, 23, 29,
 * 36–37): the predictions, 1 or -1, of t base classifiers on a few test
 * points, with the importance α_i AdaBoost gave each. The answers are
 *
 * 1. the majority-vote class at each point (bagging, slides 3, 18, 23: each
 *    vote counts once; the class is the sign of the sum of the votes);
 * 2. the weighted sum Σ α_i C_i(x) and its sign at each point (AdaBoost,
 *    slides 36–37: "Prediction made by each base classifier C_i is weighted
 *    by α_i");
 * 3. for n independent base classifiers with error rate ε each: how many must
 *    be wrong for the vote to be wrong, the ensemble error
 *    e_ensemble = Σ_{i > n/2} C(n, i) εⁱ (1 − ε)ⁿ⁻ⁱ (slide 5), the error if the
 *    n classifiers were identical (ε, slide 4), and whether the vote errs less
 *    or more often than one classifier (slides 6–7: less when ε < 0.5).
 *
 * Everything is computed with the trees engine (`stumpPredict`, `tallyVotes`,
 * `classifierImportance`, `ensembleTerms`, `ensembleError`,
 * `wrongVotesNeeded`). Conventions (stated on the page):
 * - The base classifiers are decision stumps (If x <= k then y = a, else b),
 *   one per boosting round; t is odd (3, 5 or 7), so a majority vote is
 *   never tied. Their α_i = ½ ln((1 − ε_i)/ε_i) (slide 29) for errors ε_i
 *   from 0.03 to 0.4, given with three decimals; the sums use those values.
 * - Problems are kept clear: the weighted vote disagrees with the majority
 *   vote at one point at least, every weighted sum is at least 0.1 away from
 *   0, the majority vote predicts both classes, and (with five or seven
 *   classifiers) no classifier outweighs all the others together.
 * - Part 3 takes n = 3, 5 or 7 and an ε (never 0.5) whose e_ensemble is at
 *   least 0.02, so it can be worked by hand.
 */
import {
	type Label,
	type StumpRule,
	type VoteSummary,
	type VoteTerm,
	classifierImportance,
	ensembleError,
	ensembleTerms,
	numberText,
	seededRandom,
	stumpPredict,
	tallyVotes,
	wrongVotesNeeded
} from '$lib/theory/trees';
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

/** Weighted sums (three decimals) within this count. */
export const SUM_TOLERANCE = 0.01;
/** Ensemble error rates within this count. */
export const ERROR_TOLERANCE = 0.001;
/** Every weighted sum is at least this far from 0. */
export const SUM_MARGIN = 0.1;

/** Base classifier errors α is computed from (slide 34's ε₁ = 0.03 among them). */
const BASE_ERRORS = [0.03, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4];
/** Numbers of base classifiers (odd). */
const CLASSIFIER_COUNTS = [3, 5, 5, 7];
/** Numbers of test points. */
const POINT_COUNTS = [4, 5, 5];
/** Test point x values: the slide 19 data's x. */
const XS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
/** Split points of the stumps: midpoints between the x values, and 0.05 below them all. */
const SPLITS = [0.05, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95];
/** Part 3: n and ε a problem draws from. */
const ENSEMBLE_SIZES = [3, 5, 5, 7];
const ENSEMBLE_ERRORS = [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.1, 0.2, 0.3, 0.55, 0.6, 0.7];
/** Part 3's e_ensemble is at least this. */
const MIN_ENSEMBLE_ERROR = 0.02;
const ATTEMPTS = 2000;

export type Comparison = 'lower' | 'higher';

export interface VoteDrill {
	seed: number;
	/** x of each test point, ascending. */
	points: number[];
	/** The base classifiers C_1 … C_t (decision stumps; not shown in the problem). */
	stumps: StumpRule[];
	/** α_i as given: three decimals. */
	alphas: number[];
	/** C_i(x_j): one row per classifier, one entry per point. */
	predictions: Label[][];
	/** Each vote counted once: sums and signs per point. */
	majority: VoteSummary;
	/** Votes weighted by α: Σ α_i C_i(x) and its sign per point. */
	weighted: VoteSummary;
	/** Points where the two votes disagree. */
	differ: number[];
	/** Part 3: n independent base classifiers with error rate ε. */
	n: number;
	eps: number;
	/** The fewest wrong classifiers that make the vote wrong. */
	needed: number;
	/** The terms C(n, i) εⁱ (1 − ε)ⁿ⁻ⁱ for i = needed … n. */
	terms: VoteTerm[];
	/** e_ensemble. */
	error: number;
	/** Whether the vote errs less often than one classifier. */
	comparison: Comparison;
}

type Random = () => number;
const pick = <T>(rand: Random, list: readonly T[]): T => list[Math.floor(rand() * list.length)];
const round3 = (x: number) => Math.round(x * 1000) / 1000;

/** α given with three decimals: ½ ln((1 − ε)/ε) (slide 29). */
export const givenAlpha = (eps: number) => round3(classifierImportance(eps));

function randomStump(rand: Random): StumpRule {
	const left: Label = rand() < 0.5 ? 1 : -1;
	const constant = rand() < 0.12;
	const right: Label = constant ? left : left === 1 ? -1 : 1;
	return { threshold: pick(rand, SPLITS), left, right, constant };
}

/** Sums and signs of the votes; the 1-D data's labels are not used (no "True" row is asked). */
function tally(points: readonly number[], predictions: Label[][], weights?: number[]): VoteSummary {
	return tallyVotes({ x: [...points], y: points.map(() => 1 as Label) }, predictions, weights);
}

/** Whether a set of classifiers makes a clear problem (see the module comment). */
function clear(drillPart: Pick<VoteDrill, 'alphas' | 'predictions' | 'majority' | 'weighted'>) {
	const { alphas, predictions, majority, weighted } = drillPart;
	const total = alphas.reduce((s, a) => s + a, 0);
	// With three classifiers the weighted vote can only differ when one outweighs the other two.
	if (alphas.length > 3 && alphas.some((a) => a >= total - a)) return false;
	if (new Set(predictions.map((p) => p.join())).size < 2) return false;
	if (!majority.signs.includes(1) || !majority.signs.includes(-1)) return false;
	if (weighted.sums.some((s) => Math.abs(s) < SUM_MARGIN)) return false;
	return majority.signs.some((s, j) => s !== weighted.signs[j]);
}

/** Part 3's n and ε. */
function ensembleNumbers(rand: Random): { n: number; eps: number } {
	for (let attempt = 0; attempt < 100; attempt++) {
		const n = pick(rand, ENSEMBLE_SIZES);
		const eps = pick(rand, ENSEMBLE_ERRORS);
		if (ensembleError(n, eps) >= MIN_ENSEMBLE_ERROR) return { n, eps };
	}
	return { n: 5, eps: 0.3 };
}

/** The votes part of a drill, or null when the classifiers do not make a clear problem. */
function votesOf(
	points: number[],
	stumps: StumpRule[],
	alphas: number[]
): Pick<
	VoteDrill,
	'points' | 'stumps' | 'alphas' | 'predictions' | 'majority' | 'weighted' | 'differ'
> | null {
	const predictions = stumps.map((s) => points.map((x) => stumpPredict(s, x)));
	const majority = tally(points, predictions);
	const weighted = tally(points, predictions, alphas);
	const part = { alphas, predictions, majority, weighted };
	if (!clear(part)) return null;
	const differ = points.map((_, j) => j).filter((j) => majority.signs[j] !== weighted.signs[j]);
	return { points, stumps, ...part, differ };
}

/**
 * Used only if no generated problem passes: AdaBoost's three stumps of slide 37 plus two
 * more, with α from ε = 0.3, 0.35, 0.03, 0.25, 0.05 (the votes differ at x = 0.8 and 1).
 */
export const FALLBACK = {
	points: [0.2, 0.4, 0.6, 0.8, 1],
	stumps: [
		{ threshold: 0.75, left: -1, right: 1, constant: false },
		{ threshold: 0.05, left: 1, right: 1, constant: true },
		{ threshold: 0.3, left: 1, right: -1, constant: false },
		{ threshold: 0.45, left: -1, right: 1, constant: false },
		{ threshold: 0.55, left: 1, right: -1, constant: false }
	] as StumpRule[],
	alphas: [0.424, 0.31, 1.738, 0.549, 1.472]
};

/** A drill for `seed`: the same seed always gives the same problem. */
export function ensembleVoteDrill(seed: number): VoteDrill {
	const rand = seededRandom(seed * 104729 + 61);
	let votes: ReturnType<typeof votesOf> = null;
	for (let attempt = 0; attempt < ATTEMPTS && !votes; attempt++) {
		const t = pick(rand, CLASSIFIER_COUNTS);
		const m = pick(rand, POINT_COUNTS);
		const xs = [...XS];
		const points: number[] = [];
		while (points.length < m) points.push(xs.splice(Math.floor(rand() * xs.length), 1)[0]);
		points.sort((a, b) => a - b);
		const stumps = Array.from({ length: t }, () => randomStump(rand));
		const alphas = stumps.map(() => givenAlpha(pick(rand, BASE_ERRORS)));
		votes = votesOf(points, stumps, alphas);
	}
	votes ??= votesOf(FALLBACK.points, FALLBACK.stumps, FALLBACK.alphas)!;
	const { n, eps } = ensembleNumbers(rand);
	const error = ensembleError(n, eps);
	return {
		seed,
		...votes,
		n,
		eps,
		needed: wrongVotesNeeded(n),
		terms: ensembleTerms(n, eps),
		error,
		comparison: error < eps ? 'lower' : 'higher'
	};
}

// ---------------------------------------------------------------------------
// Worked answers
// ---------------------------------------------------------------------------

/** A number with a real minus sign and exactly `digits` decimals. */
export function fixed(x: number, digits = 3): string {
	const s = x.toFixed(digits);
	return s.startsWith('-') && Number(s) !== 0 ? `−${s.slice(1)}` : s.replace(/^-/, '');
}

/** A vote as written in the slides' tables: 1 or −1. */
export const voteText = (v: Label) => (v < 0 ? '−1' : '1');

/**
 * The weighted sum at a point as slide 37 writes it,
 * "−1 × 1.738 + 1 × 2.778 + 1 × 4.120 = 5.160" (a later −1 is written "− 1 × …").
 */
export function weightedWork(
	drill: Pick<VoteDrill, 'alphas' | 'predictions' | 'weighted'>,
	j: number
): string {
	const terms = drill.alphas.map((a, i) => {
		const v = drill.predictions[i][j];
		if (i === 0) return `${voteText(v)} × ${fixed(a)}`;
		return `${v < 0 ? '−' : '+'} 1 × ${fixed(a)}`;
	});
	return `${terms.join(' ')} = ${fixed(drill.weighted.sums[j])}`;
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** A small exponent as superscript digits. */
export const sup = (k: number) =>
	String(k)
		.split('')
		.map((c) => SUPERSCRIPTS[Number(c)])
		.join('');

/** A probability with four significant digits ("0.02438", "0.00215", "0.441"). */
export function prob(x: number): string {
	if (x === 0) return '0';
	const s = String(Number(x.toPrecision(4)));
	return s.includes('e') ? x.toFixed(10).replace(/0+$/, '') : s;
}

/** One term of the slide 5 sum: "10 × 0.3³ × 0.7² = 0.1323". */
export function termWork(drill: Pick<VoteDrill, 'n' | 'eps'>, t: VoteTerm): string {
	const q = round3(1 - drill.eps);
	const right = drill.n - t.wrong;
	return `${t.ways} × ${numberText(drill.eps)}${sup(t.wrong)} × ${numberText(q)}${sup(right)} = ${prob(t.term)}`;
}

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------

export interface VoteAnswer {
	/** Majority-vote class per point (null: not answered). */
	majority: readonly (Label | null)[];
	/** Σ α_i C_i(x) per point. */
	sums: readonly string[];
	/** Weighted-vote class per point. */
	weighted: readonly (Label | null)[];
	needed: string;
	error: string;
	identical: string;
	comparison: Comparison | null;
}

export function blankVoteAnswer(drill: Pick<VoteDrill, 'points'>): VoteAnswer {
	return {
		majority: drill.points.map(() => null),
		sums: drill.points.map(() => ''),
		weighted: drill.points.map(() => null),
		needed: '',
		error: '',
		identical: '',
		comparison: null
	};
}

/** Per-point choices: 'blank' when none is made, else 'right' only when all are right. */
export interface ChoicesGrade {
	status: PartStatus;
	/** Points answered wrong or left blank among answered ones. */
	wrong: number[];
}

export function gradeChoices(
	given: readonly (Label | null)[],
	expected: readonly Label[]
): ChoicesGrade {
	const grades = expected.map((e, j) => gradeChoice(given[j] ?? null, e));
	if (grades.every((g) => g === 'blank')) return { status: 'blank', wrong: [] };
	const wrong = grades.flatMap((g, j) => (g === 'right' ? [] : [j]));
	return { status: wrong.length ? 'wrong' : 'right', wrong };
}

export interface VoteGrade {
	majority: ChoicesGrade;
	sums: FieldsGrade;
	weighted: ChoicesGrade;
	needed: NumberGrade;
	error: NumberGrade;
	identical: NumberGrade;
	comparison: PartStatus;
}

export function gradeVotes(drill: VoteDrill, answer: VoteAnswer): VoteGrade {
	return {
		majority: gradeChoices(answer.majority, drill.majority.signs),
		sums: gradeFields(answer.sums, drill.weighted.sums, SUM_TOLERANCE),
		weighted: gradeChoices(answer.weighted, drill.weighted.signs),
		needed: gradeNumber(answer.needed, drill.needed, 0),
		error: gradeNumber(answer.error, drill.error, ERROR_TOLERANCE),
		identical: gradeNumber(answer.identical, drill.eps, ERROR_TOLERANCE),
		comparison: gradeChoice(answer.comparison, drill.comparison)
	};
}

function choicesLine(name: string, g: ChoicesGrade, count: number): FeedbackLine {
	if (g.status !== 'wrong') return line(name, g.status);
	return { status: 'wrong', text: `${name}: ${g.wrong.length} of ${count} points wrong.` };
}

/** One feedback line per part, without giving the answers away. */
export function voteFeedback(drill: VoteDrill, grade: VoteGrade): FeedbackLine[] {
	const m = drill.points.length;
	return [
		choicesLine('Majority vote', grade.majority, m),
		fieldsLine('Weighted sums', grade.sums, m),
		choicesLine('Weighted vote', grade.weighted, m),
		numberLine('Wrong classifiers needed', grade.needed),
		numberLine('Ensemble error', grade.error),
		numberLine('Error of identical classifiers', grade.identical),
		line('Compared with one classifier', grade.comparison)
	];
}
