/**
 * Softmax practice (Neural Networks, slides 11–13): raw scores (logits) for
 * three or four classes; the answers are e^z for each class, the total, and
 * the softmax probabilities, softmax(zᵢ) = e^zᵢ / Σⱼ e^zⱼ (slide 12); the
 * cross-entropy loss −ln p of the correct class (slide 13, natural log); and
 * the probabilities at a temperature T, which divides the scores before the
 * softmax (slide 12 notes), with whether that makes the distribution sharper
 * or flatter. Everything is computed with the engine's `softmax` and
 * `crossEntropy`.
 *
 * Conventions (stated on the page):
 * - Scores are integers or halves from −2 to 3, all different, 1.5 to 4
 *   apart from lowest to highest, so no probability at T = 1 is below 0.006
 *   and the loss of the correct class can be worked out from a three-decimal
 *   p.
 * - T is 0.5 or 2. T < 1 makes the winner more dominant (sharper), T > 1
 *   flattens the probabilities (slide 12 notes).
 * - e^z is written with two decimals, probabilities with three (as in the
 *   slide 12 table); the tolerances below accept those roundings. A loss
 *   counts when it is within LOSS_TOLERANCE of −ln p for the exact p or for p
 *   rounded to three decimals.
 */
import { crossEntropy, seededRandom, softmax, type SoftmaxResult } from '$lib/theory/neural';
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

/** Tolerances for typed values. */
export const EXP_TOLERANCE = 0.01;
export const TOTAL_TOLERANCE = 0.02;
export const PROB_TOLERANCE = 0.005;
export const LOSS_TOLERANCE = 0.01;

/** The temperatures asked about. */
export const DRILL_TEMPERATURES: readonly number[] = [0.5, 2];

/** Class names; a problem takes the first three or four of one list (the first is slide 11's). */
export const CLASS_SETS: readonly (readonly string[])[] = [
	['Cat', 'Dog', 'Truck', 'Bird'],
	['Car', 'Bus', 'Bike', 'Train'],
	['Apple', 'Banana', 'Cherry', 'Grape'],
	['Sunny', 'Rainy', 'Snowy', 'Foggy'],
	['Rock', 'Paper', 'Scissors', 'Lizard']
];

/** Scores a problem draws from: integers and halves from −2 to 3. */
const SCORES = [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3];
const INTEGER_SCORES = SCORES.filter(Number.isInteger);

export type Shape = 'sharper' | 'flatter';

export interface SoftmaxDrill {
	seed: number;
	names: string[];
	/** Raw scores z, one per class, in the listed order. */
	scores: number[];
	/** Index of the correct class. */
	correct: number;
	/** Softmax at T = 1: e^z, the total, the probabilities. */
	plain: SoftmaxResult;
	/** Cross-entropy loss −ln p of the correct class at T = 1. */
	loss: number;
	T: number;
	/** Softmax of z / T. */
	tempered: SoftmaxResult;
	shape: Shape;
}

type Random = () => number;
const pick = <T>(rand: Random, list: readonly T[]): T => list[Math.floor(rand() * list.length)];

function shuffled<T>(rand: Random, list: readonly T[]): T[] {
	const out = [...list];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/** n different scores, 1.5 to 4 apart from the lowest to the highest. */
export function randomScores(rand: Random, n: number): number[] {
	const pool = rand() < 0.6 ? INTEGER_SCORES : SCORES;
	for (let attempt = 0; attempt < 200; attempt++) {
		const scores = shuffled(rand, pool).slice(0, n);
		const spread = Math.max(...scores) - Math.min(...scores);
		if (spread >= 1.5 && spread <= 4) return scores;
	}
	return [2, 1, -1, 0].slice(0, n);
}

/** A drill for `seed`. */
export function softmaxDrill(seed: number): SoftmaxDrill {
	const rand = seededRandom(seed * 104729 + 41);
	const n = rand() < 0.7 ? 3 : 4;
	const names = pick(rand, CLASS_SETS).slice(0, n);
	const scores = randomScores(rand, n);
	const correct = Math.floor(rand() * n);
	const T = pick(rand, DRILL_TEMPERATURES);
	const plain = softmax(scores, 1);
	return {
		seed,
		names,
		scores,
		correct,
		plain,
		loss: crossEntropy(plain.rows[correct].probability),
		T,
		tempered: softmax(scores, T),
		shape: T < 1 ? 'sharper' : 'flatter'
	};
}

/** The probability of the class with the largest score. */
export const topProbability = (r: SoftmaxResult) => r.rows[r.argmax].probability;

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------

export interface SoftmaxAnswer {
	exps: readonly string[];
	total: string;
	probs: readonly string[];
	loss: string;
	tempProbs: readonly string[];
	shape: Shape | null;
}

export function blankSoftmaxAnswer(drill: Pick<SoftmaxDrill, 'scores'>): SoftmaxAnswer {
	const blanks = () => drill.scores.map(() => '');
	return { exps: blanks(), total: '', probs: blanks(), loss: '', tempProbs: blanks(), shape: null };
}

export interface SoftmaxGrade {
	exps: FieldsGrade;
	total: NumberGrade;
	probs: FieldsGrade;
	loss: NumberGrade;
	tempProbs: FieldsGrade;
	shape: PartStatus;
}

/** The losses accepted: −ln p for the exact p and for p rounded to three decimals. */
export function acceptedLosses(p: number): number[] {
	const rounded = Number(p.toFixed(3));
	return [crossEntropy(p), ...(rounded > 0 ? [crossEntropy(rounded)] : [])];
}

export function gradeSoftmax(drill: SoftmaxDrill, answer: SoftmaxAnswer): SoftmaxGrade {
	const { plain, tempered } = drill;
	return {
		exps: gradeFields(
			answer.exps,
			plain.rows.map((r) => r.exp),
			EXP_TOLERANCE
		),
		total: gradeNumber(answer.total, plain.total, TOTAL_TOLERANCE),
		probs: gradeFields(
			answer.probs,
			plain.rows.map((r) => r.probability),
			PROB_TOLERANCE
		),
		loss: gradeNumber(
			answer.loss,
			acceptedLosses(plain.rows[drill.correct].probability),
			LOSS_TOLERANCE
		),
		tempProbs: gradeFields(
			answer.tempProbs,
			tempered.rows.map((r) => r.probability),
			PROB_TOLERANCE
		),
		shape: gradeChoice(answer.shape, drill.shape)
	};
}

/** One feedback line per part, without giving the answers away. */
export function softmaxFeedback(drill: SoftmaxDrill, grade: SoftmaxGrade): FeedbackLine[] {
	const n = drill.scores.length;
	return [
		fieldsLine('e^z', grade.exps, n),
		numberLine('Total', grade.total),
		fieldsLine('Softmax', grade.probs, n),
		numberLine('Loss', grade.loss),
		fieldsLine(`Probabilities at T = ${drill.T}`, grade.tempProbs, n),
		line('Sharper or flatter', grade.shape)
	];
}
