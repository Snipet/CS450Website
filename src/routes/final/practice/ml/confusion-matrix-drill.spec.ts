import { describe, expect, it } from 'vitest';
import { plainText, richProblems } from '$lib/components/ui/rich-text';
import { MAMMAL_TEST, accuracy, errorRate, parseRecords } from '$lib/theory/learning';
import { completeEvaluationState, isSavedEvaluationState } from '$lib/tools/evaluation/state';
import {
	RATE_TOLERANCE,
	accuracyWork,
	blankMatrixAnswer,
	cellName,
	cellTallies,
	classLabel,
	classTitle,
	columnWork,
	errorWork,
	gradeMatrix,
	indicatorSum,
	matrixDrill,
	matrixFeedback,
	matrixLinkState,
	percentText,
	ratioText,
	rowWork,
	totalWork,
	type ClassCount,
	type MatrixAnswer,
	type MatrixDrill,
	type MatrixSource
} from './confusion-matrix-drill';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);
const SETTINGS: { source: MatrixSource; classCount: ClassCount }[] = [
	{ source: 'records', classCount: 2 },
	{ source: 'records', classCount: 3 },
	{ source: 'matrix', classCount: 2 },
	{ source: 'matrix', classCount: 3 }
];

function rightAnswer(d: MatrixDrill): MatrixAnswer {
	return {
		cells: d.matrix.map((row) => row.map(String)),
		total: String(d.summary.total),
		correct: String(d.summary.correct),
		row: String(d.summary.rowTotals[d.asked]),
		column: String(d.summary.columnTotals[d.asked]),
		accuracy: d.summary.accuracy.toFixed(2),
		errorRate: d.summary.errorRate.toFixed(2)
	};
}

describe('the slide 76 test set (seeds 1 and 2)', () => {
	const m1 = matrixDrill({ source: 'records', classCount: 2, seed: 1 });
	const m2 = matrixDrill({ source: 'records', classCount: 2, seed: 2 });

	it('tallies tree M1: f11 = 1, f10 = 3, f01 = 0, f00 = 6, test error rate 30% (slides 76–78)', () => {
		expect(m1.origin?.model).toBe('Tree M1');
		expect(m1.records?.records.map((r) => r.name)).toEqual(MAMMAL_TEST.map((r) => r.name));
		expect(m1.classes).toEqual(['Yes', 'No']);
		expect(m1.matrix).toEqual([
			[1, 3],
			[0, 6]
		]);
		expect(m1.summary.errorRate).toBeCloseTo(0.3, 12);
		expect(percentText(m1.summary.errorRate)).toBe(m1.origin?.slideError);
		expect(indicatorSum(m1).wrong.map((i) => m1.records!.records[i - 1].name)).toEqual([
			'Human',
			'Dolphin',
			'Spiny Anteater'
		]);
	});

	it('writes accuracy and error rate as slide 64 does', () => {
		expect(accuracyWork(m1)).toBe(
			'(f_{11} + f_{00}) / (f_{11} + f_{10} + f_{01} + f_{00}) = (1 + 6) / (1 + 3 + 0 + 6) = 7/10 = 0.7'
		);
		expect(errorWork(m1)).toBe(
			'(f_{10} + f_{01}) / (f_{11} + f_{10} + f_{01} + f_{00}) = (3 + 0) / (1 + 3 + 0 + 6) = 3/10 = 0.3'
		);
	});

	it('tallies tree M2: 3, 1, 0, 6, test error rate 10% (slide 78)', () => {
		expect(m2.origin?.model).toBe('Tree M2');
		expect(m2.matrix).toEqual([
			[3, 1],
			[0, 6]
		]);
		expect(percentText(m2.summary.errorRate)).toBe('10%');
		expect(percentText(m2.summary.errorRate)).toBe(m2.origin?.slideError);
	});

	it('lists the records of each cell', () => {
		const tallies = cellTallies(m1);
		expect(tallies.map((t) => cellName(m1.classes, t.actual, t.predicted))).toEqual([
			'f_{11}',
			'f_{10}',
			'f_{01}',
			'f_{00}'
		]);
		expect(tallies.map((t) => t.records)).toEqual([[3], [1, 8, 9], [], [2, 4, 5, 6, 7, 10]]);
	});
});

