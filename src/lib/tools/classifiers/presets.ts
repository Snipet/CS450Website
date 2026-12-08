/**
 * Presets for the classifiers tool: the examples of the Machine Learning deck
 * (slides 6, 10–11, 16–18, 20–21) with the settings that reproduce them.
 */
import type { Preset } from '$lib/components/ui/types';
import {
	EXPLOSIONS,
	KNN_FIGURE,
	KNN_FIGURE_QUERY,
	NN_TOY,
	NN_TOY_LINE,
	NN_TOY_QUERY,
	SEISMIC,
	SEISMIC_LINE,
	SLIDE_21,
	formatPoints,
	threeClusters,
	type TieRule
} from '$lib/theory/learning';

export type ClassifiersTab = 'supervised' | 'knn' | 'linear';
export const TABS: readonly ClassifiersTab[] = ['supervised', 'knn', 'linear'];

/** Everything a preset sets (the state without the step). */
export interface ClassifiersScenario {
	tab: ClassifiersTab;
	/** Training data in the points text format (formatPoints). */
	data: string;
	query: [number, number];
	k: number;
	tie: TieRule;
	/** Shade the decision regions. */
	regions: boolean;
	/** The two-class linear classifier sgn(w · x + b). */
	w: [number, number];
	b: number;
	/** The class on the positive side; '' for the second class. */
	positive: string;
	/** Multi-class scores W x + b (slide 21). */
	W: number[][];
	x: number[];
	bias: number[];
}

export const TOY_TEXT = formatPoints(NN_TOY);
export const SEISMIC_TEXT = formatPoints(SEISMIC);
export const FIGURE_TEXT = formatPoints(KNN_FIGURE);
/** Seed of the three-cluster data of the slide 18 presets. */
export const CLUSTERS_SEED = 18;
export const CLUSTERS_TEXT = formatPoints(threeClusters(CLUSTERS_SEED));

const SLIDE_21_INPUTS = {
	W: SLIDE_21.W.map((row) => [...row]),
	x: [...SLIDE_21.x],
	bias: [...SLIDE_21.b]
};

/** The base every preset starts from: the slide 16 toy set. */
export function baseScenario(): ClassifiersScenario {
	return {
		tab: 'knn',
		data: TOY_TEXT,
		query: [NN_TOY_QUERY.x, NN_TOY_QUERY.y],
		k: 1,
		tie: 'nearest',
		regions: false,
		w: [...NN_TOY_LINE.w],
		b: NN_TOY_LINE.b,
		positive: 'class 2',
		W: SLIDE_21_INPUTS.W.map((r) => [...r]),
		x: [...SLIDE_21_INPUTS.x],
		bias: [...SLIDE_21_INPUTS.bias]
	};
}

const scenario = (patch: Partial<ClassifiersScenario>): ClassifiersScenario => ({
	...baseScenario(),
	...patch
});

const SUPERVISED = 'Supervised learning';
const KNN = 'Nearest neighbors';
const LINEAR = 'Linear classifiers';

