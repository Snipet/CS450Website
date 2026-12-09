/**
 * Confusion-matrix practice (Decision Trees, slides 62–64): the actual class
 * yᵢ and the predicted class ŷᵢ of a set of test records, or a confusion
 * matrix given as counts. The answers are
 *
 * 1. from records: the confusion matrix, rows the actual class and columns
 *    the predicted class (slide 63); from a given matrix: the total number of
 *    predictions, the number of correct predictions, and one class's row
 *    total (records of that actual class) and column total (records
 *    predicted as that class);
 * 2. accuracy = (f₁₁ + f₀₀) / (f₁₁ + f₁₀ + f₀₁ + f₀₀) and error rate =
 *    (f₁₀ + f₀₁) / (f₁₁ + f₁₀ + f₀₁ + f₀₀) (slide 64), the same as
 *    (1/n) Σ I(yᵢ ≠ ŷᵢ) (slide 62). With three classes: the diagonal over
 *    the total, and the other cells over the total.
 *
 * The decks define accuracy and error rate (and MSE for regression), no other
 * rates, so no others are asked.
 *
 * Everything is computed with the learning engine (`confusionMatrix`,
 * `summarizeMatrix`, `binaryCounts`, `errorRate`, `classifyMammal`).
 * Conventions (stated on the page):
 * - rows are the actual class and columns the predicted class; with two
 *   classes the first class named is Class = 1 (Yes for "Mammal?", spam for
 *   spam/ham), as the tool's matrix does;
 * - accuracy and error rate count within 0.005 (two decimals are enough), as
 *   decimals, fractions or percentages;
 * - seeds 1 and 2 of the records problems with two classes are the trees M1
 *   and M2 on the test set of slide 76 (slides 75–78); later seeds are
 *   generated.
 *
 * The worked answers and cell names are in the inline markup of
 * `rich-text.ts` (f_{11}), rendered with `RichText`; `plainText` gives them
 * for attributes.
 */
import type { Citation } from '$lib/lectures';
import {
	M1,
	M2,
	MAMMAL_TEST,
	binaryCounts,
	classifyMammal,
	confusionMatrix,
	errorRate,
	formatNumber,
	formatPercent,
	formatRecords,
	seededRandom,
	summarizeMatrix,
	type MatrixSummary,
	type RecordSet
} from '$lib/theory/learning';
import type { LinkStates } from '$lib/tools/links';
import {
	fieldsLine,
	gradeFields,
	gradeNumber,
	numberLine,
	type FeedbackLine,
	type FieldsGrade,
	type NumberGrade
} from './answers';

/** Accuracy and error rate within this count (two decimals). */
export const RATE_TOLERANCE = 0.005;

export type MatrixSource = 'records' | 'matrix';
export type ClassCount = 2 | 3;

export interface MatrixDrillSettings {
	/** Test records to tally, or a confusion matrix given as counts. */
	source: MatrixSource;
	classCount: ClassCount;
	seed: number;
}

export interface MatrixOrigin {
	/** "Tree M1 (slide 75)". */
	model: string;
	cite: Citation;
	/** The error rate the slide prints for it on the test set. */
	slideError: string;
}

export interface MatrixDrill extends MatrixDrillSettings {
	/** Class names; with two classes the first is Class = 1. */
	classes: string[];
	/** Records problems: the test records (named for the slide's test set); null for a given matrix. */
	records: RecordSet | null;
	/** The slide model the records come from (seeds 1 and 2); null when generated. */
	origin: MatrixOrigin | null;
	/** matrix[a][p]: records of actual class a predicted as p. */
	matrix: number[][];
	summary: MatrixSummary;
	/** Matrix problems: the class whose row and column totals are asked. */
	asked: number;
}

