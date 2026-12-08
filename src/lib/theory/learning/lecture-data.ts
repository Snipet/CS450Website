/**
 * Data from the Machine Learning and Decision Trees decks.
 *
 * Figure data (no numbers are printed on these slides) was read from the
 * slide figures:
 * - SEISMIC: slide 6 scatter plot, 64 points on a 0.1 grid.
 * - NN_TOY: slides 16 and 20 (the same layout), in units of the slide's
 *   drawing grid, turned so y grows upward.
 * - KNN_FIGURE: slide 17, in pixels of the figure from its axis corner.
 */
import { makePointSet, type LabeledPoint, type PointSet } from './points';

const pts = (label: string, xy: readonly (readonly [number, number])[]): LabeledPoint[] =>
	xy.map(([x, y]) => ({ x, y, label }));

/** Class names of the seismic data (the slide 6 legend). */
export const EARTHQUAKES = 'Earthquakes';
export const EXPLOSIONS = 'Nuclear explosions';

/**
 * Seismic data classification (Machine Learning, slide 6): x = body wave
 * magnitude, y = surface wave magnitude; 37 earthquakes and 27 nuclear
 * explosions, read from the figure.
 */
export const SEISMIC: PointSet = makePointSet([
	...pts(EARTHQUAKES, [
		[4.5, 4.8],
		[4.8, 4.5],
		[4.8, 4.1],
		[5.0, 5.9],
		[5.0, 4.0],
		[5.1, 4.9],
		[5.2, 5.3],
		[5.3, 5.4],
		[5.3, 4.4],
		[5.3, 3.8],
		[5.4, 4.7],
		[5.5, 5.7],
		[5.5, 5.6],
		[5.6, 5.1],
		[5.6, 5.0],
		[5.7, 6.0],
		[5.7, 5.9],
		[5.7, 5.8],
		[5.7, 5.6],
		[5.7, 5.3],
		[5.8, 5.6],
		[5.9, 6.1],
		[5.9, 5.8],
		[5.9, 5.7],
		[6.0, 6.7],
		[6.0, 5.5],
		[6.1, 6.9],
		[6.1, 6.8],
		[6.1, 6.6],
		[6.1, 6.2],
		[6.1, 6.0],
		[6.1, 5.9],
		[6.1, 5.6],
		[6.2, 6.6],
		[6.3, 6.6],
		[6.3, 5.6],
		[6.6, 6.9]
	]),
	...pts(EXPLOSIONS, [
		[5.2, 3.4],
		[5.4, 4.2],
		[5.5, 3.9],
		[5.5, 3.5],
		[5.6, 3.8],
		[5.8, 4.6],
		[5.8, 4.3],
		[5.8, 3.4],
		[5.9, 5.5],
		[5.9, 5.0],
		[5.9, 4.7],
		[5.9, 4.4],
		[5.9, 4.3],
		[5.9, 3.8],
		[6.0, 4.8],
		[6.0, 4.4],
		[6.0, 4.3],
		[6.0, 4.2],
		[6.1, 4.9],
		[6.1, 4.6],
		[6.1, 4.5],
		[6.1, 4.4],
		[6.1, 4.2],
		[6.2, 4.7],
		[6.2, 4.6],
		[6.2, 4.4],
		[6.4, 5.8]
	])
]);

/** Axis titles of the slide 6 figure. */
export const SEISMIC_AXES = { x: 'Body wave magnitude', y: 'Surface wave magnitude' } as const;

/**
 * A line close to the dotted separator drawn on slide 6 (the slide prints no
 * equation; the drawn line runs at about y = 1.715x − 5.01): x2 = 1.7·x1 − 4.9,
 * as w = (1.7, −1), b = −4.9, so w · x + b > 0 below the line, the
 * explosions' side.
 */
export const SEISMIC_LINE = { w: [1.7, -1] as [number, number], b: -4.9 };

export const CLASS_1 = 'class 1';
export const CLASS_2 = 'class 2';

/**
 * The nearest-neighbor toy set (Machine Learning, slides 16 and 20): six
 * training examples from class 1 (squares S1–S6) and six from class 2
 * (circles C1–C6).
 */
export const NN_TOY: PointSet = makePointSet([
	{ name: 'S1', x: 44, y: 36, label: CLASS_1 },
	{ name: 'S2', x: 30, y: 35, label: CLASS_1 },
	{ name: 'S3', x: 37, y: 26, label: CLASS_1 },
	{ name: 'S4', x: 50, y: 20, label: CLASS_1 },
	{ name: 'S5', x: 32, y: 16, label: CLASS_1 },
	{ name: 'S6', x: 48, y: 10, label: CLASS_1 },
	{ name: 'C1', x: 65, y: 37, label: CLASS_2 },
	{ name: 'C2', x: 77, y: 32, label: CLASS_2 },
	{ name: 'C3', x: 70, y: 29, label: CLASS_2 },
	{ name: 'C4', x: 67, y: 23, label: CLASS_2 },
	{ name: 'C5', x: 77, y: 18, label: CLASS_2 },
	{ name: 'C6', x: 65, y: 12, label: CLASS_2 }
]);

