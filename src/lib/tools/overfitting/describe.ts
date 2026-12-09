/**
 * One sentence per step of the overfitting tool: a complexity level, a stage
 * of the bias-variance comparison, or a mammal record classified by M1 and M2.
 * The level sentences use the inline markup (rich-text.ts) for `max_depth`.
 */
import {
	classifyMammal,
	formatNumber,
	formatPercent,
	type ComplexitySweep,
	type MammalRecord,
	type MammalTree,
	type ModelFamily
} from '$lib/theory/learning';
import { errorName, levelMark, regimeAt, type BiasVarianceRun } from './run';

const num = (v: number) => formatNumber(v, 3);

/** The size of a level's model in words: "15 nodes", "k = 5", "4 coefficients". */
export function sizeText(family: ModelFamily, size: number): string {
	if (family === 'tree') return `${size} node${size === 1 ? '' : 's'}`;
	if (family === 'knn') return `${size} neighbor${size === 1 ? '' : 's'} vote`;
	return `${size} coefficient${size === 1 ? '' : 's'}`;
}

export function describeLevel(sweep: ComplexitySweep, i: number): string {
	const levels = sweep.levels;
	const l = levels[Math.max(0, Math.min(i, levels.length - 1))];
	if (!l) return 'No complexity levels.';
	const name = levelMark(sweep.family);
	const err = errorName(sweep.family);
	const head = `${name} = ${l.value} (${sizeText(sweep.family, l.size)}): training ${err} ${num(l.trainError)}, validation ${err} ${num(l.validationError)}.`;
	const regime = regimeAt(sweep, Math.max(0, Math.min(i, levels.length - 1)));
	if (regime === 'chosen')
		return `${head} The lowest validation ${err}: validation picks ${name} = ${l.value}; its test ${err} is ${num(l.testError)}.`;
	// Slide 67: left of the validation minimum is underfitting, right of it overfitting.
	const b = levels[sweep.best];
	const picked = `${name} = ${b.value}, the level validation picks (validation ${err} ${num(b.validationError)})`;
	if (regime === 'underfitting') return `${head} Underfitting side: simpler than ${picked}.`;
	return `${head} Overfitting side: more complex than ${picked}.`;
}

export const BV_STEPS = 3;

export function describeBiasVariance(run: BiasVarianceRun, i: number): string {
	const n = run.before.points.length;
	const m = run.after.points.length;
	if (i <= 0) {
		const bias =
			run.shape === 'line'
				? 'The true boundary is straight here, so a line can follow it: the errors come from label noise.'
				: 'A straight line cannot follow the curved true boundary: bias.';
		return `A simple, linear model (least squares): ${run.first.lineErrors} of ${n} training points are misclassified. ${bias}`;
	}
	if (i === 1)
		return `A more complex model, 1-NN (a curvy boundary): ${run.first.nnErrors} of ${n} training points misclassified.`;
	const variance = run.nnChange > run.lineChange ? ': higher variance' : '';
	return `More data: ${m - n} point${m - n === 1 ? '' : 's'} added (${m} in all), both models retrained. The line changed ${formatPercent(run.lineChange)} of the plot and misclassifies ${run.second.lineErrors} of ${m}; the 1-NN boundary changed ${formatPercent(run.nnChange)}${variance}.`;
}

/** "Body Temperature = Warm-blooded → Gives Birth = Yes → Mammals". */
export function pathText(tree: MammalTree, r: MammalRecord): string {
	const p = classifyMammal(tree, r);
	return [...p.path.map((s) => `${s.test} = ${s.edge}`), p.leaf].join(' → ');
}

export function describeMammal(
	records: readonly MammalRecord[],
	i: number,
	m1: MammalTree,
	m2: MammalTree
): string {
	const r = records[Math.max(0, Math.min(i, records.length - 1))];
	if (!r) return 'No records.';
	const a = classifyMammal(m1, r);
	const b = classifyMammal(m2, r);
	const mark = (ok: boolean) => (ok ? 'right' : 'wrong');
	return `${r.name} (Class (Mammal?) = ${r.mammal}${r.mislabeled ? ', mislabeled' : ''}): M1 ${pathText(m1, r)}, ${mark(a.correct)}; M2 ${pathText(m2, r)}, ${mark(b.correct)}.`;
}