/** Two-class names (first: Class = 1): the "Mammal?" class of slide 76, spam/ham of slides 32–33. */
const TWO_CLASSES: readonly (readonly [string, string])[] = [
	['Yes', 'No'],
	['spam', 'ham']
];
/** Three-class names: the classes of Machine Learning slide 21 and of slides 4–5. */
const THREE_CLASSES: readonly (readonly [string, string, string])[] = [
	['cat', 'dog', 'ship'],
	['apple', 'pear', 'tomato']
];
/** Totals of a given two-class matrix and of a three-class one. */
const TOTALS_2 = [20, 40, 50, 60, 80, 100, 120, 150, 200];
const TOTALS_3 = [30, 40, 45, 50, 60, 80, 100];
const ATTEMPTS = 500;

type Random = () => number;
const pick = <T>(rand: Random, list: readonly T[]): T => list[Math.floor(rand() * list.length)];
const between = (rand: Random, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
const uniform = (rand: Random, lo: number, hi: number) => lo + rand() * (hi - lo);

/** The class name: "Class = 1" or "Class = 0" with two classes, the name with more. */
export function classLabel(classes: readonly string[], i: number): string {
	return classes.length === 2 ? `Class = ${i === 0 ? 1 : 0}` : classes[i];
}

/** "Class = 1 (Yes)" with two classes, the name with more. */
export function classTitle(classes: readonly string[], i: number): string {
	return classes.length === 2 ? `${classLabel(classes, i)} (${classes[i]})` : classes[i];
}

/**
 * f_{11}, f_{10}, f_{01}, f_{00} with two classes, in the inline markup (the digits: actual,
 * predicted; 1 is the first class); "actual cat, predicted dog" with more.
 */
export function cellName(classes: readonly string[], a: number, p: number): string {
	if (classes.length === 2) return `f_{${a === 0 ? 1 : 0}${p === 0 ? 1 : 0}}`;
	return `actual ${classes[a]}, predicted ${classes[p]}`;
}

/** Tree M1 or M2 on the slide 76 test set. */
function mammalRecords(which: 'M1' | 'M2'): RecordSet {
	const tree = which === 'M1' ? M1 : M2;
	return {
		classes: ['Yes', 'No'],
		records: MAMMAL_TEST.map((r) => ({
			name: r.name,
			actual: r.mammal,
			predicted: classifyMammal(tree, r).predicted
		}))
	};
}

const ORIGINS: Record<'M1' | 'M2', MatrixOrigin> = {
	M1: { model: 'Tree M1', cite: { deck: 'decision-trees', slide: [75, 76] }, slideError: '30%' },
	M2: { model: 'Tree M2', cite: { deck: 'decision-trees', slide: [77, 78] }, slideError: '10%' }
};

function matrixOf(set: RecordSet): number[][] {
	return confusionMatrix(
		set.records.map((r) => r.actual),
		set.records.map((r) => r.predicted),
		set.classes
	);
}

/** Generated records are kept when every class is both right and wrong somewhere. */
function clearRecords(m: number[][]): boolean {
	const s = summarizeMatrix(m);
	if (m.length === 2) {
		const { f11, f10, f01, f00 } = binaryCounts(m);
		return f11 >= 2 && f00 >= 2 && f10 >= 1 && f01 >= 1 && s.accuracy >= 0.55 && s.accuracy <= 0.9;
	}
	return (
		m.every((row, a) => row[a] >= 1 && s.rowTotals[a] >= 3) &&
		s.wrong >= 3 &&
		s.accuracy >= 0.5 &&
		s.accuracy <= 0.85
	);
}

function generatedRecords(rand: Random, classCount: ClassCount): RecordSet {
	const classes: string[] = [
		...(classCount === 2 ? pick(rand, TWO_CLASSES) : pick(rand, THREE_CLASSES))
	];
	let set: RecordSet = { classes, records: [] };
	for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
		const n = classCount === 2 ? between(rand, 10, 16) : between(rand, 12, 16);
		const records = Array.from({ length: n }, () => {
			const a = Math.floor(rand() * classCount);
			let p = a;
			if (rand() >= 0.72) p = (a + 1 + Math.floor(rand() * (classCount - 1))) % classCount;
			return { actual: classes[a], predicted: classes[p] };
		});
		set = { classes, records };
		if (clearRecords(matrixOf(set))) return set;
	}
	return set;
}