export const CLASSIFIER_PRESETS: readonly Preset<ClassifiersScenario>[] = [
	{
		id: 'framework',
		group: SUPERVISED,
		label: 'The supervised learning framework',
		description:
			'y = f(x): learn the parameters of f from a training set of labeled examples, then apply f to never before seen test examples.',
		cite: { deck: 'ml-intro', slide: [10, 11] },
		value: scenario({ tab: 'supervised' })
	},
	{
		id: 'nearest-neighbor',
		group: KNN,
		label: 'Nearest neighbor classifier',
		description:
			'The test example’s nearest training example is S1 at distance √45 ≈ 6.71, so f(x) = class 1.',
		cite: { deck: 'ml-intro', slide: 16 },
		value: scenario({ tab: 'knn', k: 1 })
	},
	{
		id: 'k5-figure',
		group: KNN,
		label: 'k = 5',
		description:
			'The five closest points to x (the circle) are 3 black and 2 red: the vote gives black. Points read from the slide 17 figure.',
		cite: { deck: 'ml-intro', slide: 17 },
		value: scenario({
			tab: 'knn',
			data: FIGURE_TEXT,
			query: [KNN_FIGURE_QUERY.x, KNN_FIGURE_QUERY.y],
			k: 5
		})
	},
	{
		id: 'nn-regions',
		group: KNN,
		label: 'NN classifier regions',
		description:
			'Decision regions of 1-NN on three classes with outliers: every outlier gets an island of its own. Generated points in the manner of slide 18 (the slide gives no coordinates).',
		cite: { deck: 'ml-intro', slide: 18 },
		value: scenario({
			tab: 'knn',
			data: CLUSTERS_TEXT,
			query: [50, 50],
			k: 1,
			regions: true,
			w: [0, 1],
			b: -50,
			positive: 'red'
		})
	},
	{
		id: 'knn5-regions',
		group: KNN,
		label: '5-NN classifier regions',
		description:
			'The same points with k = 5: smoother regions, most islands gone. Unshaded areas are tied votes, left unclassified like the white areas of the slide 18 figure.',
		cite: { deck: 'ml-intro', slide: 18 },
		value: scenario({
			tab: 'knn',
			data: CLUSTERS_TEXT,
			query: [50, 50],
			k: 5,
			tie: 'none',
			regions: true,
			w: [0, 1],
			b: -50,
			positive: 'red'
		})
	},
	{
		id: 'seismic-knn',
		group: KNN,
		label: 'Seismic data, 5-NN',
		description:
			'Earthquakes and nuclear explosions by body and surface wave magnitude, read from the slide 6 figure, with 5-NN regions.',
		cite: { deck: 'ml-intro', slide: 6 },
		value: scenario({
			tab: 'knn',
			data: SEISMIC_TEXT,
			query: [5.9, 5.2],
			k: 5,
			regions: true,
			w: [...SEISMIC_LINE.w],
			b: SEISMIC_LINE.b,
			positive: EXPLOSIONS
		})
	},
	{
		id: 'linear-toy',
		group: LINEAR,
		label: 'A linear function separates the classes',
		description:
			'The slide 20 points with a line close to the dashed one: every square on one side, every circle on the other, no errors.',
		cite: { deck: 'ml-intro', slide: 20 },
		value: scenario({ tab: 'linear' })
	},
	{
		id: 'linear-seismic',
		group: LINEAR,
		label: 'Seismic data and the dotted line',
		description:
			'x2 = 1.7·x1 − 4.9 follows the dotted line of slide 6 (the slide prints no equation): 3 of the 64 points are on the wrong side.',
		cite: { deck: 'ml-intro', slide: 6 },
		value: scenario({
			tab: 'linear',
			data: SEISMIC_TEXT,
			query: [5.9, 5.2],
			k: 5,
			w: [...SEISMIC_LINE.w],
			b: SEISMIC_LINE.b,
			positive: EXPLOSIONS
		})
	},
	{
		id: 'class-scores',
		group: LINEAR,
		label: 'Class scores W x + b',
		description:
			'A 4-pixel image x, one row of W per class, and the bias b: cat −96.8, dog 437.9, ship 60.75 (the slide prints 61.95). The highest score is dog.',
		cite: { deck: 'ml-intro', slide: 21 },
		value: scenario({ tab: 'linear' })
	}
];

export function presetById(id: string): Preset<ClassifiersScenario> | undefined {
	return CLASSIFIER_PRESETS.find((p) => p.id === id);
}

const sameNumbers = (a: readonly number[], b: readonly number[]) =>
	a.length === b.length && a.every((v, i) => v === b[i]);

/**
 * The preset matching the scenario on what the open tab shows: the
 * framework preset on the supervised tab; data, query, k, tie rule and
 * regions on the k-NN tab; data, line, and scores on the linear tab.
 */
export function matchPreset(s: ClassifiersScenario): Preset<ClassifiersScenario> | undefined {
	return CLASSIFIER_PRESETS.find((p) => {
		const v = p.value;
		if (v.tab !== s.tab) return false;
		if (s.tab === 'supervised') return true;
		if (v.data !== s.data) return false;
		if (s.tab === 'knn')
			return (
				sameNumbers(v.query, s.query) && v.k === s.k && v.tie === s.tie && v.regions === s.regions
			);
		if (p.id === 'class-scores') return false;
		return sameNumbers(v.w, s.w) && v.b === s.b && v.positive === s.positive;
	});
}
