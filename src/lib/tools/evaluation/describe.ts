/**
 * One sentence per step of the evaluation tool's traces: the experimentation
 * cycle, k-fold cross-validation, grid search, and tallying a confusion matrix.
 */
import { formatNumber, type CrossValidation, type RecordSet } from '$lib/theory/learning';
import { hyperName, type CycleRun, type GridRun, type MatrixRun, type ModelKind } from './run';

const acc = (v: number) => formatNumber(v, 2);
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
	const name = hyperName(model);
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
	return `Evaluate ${name} = ${best.value} once on the test set: accuracy ${acc(run.test.accuracy)} (${run.test.correct} of ${run.test.total}), error rate ${acc(1 - run.test.accuracy)}.`;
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

const comboText = (run: GridRun, values: readonly number[]) =>
	run.axes.map((a, j) => `${a.name} = ${values[j]}`).join(', ');

export function describeGridStep(run: GridRun, i: number, folds: number): string {
	const c = run.cells.length;
	const what =
		run.test === null ? `${folds}-fold CV accuracy (example numbers)` : `${folds}-fold CV accuracy`;
	if (i < c) {
		const cell = run.cells[Math.max(0, i)];
		return `Try ${comboText(run, cell.values)}: ${what} ${run.test === null ? acc(cell.score) : formatNumber(cell.score, 3)}.`;
	}
	const best = run.cells[run.best];
	if (!best) return 'There are no combinations to try.';
	const keep = `Keep the best combination: ${comboText(run, best.values)} (${run.test === null ? acc(best.score) : formatNumber(best.score, 3)}).`;
	if (!run.test) return keep;
	return `${keep} Train it on the whole training set and look at the test set once, at the very end: accuracy ${acc(run.test.accuracy)} (${run.test.correct} of ${run.test.total}).`;
}

/** f11, f10, f01, f00 for a two-class matrix (Class = 1 first); "(red, green)" otherwise. */
export function cellName(classes: readonly string[], a: number, p: number): string {
	if (classes.length === 2) return `f${a === 0 ? 1 : 0}${p === 0 ? 1 : 0}`;
	return `the (${classes[a]}, ${classes[p]}) cell`;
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