/** Splits `total` into a row: `right` on the diagonal, the rest over the other columns. */
function row(rand: Random, k: number, a: number, total: number, right: number): number[] {
	const out = new Array<number>(k).fill(0);
	out[a] = right;
	const others = [...Array(k).keys()].filter((p) => p !== a);
	let rest = total - right;
	others.forEach((p, j) => {
		const share = j === others.length - 1 ? rest : Math.round(rest * uniform(rand, 0.25, 0.75));
		out[p] = share;
		rest -= share;
	});
	return out;
}

/** A given matrix: every cell at least 1 with two classes, every row right and wrong with three. */
function generatedMatrix(rand: Random, classCount: ClassCount): number[][] {
	let m: number[][] = [];
	for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
		const total = pick(rand, classCount === 2 ? TOTALS_2 : TOTALS_3);
		const shares = Array.from({ length: classCount }, () => uniform(rand, 0.6, 1.4));
		const sum = shares.reduce((a, s) => a + s, 0);
		const rows = shares.map((s) => Math.round((s / sum) * total));
		rows[classCount - 1] = total - rows.slice(0, -1).reduce((a, r) => a + r, 0);
		m = rows.map((t, a) => row(rand, classCount, a, t, Math.round(t * uniform(rand, 0.6, 0.95))));
		const s = summarizeMatrix(m);
		const ok =
			classCount === 2
				? m.flat().every((v) => v >= 1)
				: m.every((r, a) => r[a] >= 2 && s.rowTotals[a] - r[a] >= 1);
		if (ok && s.accuracy >= 0.6 && s.accuracy <= 0.95) return m;
	}
	return m;
}

/** A drill for the settings: the same settings always give the same problem. */
export function matrixDrill(settings: MatrixDrillSettings): MatrixDrill {
	const { source, classCount, seed } = settings;
	const rand = seededRandom(seed * 7919 + (source === 'matrix' ? 101 : 0) + classCount * 13);
	if (source === 'records') {
		const slide =
			classCount === 2 && (seed === 1 || seed === 2) ? (seed === 1 ? 'M1' : 'M2') : null;
		const records = slide ? mammalRecords(slide) : generatedRecords(rand, classCount);
		const matrix = matrixOf(records);
		return {
			...settings,
			classes: records.classes,
			records,
			origin: slide ? ORIGINS[slide] : null,
			matrix,
			summary: summarizeMatrix(matrix),
			asked: 0
		};
	}
	const classes = [...(classCount === 2 ? pick(rand, TWO_CLASSES) : pick(rand, THREE_CLASSES))];
	const matrix = generatedMatrix(rand, classCount);
	return {
		...settings,
		classes,
		records: null,
		origin: null,
		matrix,
		summary: summarizeMatrix(matrix),
		asked: Math.floor(rand() * classCount)
	};
}

/** The drill in the evaluation tool's link state: its records, or its typed counts. */
export function matrixLinkState(drill: MatrixDrill): LinkStates['evaluation'] {
	if (drill.records) return { tab: 'matrix', records: formatRecords(drill.records) };
	return { tab: 'matrix', matrixMode: 'counts', counts: drill.matrix.map((r) => [...r]) };
}

// ---------------------------------------------------------------------------
// Worked answers
// ---------------------------------------------------------------------------

/** "7/10 = 0.7" or "7/12 ≈ 0.583" (three decimals). */
export function ratioText(numerator: number, denominator: number): string {
	if (!denominator) return `${numerator}/${denominator}`;
	const v = numerator / denominator;
	const exact = Math.abs(Math.round(v * 1000) / 1000 - v) < 1e-12;
	return `${numerator}/${denominator} ${exact ? '=' : '≈'} ${formatNumber(v, 3)}`;
}

/** A rate as a percentage: "30%", "58.3%". */
export const percentText = (v: number) => formatPercent(v, 1);

/** Sum written out: "1 + 3 + 0 + 6". */
const plus = (xs: readonly number[]) => xs.join(' + ');

/** Cells of the matrix in reading order (row by row), as [actual, predicted]. */
export function cellsInOrder(k: number): [number, number][] {
	return [...Array(k).keys()].flatMap((a) =>
		[...Array(k).keys()].map((p) => [a, p] as [number, number])
	);
}

