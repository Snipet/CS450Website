/**
 * Presets for the evaluation tool: the experimentation cycle (Machine
 * Learning slide 24; Decision Trees slides 61, 90), k-fold cross-validation
 * (slide 91), grid search (slide 92), and confusion matrices of the mammal
 * test set (slides 62–64, 76–78).
 */
import type { Preset } from '$lib/components/ui/types';
import {
	M1,
	M2,
	MAMMAL_TEST,
	classifyMammal,
	formatRecords,
	knnPredictor,
	threeClusters,
	type MammalTree
} from '$lib/theory/learning';
import type { DataSource, ModelKind } from './run';

export type EvaluationTab = 'cycle' | 'cv' | 'grid' | 'matrix';
export const EVALUATION_TABS: readonly EvaluationTab[] = ['cycle', 'cv', 'grid', 'matrix'];

export type GridSource = 'computed' | 'slide';
export type MatrixMode = 'records' | 'counts';

export interface EvaluationScenario {
	tab: EvaluationTab;
	/** The examples: generated points or the slide 6 seismic data. */
	data: DataSource;
	n: number;
	/** Label noise of generated points (share of flipped labels). */
	noise: number;
	seed: number;
	model: ModelKind;
	/** Training, validation, and test percentages. */
	split: [number, number, number];
	/** k of k-fold cross-validation. */
	folds: number;
	shuffle: boolean;
	/** The model's hyperparameters in the cross-validation tab. */
	depth: number;
	leaf: number;
	neighbors: number;
	/** Candidate values: max_depth and min_samples_leaf (tree), k (k-NN). */
	depths: number[];
	leaves: number[];
	ks: number[];
	gridSource: GridSource;
	/** Test records in the records text format (formatRecords). */
	records: string;
	matrixMode: MatrixMode;
	/** The matrix typed in counts mode (rows actual, columns predicted). */
	counts: number[][];
}

/** "actual predicted" records of a mammal tree on the slide 76 test set (Class = 1: Yes). */
export function mammalRecords(tree: MammalTree): string {
	return formatRecords({
		classes: ['Yes', 'No'],
		records: MAMMAL_TEST.map((r) => ({
			name: r.name,
			actual: r.mammal,
			predicted: classifyMammal(tree, r).predicted
		}))
	});
}

/** 5-NN trained on generated three-cluster points, applied to a second sample of them. */
export function threeClassRecords(): string {
	const training = threeClusters(18);
	const test = threeClusters(19);
	const predict = knnPredictor(training, 5);
	return formatRecords({
		classes: training.classes,
		records: test.points.map((p) => ({ actual: p.label, predicted: predict(p.x, p.y) ?? '?' }))
	});
}

export const M1_RECORDS = mammalRecords(M1);
export const M2_RECORDS = mammalRecords(M2);

export function baseEvaluationScenario(): EvaluationScenario {
	return {
		tab: 'cycle',
		data: 'circle',
		n: 200,
		noise: 0.1,
		seed: 1,
		model: 'tree',
		split: [60, 20, 20],
		folds: 5,
		shuffle: true,
		depth: 4,
		leaf: 1,
		neighbors: 5,
		depths: [1, 2, 3, 4, 6, 8, 12],
		leaves: [1, 5, 10],
		ks: [1, 3, 5, 9, 15, 25, 45],
		gridSource: 'computed',
		records: M1_RECORDS,
		matrixMode: 'records',
		counts: [
			[1, 3],
			[0, 6]
		]
	};
}

const scenario = (patch: Partial<EvaluationScenario>): EvaluationScenario => ({
	...baseEvaluationScenario(),
	...patch
});

const CYCLE = 'Experimentation cycle';
const CV = 'Cross-validation';
const GRID = 'Grid search';
const MATRIX = 'Error rate and confusion matrix';