describe('generated problems', () => {
	it('are the same for the same settings and seed, and differ between seeds', () => {
		for (const s of SETTINGS) {
			expect(matrixDrill({ ...s, seed: 7 })).toEqual(matrixDrill({ ...s, seed: 7 }));
			expect(matrixDrill({ ...s, seed: 7 }).matrix).not.toEqual(
				matrixDrill({ ...s, seed: 8 }).matrix
			);
		}
	});

	it('tally records of every class, right and wrong, into a matrix of exam size', () => {
		for (const classCount of [2, 3] as const) {
			for (const seed of SEEDS.slice(2)) {
				const d = matrixDrill({ source: 'records', classCount, seed });
				const records = d.records!.records;
				expect(d.origin).toBeNull();
				expect(d.classes).toHaveLength(classCount);
				expect(records.length).toBeGreaterThanOrEqual(classCount === 2 ? 10 : 12);
				expect(records.length).toBeLessThanOrEqual(16);
				expect(d.summary.total).toBe(records.length);
				const actual = records.map((r) => r.actual);
				const predicted = records.map((r) => r.predicted);
				expect(d.summary.errorRate).toBeCloseTo(errorRate(actual, predicted), 12);
				expect(d.summary.accuracy).toBeCloseTo(accuracy(actual, predicted), 12);
				expect(indicatorSum(d).rate).toBeCloseTo(d.summary.errorRate, 12);
				// Every class is right somewhere; with two classes every cell is filled.
				d.matrix.forEach((row, a) => expect(row[a]).toBeGreaterThanOrEqual(1));
				if (classCount === 2) expect(Math.min(...d.matrix.flat())).toBeGreaterThanOrEqual(1);
				expect(d.summary.wrong).toBeGreaterThanOrEqual(classCount === 2 ? 2 : 3);
				expect(d.summary.accuracy).toBeGreaterThanOrEqual(0.5);
				expect(d.summary.accuracy).toBeLessThanOrEqual(0.9);
			}
		}
	});

	it('give matrices with every row right and wrong, totals of exam size', () => {
		for (const classCount of [2, 3] as const) {
			for (const seed of SEEDS) {
				const d = matrixDrill({ source: 'matrix', classCount, seed });
				expect(d.records).toBeNull();
				expect(d.matrix).toHaveLength(classCount);
				expect(d.summary.total).toBeGreaterThanOrEqual(20);
				expect(d.summary.total).toBeLessThanOrEqual(200);
				d.matrix.forEach((row, a) => {
					expect(row[a]).toBeGreaterThanOrEqual(1);
					expect(d.summary.rowTotals[a] - row[a]).toBeGreaterThanOrEqual(1);
				});
				expect(d.summary.accuracy).toBeGreaterThanOrEqual(0.6);
				expect(d.summary.accuracy).toBeLessThanOrEqual(0.95);
				expect(d.asked).toBeGreaterThanOrEqual(0);
				expect(d.asked).toBeLessThan(classCount);
			}
		}
	});

	it('open in the evaluation tool with the same records or counts', () => {
		for (const s of SETTINGS) {
			for (const seed of SEEDS.slice(0, 40)) {
				const d = matrixDrill({ ...s, seed });
				const link = matrixLinkState(d);
				expect(isSavedEvaluationState(link)).toBe(true);
				const state = completeEvaluationState(link);
				expect(state.tab).toBe('matrix');
				if (d.records) {
					expect(state.matrixMode).toBe('records');
					expect(parseRecords(state.records).data).toEqual(d.records);
				} else {
					expect(state.matrixMode).toBe('counts');
					expect(state.counts).toEqual(d.matrix);
				}
			}
		}
	});
});

describe('worked answers', () => {
	it('writes ratios exactly or to three decimals', () => {
		expect(ratioText(7, 10)).toBe('7/10 = 0.7');
		expect(ratioText(11, 15)).toBe('11/15 ≈ 0.733');
		expect(ratioText(13, 80)).toBe('13/80 ≈ 0.163');
		expect(ratioText(1, 8)).toBe('1/8 = 0.125');
		expect(percentText(7 / 12)).toBe('58.3%');
	});

	it('names classes and cells as slide 63 does', () => {
		expect(classLabel(['Yes', 'No'], 0)).toBe('Class = 1');
		expect(classLabel(['Yes', 'No'], 1)).toBe('Class = 0');
		expect(classTitle(['spam', 'ham'], 1)).toBe('Class = 0 (ham)');
		expect(classTitle(['cat', 'dog', 'ship'], 2)).toBe('ship');
		expect(cellName(['Yes', 'No'], 1, 0)).toBe('f_{01}');
		expect(plainText(cellName(['Yes', 'No'], 1, 0))).toBe('f01');
		expect(cellName(['cat', 'dog', 'ship'], 0, 2)).toBe('actual cat, predicted ship');
	});

	it('writes the totals of a given matrix', () => {
		const d = {
			classes: ['spam', 'ham'],
			matrix: [
				[40, 10],
				[5, 45]
			],
			asked: 0
		};
		const drill = {
			...d,
			summary: matrixDrill({ source: 'matrix', classCount: 2, seed: 1 }).summary
		};
		drill.summary = { ...drill.summary, total: 100, correct: 85, wrong: 15 };
		expect(totalWork(drill)).toEqual({
			total: 'f_{11} + f_{10} + f_{01} + f_{00} = 40 + 10 + 5 + 45 = 100',
			correct: 'f_{11} + f_{00} = 40 + 45 = 85'
		});
		expect(rowWork(d)).toBe('f_{11} + f_{10} = 40 + 10 = 50');
		expect(columnWork(d)).toBe('f_{11} + f_{01} = 40 + 5 = 45');
		expect(rowWork({ ...d, asked: 1 })).toBe('f_{01} + f_{00} = 5 + 45 = 50');
	});

	it('writes three-class accuracy and error rate over the total', () => {
		const m = [
			[4, 1, 0],
			[2, 1, 0],
			[0, 0, 7]
		];
		const d = matrixDrill({ source: 'records', classCount: 3, seed: 3 });
		const drill = { ...d, matrix: m, summary: { ...d.summary, total: 15, correct: 12, wrong: 3 } };
		expect(accuracyWork(drill)).toBe('(4 + 1 + 7) / 15 = 12/15 = 0.8');
		expect(errorWork(drill)).toBe('(1 + 0 + 2 + 0 + 0 + 0) / 15 = 3/15 = 0.2');
	});
});

