/**
 * The overfitting example of the Decision Trees deck (slides 75–78): the
 * mammal training set (slide 75, the table of slides 49–58, with Bat and Whale
 * mislabeled), the test set (slide 76), and the two trees M1 and M2 induced
 * from it. Slide 78: M1 has training error 0% and test error 30%; M2 has 20%
 * and 10%.
 */

export type YesNo = 'Yes' | 'No';

export interface MammalRecord {
	name: string;
	bodyTemp: 'Warm' | 'Cold';
	givesBirth: YesNo;
	fourLegged: YesNo;
	hibernates: YesNo;
	/** Class (Mammal?) as the table gives it. */
	mammal: YesNo;
	/** Slide 75: "Two training records are mislabeled" (Bat, Whale). */
	mislabeled?: boolean;
}

const rec = (
	name: string,
	bodyTemp: 'Warm' | 'Cold',
	givesBirth: YesNo,
	fourLegged: YesNo,
	hibernates: YesNo,
	mammal: YesNo,
	mislabeled = false
): MammalRecord =>
	mislabeled
		? { name, bodyTemp, givesBirth, fourLegged, hibernates, mammal, mislabeled }
		: { name, bodyTemp, givesBirth, fourLegged, hibernates, mammal };

/** Column headers as on the slides. */
export const MAMMAL_COLUMNS = [
	'Name',
	'Body Temp.',
	'Gives Birth',
	'4 legged',
	'Hibernates',
	'Class (Mammal?)'
] as const;

/** Training set (Decision Trees, slide 75). */
export const MAMMAL_TRAINING: readonly MammalRecord[] = [
	rec('Porcupine', 'Warm', 'Yes', 'Yes', 'Yes', 'Yes'),
	rec('Cat', 'Warm', 'Yes', 'Yes', 'No', 'Yes'),
	rec('Bat', 'Warm', 'Yes', 'No', 'Yes', 'No', true),
	rec('Whale', 'Warm', 'Yes', 'No', 'No', 'No', true),
	rec('Salamander', 'Cold', 'No', 'Yes', 'Yes', 'No'),
	rec('Komodo Dragon', 'Cold', 'No', 'Yes', 'No', 'No'),
	rec('Python', 'Cold', 'No', 'No', 'Yes', 'No'),
	rec('Salmon', 'Cold', 'No', 'No', 'No', 'No'),
	rec('Eagle', 'Warm', 'No', 'No', 'No', 'No'),
	rec('Guppy', 'Cold', 'Yes', 'No', 'No', 'No')
];

/** Test set (Decision Trees, slide 76). */
export const MAMMAL_TEST: readonly MammalRecord[] = [
	rec('Human', 'Warm', 'Yes', 'No', 'No', 'Yes'),
	rec('Pigeon', 'Warm', 'No', 'No', 'No', 'No'),
	rec('Elephant', 'Warm', 'Yes', 'Yes', 'No', 'Yes'),
	rec('Leopard Shark', 'Cold', 'Yes', 'No', 'No', 'No'),
	rec('Turtle', 'Cold', 'No', 'Yes', 'No', 'No'),
	rec('Penguin', 'Cold', 'No', 'No', 'No', 'No'),
	rec('Eel', 'Cold', 'No', 'No', 'No', 'No'),
	rec('Dolphin', 'Warm', 'Yes', 'No', 'No', 'Yes'),
	rec('Spiny Anteater', 'Warm', 'No', 'Yes', 'Yes', 'Yes'),
	rec('Gila Monster', 'Cold', 'No', 'Yes', 'Yes', 'No')
];

export type MammalTest = 'Body Temperature' | 'Gives Birth' | 'Four-legged';
export type MammalLeaf = 'Mammals' | 'Non-mammals';

export type MammalTree =
	{ leaf: MammalLeaf } | { test: MammalTest; branches: { edge: string; child: MammalTree }[] };

const leaf = (l: MammalLeaf): MammalTree => ({ leaf: l });
const test = (t: MammalTest, branches: [string, MammalTree][]): MammalTree => ({
	test: t,
	branches: branches.map(([edge, child]) => ({ edge, child }))
});

/** Model M1 (slides 75–78): Body Temperature → Gives Birth → Four-legged. */
export const M1: MammalTree = test('Body Temperature', [
	[
		'Warm-blooded',
		test('Gives Birth', [
			[
				'Yes',
				test('Four-legged', [
					['Yes', leaf('Mammals')],
					['No', leaf('Non-mammals')]
				])
			],
			['No', leaf('Non-mammals')]
		])
	],
	['Cold-blooded', leaf('Non-mammals')]
]);

/** Model M2 (slides 75–78): Body Temperature → Gives Birth. */
export const M2: MammalTree = test('Body Temperature', [
	[
		'Warm-blooded',
		test('Gives Birth', [
			['Yes', leaf('Mammals')],
			['No', leaf('Non-mammals')]
		])
	],
	['Cold-blooded', leaf('Non-mammals')]
]);

/** The edge a record takes at a test node. */
export function edgeFor(t: MammalTest, r: MammalRecord): string {
	switch (t) {
		case 'Body Temperature':
			return r.bodyTemp === 'Warm' ? 'Warm-blooded' : 'Cold-blooded';
		case 'Gives Birth':
			return r.givesBirth;
		case 'Four-legged':
			return r.fourLegged;
	}
}

export interface MammalPathStep {
	test: MammalTest;
	edge: string;
}

export interface MammalPrediction {
	record: MammalRecord;
	path: MammalPathStep[];
	leaf: MammalLeaf;
	/** The prediction as a class value: Mammals → Yes. */
	predicted: YesNo;
	correct: boolean;
}

/** Follows the record from the root to a leaf. */
export function classifyMammal(tree: MammalTree, r: MammalRecord): MammalPrediction {
	const path: MammalPathStep[] = [];
	let node = tree;
	while ('test' in node) {
		const edge = edgeFor(node.test, r);
		path.push({ test: node.test, edge });
		const next = node.branches.find((b) => b.edge === edge);
		if (!next) break;
		node = next.child;
	}
	const l = 'leaf' in node ? node.leaf : 'Non-mammals';
	const predicted: YesNo = l === 'Mammals' ? 'Yes' : 'No';
	return { record: r, path, leaf: l, predicted, correct: predicted === r.mammal };
}

export interface MammalEvaluation {
	predictions: MammalPrediction[];
	errors: number;
	errorRate: number;
}

export function evaluateMammals(
	tree: MammalTree,
	records: readonly MammalRecord[]
): MammalEvaluation {
	const predictions = records.map((r) => classifyMammal(tree, r));
	const errors = predictions.filter((p) => !p.correct).length;
	return { predictions, errors, errorRate: records.length ? errors / records.length : 0 };
}

/** Number of leaves and test nodes of a tree. */
export function mammalTreeSize(tree: MammalTree): { tests: number; leaves: number; depth: number } {
	if ('leaf' in tree) return { tests: 0, leaves: 1, depth: 0 };
	let tests = 1;
	let leaves = 0;
	let depth = 0;
	for (const b of tree.branches) {
		const s = mammalTreeSize(b.child);
		tests += s.tests;
		leaves += s.leaves;
		depth = Math.max(depth, s.depth + 1);
	}
	return { tests, leaves, depth };
}