export const EVALUATION_PRESETS: readonly Preset<EvaluationScenario>[] = [
	{
		id: 'cycle-tree',
		group: CYCLE,
		label: 'Tune `max_depth` on a validation set',
		description:
			'Learn a tree on the training set for each `max_depth`, keep the depth with the best validation accuracy, then look at the test set once.',
		cite: { deck: 'ml-intro', slide: 24 },
		value: scenario({ tab: 'cycle', model: 'tree' })
	},
	{
		id: 'cycle-knn',
		group: CYCLE,
		label: 'Tune k on a validation set',
		description:
			'The same cycle for k-nearest neighbors: k is the hyperparameter, chosen on held-out validation data.',
		cite: { deck: 'ml-intro', slide: 24 },
		value: scenario({ tab: 'cycle', model: 'knn' })
	},
	{
		id: 'kfold-5',
		group: CV,
		label: '5-fold cross-validation',
		description:
			'Split the training set into 5 folds; each round holds out one fold, trains on the other 4, and scores on the held-out fold. Average the 5 scores.',
		cite: { deck: 'decision-trees', slide: 91 },
		value: scenario({ tab: 'cv', folds: 5 })
	},
	{
		id: 'kfold-10',
		group: CV,
		label: '10-fold cross-validation',
		description: '10 rounds, 10 models trained, each on 9 tenths of the training set.',
		cite: { deck: 'decision-trees', slide: 91 },
		value: scenario({ tab: 'cv', folds: 10 })
	},
	{
		id: 'grid-slide',
		group: GRID,
		label: 'Grid search (the slide’s example numbers)',
		description:
			'5-fold CV accuracy for `max_depth` 2, 4, 8 and `min_samples_leaf` 1, 5, 10: the best combination is `max_depth` = 8, `min_samples_leaf` = 5 (0.93).',
		cite: { deck: 'decision-trees', slide: 92 },
		value: scenario({ tab: 'grid', gridSource: 'slide', depths: [2, 4, 8], leaves: [1, 5, 10] })
	},
	{
		id: 'grid-tree',
		group: GRID,
		label: 'Grid search over `max_depth` and `min_samples_leaf`',
		description:
			'The same grid computed on generated data: every combination scored with 5-fold cross-validation, the best one scored once on the test set.',
		cite: { deck: 'decision-trees', slide: 92 },
		value: scenario({ tab: 'grid', depths: [2, 4, 8], leaves: [1, 5, 10] })
	},
	{
		id: 'grid-knn',
		group: GRID,
		label: 'Grid search over k',
		description:
			'One hyperparameter: k of k-nearest neighbors, scored with 5-fold cross-validation.',
		cite: { deck: 'decision-trees', slide: 92 },
		value: scenario({ tab: 'grid', model: 'knn' })
	},
	{
		id: 'm1-test',
		group: MATRIX,
		label: 'M1 on the mammal test set',
		description:
			'f11 = 1, f10 = 3, f01 = 0, f00 = 6: accuracy 0.7 and error rate 0.3, the 30% test error of M1. Human, Dolphin and Spiny Anteater are misclassified.',
		cite: { deck: 'decision-trees', slide: [62, 64] },
		value: scenario({ tab: 'matrix', records: M1_RECORDS })
	},
	{
		id: 'm2-test',
		group: MATRIX,
		label: 'M2 on the mammal test set',
		description:
			'f11 = 3, f10 = 1, f01 = 0, f00 = 6: accuracy 0.9 and error rate 0.1, the 10% test error of M2 (only Spiny Anteater is wrong).',
		cite: { deck: 'decision-trees', slide: 78 },
		value: scenario({ tab: 'matrix', records: M2_RECORDS })
	},
	{
		id: 'three-classes',
		group: MATRIX,
		label: 'Three classes',
		description:
			'A confusion matrix with a row and a column per class: 5-NN trained on generated red, green and blue clusters, applied to a second sample of them. Correct predictions are on the diagonal.',
		cite: { deck: 'decision-trees', slide: 63 },
		value: scenario({ tab: 'matrix', records: threeClassRecords() })
	},
	{
		id: 'counts',
		group: MATRIX,
		label: 'Counts f11, f10, f01, f00',
		description:
			'Type the four counts of a two-class matrix: accuracy = (f11 + f00) / (f11 + f10 + f01 + f00).',
		cite: { deck: 'decision-trees', slide: 64 },
		value: scenario({
			tab: 'matrix',
			matrixMode: 'counts',
			counts: [
				[40, 10],
				[5, 45]
			]
		})
	}
];

export function presetById(id: string): Preset<EvaluationScenario> | undefined {
	return EVALUATION_PRESETS.find((p) => p.id === id);
}

const same = (a: readonly number[], b: readonly number[]) =>
	a.length === b.length && a.every((v, i) => v === b[i]);
const sameMatrix = (a: readonly (readonly number[])[], b: readonly (readonly number[])[]) =>
	a.length === b.length && a.every((row, i) => same(row, b[i]));

/** The preset matching what the open tab shows. */
export function matchPreset(s: EvaluationScenario): Preset<EvaluationScenario> | undefined {
	return EVALUATION_PRESETS.find((p) => {
		const v = p.value;
		if (v.tab !== s.tab) return false;
		if (s.tab === 'matrix') {
			if (v.matrixMode !== s.matrixMode) return false;
			return s.matrixMode === 'records' ? v.records === s.records : sameMatrix(v.counts, s.counts);
		}
		if (s.tab === 'grid' && s.gridSource === 'slide') return v.gridSource === 'slide';
		const data =
			v.data === s.data &&
			v.model === s.model &&
			(s.data === 'seismic' || (v.n === s.n && v.noise === s.noise)) &&
			v.seed === s.seed &&
			same(v.split, s.split) &&
			v.gridSource === s.gridSource;
		if (!data) return false;
		const values =
			s.model === 'tree'
				? same(v.depths, s.depths) && (s.tab !== 'grid' || same(v.leaves, s.leaves))
				: same(v.ks, s.ks);
		if (s.tab === 'cycle') return values;
		const cv = v.folds === s.folds && v.shuffle === s.shuffle;
		if (s.tab === 'cv')
			return (
				cv &&
				(s.model === 'tree'
					? v.depth === s.depth && v.leaf === s.leaf
					: v.neighbors === s.neighbors)
			);
		return cv && values;
	});
}
