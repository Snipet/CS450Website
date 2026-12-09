import { describe, expect, it } from 'vitest';
import { crossValidate, kFolds, parseRecords } from '$lib/theory/learning';
import {
	acc,
	cellName,
	cvStepCount,
	cycleStepCount,
	describeCvStep,
	describeCycleStep,
	describeGridStep,
	describeTallyStep,
	gridStepCount,
	tallyStepCount
} from './describe';
import { M1_RECORDS } from './presets';
import {
	dataPool,
	runCycle,
	runGrid,
	runMatrix,
	slideGrid,
	trainTestSplit,
	type CycleRun
} from './run';

describe('cycle steps', () => {
	const run = runCycle(
		dataPool('circle', 200, 0.1, 1),
		{ train: 60, validation: 20, test: 20 },
		1,
		'tree',
		{ depth: 4, leaf: 1, neighbors: 5 },
		[1, 4]
	);
	it('split, candidates, keep, test', () => {
		expect(cycleStepCount(run)).toBe(5);
		expect(describeCycleStep(run, 'tree', 0)).toBe(
			'Split the 200 examples (shuffled): 120 training, 40 validation, 40 test.'
		);
		expect(describeCycleStep(run, 'tree', 1)).toMatch(
			/^`max_depth` = 1: learn the parameters on the 120 training examples \(training accuracy [\d.]+\); validation accuracy [\d.]+ \(\d+ of 40\)\.$/
		);
		expect(describeCycleStep(run, 'tree', 3)).toMatch(
			/^Keep `max_depth` = \d+, the best validation accuracy/
		);
		expect(describeCycleStep(run, 'tree', 4)).toMatch(
			/^Evaluate `max_depth` = \d+ once on the test set: accuracy/
		);
	});
	it('gives accuracy and error rate to 3 decimals, so they add up to 1', () => {
		expect(acc(33 / 40)).toBe('0.825');
		expect(acc(7 / 40)).toBe('0.175');
		const last = describeCycleStep(run, 'tree', 4);
		const [a, e] = [...last.matchAll(/(?:accuracy|error rate) (\d+(?:\.\d+)?)/g)].map((m) =>
			Number(m[1])
		);
		expect(a + e).toBeCloseTo(1, 9);
	});
	it('says when the test set is empty', () => {
		const noTest = runCycle(
			dataPool('circle', 200, 0.1, 1),
			{ train: 80, validation: 20, test: 0 },
			1,
			'tree',
			{ depth: 4, leaf: 1, neighbors: 5 },
			[1, 4]
		);
		expect(describeCycleStep(noTest, 'tree', 4)).toMatch(
			/^The test set is empty \(a test share of 0%\): `max_depth` = \d+ cannot be evaluated on it\.$/
		);
	});
	it('says when there are no candidates', () => {
		const empty: CycleRun = { ...run, candidates: [], best: 0 };
		expect(describeCycleStep(empty, 'knn', 1)).toBe('There are no candidate values.');
	});
});

describe('cross-validation steps', () => {
	const folds = kFolds(6, 3, { shuffle: false });
	const cv = crossValidate(folds, (_, test) => ({ correct: test[0] === 0 ? 2 : 1, total: 2 }));
	it('describes the split, the rounds, and the average', () => {
		expect(cvStepCount(cv)).toBe(5);
		expect(describeCvStep(cv, 0, false)).toBe('Split the 6 training examples into 3 folds of 2.');
		expect(describeCvStep(cv, 1)).toBe(
			'Round 1: hold out fold 1 (2 examples), train on the other 2 folds (4 examples), score on fold 1: accuracy 1 (2 of 2).'
		);
		expect(describeCvStep(cv, 4)).toBe(
			'Average the 3 scores: (1 + 0.5 + 0.5) / 3 = 0.667, an error rate of 0.333. 3 models trained, one per round.'
		);
	});
	it('names unequal fold sizes', () => {
		const cv7 = crossValidate(kFolds(7, 3, { shuffle: false }), () => ({ correct: 1, total: 1 }));
		expect(describeCvStep(cv7, 0)).toBe(
			'Split the 7 training examples (shuffled) into 3 folds of 3 or 2.'
		);
	});
});

describe('grid steps', () => {
	it('tries every combination and keeps the slide 92 best', () => {
		const g = slideGrid();
		expect(gridStepCount(g)).toBe(10);
		expect(describeGridStep(g, 0, 5)).toBe(
			'Try `max_depth` = 2, `min_samples_leaf` = 1: 5-fold CV accuracy (example numbers) 0.84.'
		);
		expect(describeGridStep(g, 9, 5)).toBe(
			'Keep the best combination: `max_depth` = 8, `min_samples_leaf` = 5 (0.93).'
		);
	});
	it('says when there is no test set to look at', () => {
		const pool = dataPool('circle', 200, 0.1, 1);
		const g = runGrid(
			trainTestSplit(pool, { train: 80, validation: 20, test: 0 }, 1),
			3,
			true,
			1,
			'tree',
			{ depth: 4, leaf: 1, neighbors: 5 },
			{ depths: [1, 2], leaves: [1], ks: [1] }
		);
		expect(describeGridStep(g, 2, 3)).toMatch(/The test set is empty \(a test share of 0%\)/);
	});
});

describe('tally steps', () => {
	const data = parseRecords(M1_RECORDS).data!;
	it('adds one record per step', () => {
		expect(tallyStepCount(runMatrix(data))).toBe(11);
		expect(describeTallyStep(data, 0)).toBe('Start with every count at 0.');
		expect(describeTallyStep(data, 1)).toBe(
			'Human: actual Yes, predicted No: wrong (I = 1), f₁₀ + 1.'
		);
		expect(describeTallyStep(data, 2)).toBe(
			'Pigeon: actual No, predicted No: right (I = 0), f₀₀ + 1.'
		);
	});
	it('names cells', () => {
		expect(cellName(['Yes', 'No'], 0, 0)).toBe('f₁₁');
		expect(cellName(['Yes', 'No'], 1, 0)).toBe('f₀₁');
		expect(cellName(['a', 'b', 'c'], 2, 1)).toBe('the actual c, predicted b cell');
		const unnamed = parseRecords('a b').data!;
		expect(describeTallyStep(unnamed, 1)).toBe(
			'Record 1: actual a, predicted b: wrong (I = 1), f₁₀ + 1.'
		);
	});
});