/** The test example (the star) of slide 16. */
export const NN_TOY_QUERY = { x: 47, y: 30 } as const;

/**
 * A line close to the dashed separator of slide 20 (no equation on the
 * slide): 6x1 + x2 − 360 = 0; class 2 (the circles) on the positive side.
 */
export const NN_TOY_LINE = { w: [6, 1] as [number, number], b: -360 };

/** The slide 17 figure: 31 black and 32 red points, query x at (150, 155), k = 5. */
export const KNN_FIGURE: PointSet = makePointSet([
	...pts('black', [
		[16, 159],
		[32, 22],
		[45, 242],
		[52, 211],
		[62, 135],
		[66, 96],
		[71, 127],
		[71, 134],
		[78, 30],
		[90, 108],
		[92, 206],
		[121, 163],
		[126, 196],
		[129, 199],
		[133, 198],
		[139, 164],
		[140, 144],
		[155, 53],
		[164, 112],
		[168, 190],
		[169, 229],
		[185, 167],
		[194, 230],
		[195, 176],
		[211, 139],
		[222, 205],
		[228, 32],
		[236, 132],
		[252, 142],
		[253, 214],
		[260, 187]
	]),
	...pts('red', [
		[7, 161],
		[7, 166],
		[27, 236],
		[29, 203],
		[33, 88],
		[42, 203],
		[48, 190],
		[79, 197],
		[83, 208],
		[84, 140],
		[84, 251],
		[111, 86],
		[112, 193],
		[121, 24],
		[122, 8],
		[122, 232],
		[143, 139],
		[145, 182],
		[146, 36],
		[146, 220],
		[178, 189],
		[185, 227],
		[190, 210],
		[208, 34],
		[211, 193],
		[214, 166],
		[218, 165],
		[224, 182],
		[228, 205],
		[237, 186],
		[260, 122],
		[264, 214]
	])
]);

export const KNN_FIGURE_QUERY = { x: 150, y: 155 } as const;

/**
 * Visualizing linear classifiers (Machine Learning, slide 21): a 4-pixel
 * image x_i, weights W (one row per class), bias b, and the scores the slide
 * prints. The printed ship score 61.95 leaves out the ship bias −1.2:
 * W x + b gives 60.75.
 */
export const SLIDE_21 = {
	classes: ['cat', 'dog', 'ship'],
	W: [
		[0.2, -0.5, 0.1, 2.0],
		[1.5, 1.3, 2.1, 0.0],
		[0, 0.25, 0.2, -0.3]
	],
	x: [56, 231, 24, 2],
	b: [1.1, 3.2, -1.2],
	printed: [-96.8, 437.9, 61.95]
} as const;

/**
 * Grid search (Decision Trees, slide 92): 5-fold CV accuracy, "example
 * numbers", rows max_depth, columns min_samples_leaf. Best: max_depth = 8,
 * min_samples_leaf = 5 (0.93).
 */
export const SLIDE_92 = {
	rows: { name: 'max_depth', values: [2, 4, 8] },
	columns: { name: 'min_samples_leaf', values: [1, 5, 10] },
	scores: [
		[0.84, 0.85, 0.85],
		[0.9, 0.92, 0.91],
		[0.89, 0.93, 0.92]
	]
} as const;

/** One row of the slide 61 tables (Training Set vs. Test Set). */
export interface Slide61Record {
	tid: number;
	attrib1: 'Yes' | 'No';
	attrib2: 'Small' | 'Medium' | 'Large';
	attrib3: string;
	/** "?" in the test set. */
	cls: 'Yes' | 'No' | '?';
}

const r61 = (
	tid: number,
	a1: 'Yes' | 'No',
	a2: Slide61Record['attrib2'],
	a3: string,
	cls: Slide61Record['cls']
): Slide61Record => ({
	tid,
	attrib1: a1,
	attrib2: a2,
	attrib3: a3,
	cls
});

/** Decision Trees, slide 61: the training set (Tid 1–10) and the test set (Tid 11–15). */
export const SLIDE_61 = {
	training: [
		r61(1, 'Yes', 'Large', '125K', 'No'),
		r61(2, 'No', 'Medium', '100K', 'No'),
		r61(3, 'No', 'Small', '70K', 'No'),
		r61(4, 'Yes', 'Medium', '120K', 'No'),
		r61(5, 'No', 'Large', '95K', 'Yes'),
		r61(6, 'No', 'Medium', '60K', 'No'),
		r61(7, 'Yes', 'Large', '220K', 'No'),
		r61(8, 'No', 'Small', '85K', 'Yes'),
		r61(9, 'No', 'Medium', '75K', 'No'),
		r61(10, 'No', 'Small', '90K', 'Yes')
	],
	test: [
		r61(11, 'No', 'Small', '55K', '?'),
		r61(12, 'Yes', 'Medium', '80K', '?'),
		r61(13, 'Yes', 'Large', '110K', '?'),
		r61(14, 'No', 'Small', '95K', '?'),
		r61(15, 'No', 'Large', '67K', '?')
	]
} as const;