describe('grading', () => {
	it('accepts the right answers for every kind of problem', () => {
		for (const s of SETTINGS) {
			for (const seed of SEEDS.slice(0, 60)) {
				const d = matrixDrill({ ...s, seed });
				const lines = matrixFeedback(d, gradeMatrix(d, rightAnswer(d)));
				expect(lines.every((l) => l.status === 'right')).toBe(true);
				expect(lines).toHaveLength(s.source === 'records' ? 3 : 6);
			}
		}
	});

	it('gives blank for an empty answer', () => {
		const d = matrixDrill({ source: 'records', classCount: 2, seed: 1 });
		const g = gradeMatrix(d, blankMatrixAnswer(d));
		expect(g.cells?.status).toBe('blank');
		expect(g.accuracy.status).toBe('blank');
		expect(matrixFeedback(d, g).map((l) => l.text)).toEqual([
			'Confusion matrix: not answered.',
			'Accuracy: not answered.',
			'Error rate: not answered.'
		]);
	});

	it('marks wrong cells and reads fractions and percentages', () => {
		const d = matrixDrill({ source: 'records', classCount: 2, seed: 1 });
		const answer: MatrixAnswer = {
			...blankMatrixAnswer(d),
			cells: [
				['1', '3'],
				['6', '0']
			],
			accuracy: '7/10',
			errorRate: '30%'
		};
		const g = gradeMatrix(d, answer);
		expect(g.cells).toEqual({ status: 'wrong', wrong: [2, 3], unreadable: [] });
		expect(g.accuracy.status).toBe('right');
		expect(g.errorRate.status).toBe('right');
		const lines = matrixFeedback(d, g);
		expect(lines[0].text).toBe('Confusion matrix: 2 of 4 wrong (outlined in red).');
	});

	it('takes two decimals but not a swapped accuracy and error rate', () => {
		const d = matrixDrill({ source: 'records', classCount: 2, seed: 3 });
		const acc = d.summary.accuracy;
		const g = gradeMatrix(d, {
			...rightAnswer(d),
			accuracy: (acc + RATE_TOLERANCE * 0.9).toFixed(4),
			errorRate: acc.toFixed(2)
		});
		expect(g.accuracy.status).toBe('right');
		expect(g.errorRate.status).toBe('wrong');
	});

	it('grades the totals of a given matrix without stating them', () => {
		const d = matrixDrill({ source: 'matrix', classCount: 3, seed: 5 });
		const right = rightAnswer(d);
		const g = gradeMatrix(d, { ...right, row: String(d.summary.rowTotals[d.asked] + 1) });
		expect(g.cells).toBeNull();
		expect(g.row?.status).toBe('wrong');
		expect(g.column?.status).toBe('right');
		const text = matrixFeedback(d, g)
			.map((l) => l.text)
			.join(' ');
		expect(text).toContain(`Records of actual ${d.classes[d.asked]}: wrong.`);
		expect(text).not.toMatch(/\d/);
	});

	it('says when a field is not a number', () => {
		const d = matrixDrill({ source: 'matrix', classCount: 2, seed: 5 });
		const g = gradeMatrix(d, { ...rightAnswer(d), total: 'x' });
		expect(g.total).toEqual({ status: 'wrong', unreadable: true });
		expect(matrixFeedback(d, g)[0].text).toContain('Total number of predictions: not a number');
	});
});

describe('notation', () => {
	it('prints every text in the inline markup, with no cell written flat', () => {
		const texts: string[] = [];
		for (const s of SETTINGS)
			for (const seed of SEEDS.slice(0, 30)) {
				const d = matrixDrill({ ...s, seed });
				const k = d.classes.length;
				for (let a = 0; a < k; a++)
					for (let p = 0; p < k; p++) texts.push(cellName(d.classes, a, p));
				const totals = totalWork(d);
				texts.push(accuracyWork(d), errorWork(d), rowWork(d), columnWork(d));
				texts.push(totals.total, totals.correct);
				for (const answer of [rightAnswer(d), blankMatrixAnswer(d)])
					texts.push(...matrixFeedback(d, gradeMatrix(d, answer)).map((l) => l.text));
				const wrong = { ...rightAnswer(d), total: 'x', accuracy: '2', cells: [['x']] };
				texts.push(...matrixFeedback(d, gradeMatrix(d, wrong)).map((l) => l.text));
			}
		expect(texts.some((t) => t.includes('f_{11}'))).toBe(true);
		for (const t of texts) {
			expect(richProblems(t), t).toEqual([]);
			expect(t).not.toMatch(/\bf[01]{2}\b/);
		}
	});
});