/**
 * Accuracy written out as slide 64 does, in the inline markup:
 * "(f_{11} + f_{00}) / (f_{11} + f_{10} + f_{01} + f_{00}) = (1 + 6) / (1 + 3 + 0 + 6) = 7/10 = 0.7".
 * With three classes: the diagonal over the total.
 */
export function accuracyWork(drill: Pick<MatrixDrill, 'classes' | 'matrix' | 'summary'>): string {
	const { classes, matrix: m, summary: s } = drill;
	const k = classes.length;
	const diag = [...Array(k).keys()].map((i) => m[i][i]);
	if (k === 2) {
		const { f11, f10, f01, f00 } = binaryCounts(m);
		return `(f_{11} + f_{00}) / (f_{11} + f_{10} + f_{01} + f_{00}) = (${plus([f11, f00])}) / (${plus([f11, f10, f01, f00])}) = ${ratioText(s.correct, s.total)}`;
	}
	return `(${plus(diag)}) / ${s.total} = ${ratioText(s.correct, s.total)}`;
}

/** Error rate written out as slide 64 does: "(f_{10} + f_{01}) / (…) = (3 + 0) / (…) = 3/10 = 0.3". */
export function errorWork(drill: Pick<MatrixDrill, 'classes' | 'matrix' | 'summary'>): string {
	const { classes, matrix: m, summary: s } = drill;
	const k = classes.length;
	if (k === 2) {
		const { f11, f10, f01, f00 } = binaryCounts(m);
		return `(f_{10} + f_{01}) / (f_{11} + f_{10} + f_{01} + f_{00}) = (${plus([f10, f01])}) / (${plus([f11, f10, f01, f00])}) = ${ratioText(s.wrong, s.total)}`;
	}
	const off = cellsInOrder(k)
		.filter(([a, p]) => a !== p)
		.map(([a, p]) => m[a][p]);
	return `(${plus(off)}) / ${s.total} = ${ratioText(s.wrong, s.total)}`;
}

export interface CellTally {
	actual: number;
	predicted: number;
	/** Record numbers (1-based) in this cell. */
	records: number[];
}

/** For each cell in reading order, the records that fall in it. */
export function cellTallies(drill: Pick<MatrixDrill, 'classes' | 'records'>): CellTally[] {
	const { classes, records } = drill;
	return cellsInOrder(classes.length).map(([a, p]) => ({
		actual: a,
		predicted: p,
		records: (records?.records ?? []).flatMap((r, i) =>
			r.actual === classes[a] && r.predicted === classes[p] ? [i + 1] : []
		)
	}));
}

/** The records whose prediction is wrong (1-based), and (1/n) Σ I(yᵢ ≠ ŷᵢ). */
export function indicatorSum(drill: Pick<MatrixDrill, 'records'>): {
	wrong: number[];
	rate: number;
} {
	const records = drill.records?.records ?? [];
	return {
		wrong: records.flatMap((r, i) => (r.actual !== r.predicted ? [i + 1] : [])),
		rate: errorRate(
			records.map((r) => r.actual),
			records.map((r) => r.predicted)
		)
	};
}

/** "f_{11} + f_{10} = 40 + 10 = 50": the asked class's row total, written out. */
export function rowWork(drill: Pick<MatrixDrill, 'classes' | 'matrix' | 'asked'>): string {
	const { classes, matrix: m, asked: a } = drill;
	const k = classes.length;
	const cells = [...Array(k).keys()];
	const values = cells.map((p) => m[a][p]);
	const total = values.reduce((x, v) => x + v, 0);
	if (k === 2)
		return `${cells.map((p) => cellName(classes, a, p)).join(' + ')} = ${plus(values)} = ${total}`;
	return `${plus(values)} = ${total}`;
}

