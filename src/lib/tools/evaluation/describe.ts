/**
 * One sentence per step of the evaluation tool's traces: the experimentation
 * cycle, k-fold cross-validation, grid search, and tallying a confusion matrix.
 * The sentences use the inline markup (rich-text.ts) for hyperparameter names.
 */
import { formatNumber, type CrossValidation, type RecordSet } from '$lib/theory/learning';
import {
	hyperMark,
	hyperName,
	type CycleRun,
	type GridRun,
	type MatrixRun,
	type ModelKind
} from './run';

/**
 * Accuracies and error rates from counts, to 3 decimals: 33 of 40 shows as
 * 0.825 (error rate 0.175), not 0.83 and 0.18, which would not add up to 1.
 */
export const acc = (v: number) => formatNumber(v, 3);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Steps of the cycle: split, one per candidate, keep the best, test once. */
export const cycleStepCount = (run: CycleRun): number => run.candidates.length + 3;

export function describeCycleStep(
	run: CycleRun,
	model: ModelKind,
	i: number,
	shuffled = true
): string {
	const m = run.candidates.length;
	const n = run.split.train.length + run.split.validation.length + run.split.test.length;
	const name = hyperMark(hyperName(model));
	if (i <= 0)
		return `Split the ${n} examples${shuffled ? ' (shuffled)' : ''}: ${run.split.train.length} training, ${run.split.validation.length} validation, ${run.split.test.length} test.`;
	if (i <= m) {
		const c = run.candidates[i - 1];
		return `${name} = ${c.value}: learn the parameters on the ${run.split.train.length} training examples (training accuracy ${acc(c.trainAccuracy)}); validation accuracy ${acc(c.validation.accuracy)} (${c.validation.correct} of ${c.validation.total}).`;
	}
	const best = run.candidates[run.best];
	if (!best) return 'There are no candidate values.';
	if (i === m + 1)
		return `Keep ${name} = ${best.value}, the best validation accuracy (${acc(best.validation.accuracy)}). The test set has not been used yet.`;
	if (!run.test.total)
		return `The test set is empty (a test share of 0%): ${name} = ${best.value} cannot be evaluated on it.`;
	return `Evaluate ${name} = ${best.value} once on the test set: accuracy ${acc(run.test.accuracy)} (${run.test.correct} of ${run.test.total}), error rate ${acc((run.test.total - run.test.correct) / run.test.total)}.`;
}

/** Steps of k-fold cross-validation: the split, one per round, the average. */
export const cvStepCount = (cv: CrossValidation): number => cv.rounds.length + 2;

export function describeCvStep(cv: CrossValidation, i: number, shuffled = true): string {
	const k = cv.folds.k;
	const n = cv.folds.foldOf.length;
	const sizes = [...new Set(cv.folds.folds.map((f) => f.length))].sort((a, b) => b - a);
	if (i <= 0) {
		const size = sizes.length === 1 ? `of ${sizes[0]}` : `of ${sizes.join(' or ')}`;
		return `Split the ${n} training examples${shuffled ? ' (shuffled)' : ''} into ${k} folds ${size}.`;
	}
	if (i <= k) {
		const r = cv.rounds[i - 1];
		return `Round ${i}: hold out fold ${i} (${plural(r.heldOut.length, 'example')}), train on the other ${plural(k - 1, 'fold')} (${plural(r.train.length, 'example')}), score on fold ${i}: accuracy ${acc(r.accuracy)} (${r.correct} of ${r.total}).`;
	}
	const scores = cv.rounds.map((r) => acc(r.accuracy)).join(' + ');
	return `Average the ${k} scores: (${scores}) / ${k} = ${acc(cv.meanAccuracy)}, an error rate of ${acc(cv.meanError)}. ${plural(k, 'model')} trained, one per round.`;
}

/** Steps of grid search: one per combination, then keep the best. */
export const gridStepCount = (run: GridRun): number => run.cells.length + 1;

/** "`max_depth` = 8, `min_samples_leaf` = 5": a combination, in the inline markup. */
export const comboText = (run: GridRun, values: readonly number[]) =>
	run.axes.map((a, j) => `${hyperMark(a.name)} = ${values[j]}`).join(', ');

export function describeGridStep(run: GridRun, i: number, folds: number): string {
	const c = run.cells.length;
	const what =
		run.test === null ? `${folds}-fold CV accuracy (example numbers)` : `${folds}-fold CV accuracy`;
	if (i < c) {
		const cell = run.cells[Math.max(0, i)];
		return `Try ${comboText(run, cell.values)}: ${what} ${run.test === null ? formatNumber(cell.score, 2) : formatNumber(cell.score, 3)}.`;
	}
	const best = run.cells[run.best];
	if (!best) return 'There are no combinations to try.';
	const keep = `Keep the best combination: ${comboText(run, best.values)} (${run.test === null ? formatNumber(best.score, 2) : formatNumber(best.score, 3)}).`;
	if (!run.test) return keep;
	if (!run.test.total)
		return `${keep} The test set is empty (a test share of 0%): nothing to score once.`;
	return `${keep} Train it on the whole training set and look at the test set once, at the very end: accuracy ${acc(run.test.accuracy)} (${run.test.correct} of ${run.test.total}).`;
}

/** f₁₁, f₁₀, f₀₁, f₀₀ for a two-class matrix (Class = 1 first); "the actual red, predicted green cell" otherwise. */
export function cellName(classes: readonly string[], a: number, p: number): string {
	if (classes.length === 2) return `f${a === 0 ? '₁' : '₀'}${p === 0 ? '₁' : '₀'}`;
	return `the actual ${classes[a]}, predicted ${classes[p]} cell`;
}

/** Steps of tallying: all zeros, then one per record. */
export const tallyStepCount = (run: MatrixRun): number => run.steps.length + 1;

export function describeTallyStep(data: RecordSet, i: number): string {
	if (i <= 0) return 'Start with every count at 0.';
	const r = data.records[Math.min(i, data.records.length) - 1];
	const a = data.classes.indexOf(r.actual);
	const p = data.classes.indexOf(r.predicted);
	const who = r.name ? `${r.name}: actual` : `Record ${i}: actual`;
	const right = r.actual === r.predicted;
	return `${who} ${r.actual}, predicted ${r.predicted}: ${right ? 'right' : 'wrong'} (I = ${right ? 0 : 1}), ${cellName(data.classes, a, p)} + 1.`;
}