/** The asked class's column total, written out. */
export function columnWork(drill: Pick<MatrixDrill, 'classes' | 'matrix' | 'asked'>): string {
	const { classes, matrix: m, asked: p } = drill;
	const k = classes.length;
	const cells = [...Array(k).keys()];
	const values = cells.map((a) => m[a][p]);
	const total = values.reduce((x, v) => x + v, 0);
	if (k === 2)
		return `${cells.map((a) => cellName(classes, a, p)).join(' + ')} = ${plus(values)} = ${total}`;
	return `${plus(values)} = ${total}`;
}

/** "f_{11} + f_{10} + f_{01} + f_{00} = …" (or every cell) and the diagonal, written out. */
export function totalWork(drill: Pick<MatrixDrill, 'classes' | 'matrix' | 'summary'>): {
	total: string;
	correct: string;
} {
	const { classes, matrix: m, summary: s } = drill;
	const k = classes.length;
	const all = cellsInOrder(k);
	const diag = [...Array(k).keys()];
	if (k === 2) {
		const { f11, f10, f01, f00 } = binaryCounts(m);
		return {
			total: `f_{11} + f_{10} + f_{01} + f_{00} = ${plus([f11, f10, f01, f00])} = ${s.total}`,
			correct: `f_{11} + f_{00} = ${plus([f11, f00])} = ${s.correct}`
		};
	}
	return {
		total: `${plus(all.map(([a, p]) => m[a][p]))} = ${s.total}`,
		correct: `${plus(diag.map((i) => m[i][i]))} = ${s.correct}`
	};
}

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------

export interface MatrixAnswer {
	/** Records problems: the typed matrix, rows actual, columns predicted. */
	cells: readonly (readonly string[])[];
	/** Given-matrix problems. */
	total: string;
	correct: string;
	row: string;
	column: string;
	accuracy: string;
	errorRate: string;
}

export function blankMatrixAnswer(drill: Pick<MatrixDrill, 'classes'>): MatrixAnswer {
	const k = drill.classes.length;
	return {
		cells: Array.from({ length: k }, () => Array.from({ length: k }, () => '')),
		total: '',
		correct: '',
		row: '',
		column: '',
		accuracy: '',
		errorRate: ''
	};
}

export interface MatrixGrade {
	/** Records problems only; `wrong` indexes cells in reading order. */
	cells: FieldsGrade | null;
	/** Given-matrix problems only. */
	total: NumberGrade | null;
	correct: NumberGrade | null;
	row: NumberGrade | null;
	column: NumberGrade | null;
	accuracy: NumberGrade;
	errorRate: NumberGrade;
}

export function gradeMatrix(drill: MatrixDrill, answer: MatrixAnswer): MatrixGrade {
	const s = drill.summary;
	const given = drill.source === 'matrix';
	return {
		cells: given ? null : gradeFields(answer.cells.flat(), drill.matrix.flat(), 0),
		total: given ? gradeNumber(answer.total, s.total, 0) : null,
		correct: given ? gradeNumber(answer.correct, s.correct, 0) : null,
		row: given ? gradeNumber(answer.row, s.rowTotals[drill.asked], 0) : null,
		column: given ? gradeNumber(answer.column, s.columnTotals[drill.asked], 0) : null,
		accuracy: gradeNumber(answer.accuracy, s.accuracy, RATE_TOLERANCE),
		errorRate: gradeNumber(answer.errorRate, s.errorRate, RATE_TOLERANCE)
	};
}

/** One feedback line per part, without giving the answers away. */
export function matrixFeedback(drill: MatrixDrill, grade: MatrixGrade): FeedbackLine[] {
	const lines: FeedbackLine[] = [];
	const title = classTitle(drill.classes, drill.asked);
	if (grade.cells)
		lines.push(fieldsLine('Confusion matrix', grade.cells, drill.classes.length ** 2));
	if (grade.total) lines.push(numberLine('Total number of predictions', grade.total));
	if (grade.correct) lines.push(numberLine('Number of correct predictions', grade.correct));
	if (grade.row) lines.push(numberLine(`Records of actual ${title}`, grade.row));
	if (grade.column) lines.push(numberLine(`Records predicted as ${title}`, grade.column));
	lines.push(numberLine('Accuracy', grade.accuracy), numberLine('Error rate', grade.errorRate));
	return lines;
}
