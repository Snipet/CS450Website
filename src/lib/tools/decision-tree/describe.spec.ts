import { describe, expect, it } from 'vitest';
import {
	LOAN_DATA,
	LOAN_MODEL_1,
	MAMMAL_DATA,
	MODEL_M1,
	RESTAURANT_DATA,
	TENNIS_DATA,
	annotateTree,
	parseDataset,
	parseTreeText,
	reducedErrorPrune
} from '$lib/theory/trees';
import { type BuildSettings, runBuild } from './build';
import { walkSteps } from './classify';
import {
	describeBuildResult,
	describeBuildStep,
	describePruneStep,
	describeWalkStep,
	listText
} from './describe';
import { pruneViewSteps } from './prune-view';

const id3: BuildSettings = {
	algorithm: 'id3',
	measure: 'entropy',
	criterion: 'gain',
	nominal: 'multiway',
	thresholds: 'all',
	maxDepth: null,
	minSplit: 2,
	minLeaf: 1,
	minGain: 0
};

describe('build steps', () => {
	it('Play Tennis (slides 46–48)', () => {
		const d = parseDataset(TENNIS_DATA).data!;
		const r = runBuild(d, id3);
		const all = r.steps.map((_, i) => describeBuildStep(r, i, d));
		expect(all).toEqual([
			'At the root (14 examples: 9 Yes, 5 No; entropy 0.940): Outlook has the highest information gain (0.247). Split on Outlook into Sunny, Overcast and Rain.',
			'At Outlook = Sunny (5 examples: 2 Yes, 3 No; entropy 0.971): Humidity has the highest information gain (0.971). Split on Humidity into High and Normal.',
			'At Outlook = Sunny, Humidity = High (3 examples, all No): all examples in one class, so this is a leaf with class No.',
			'At Outlook = Sunny, Humidity = Normal (2 examples, all Yes): all examples in one class, so this is a leaf with class Yes.',
			'At Outlook = Overcast (4 examples, all Yes): all examples in one class, so this is a leaf with class Yes.',
			'At Outlook = Rain (5 examples: 3 Yes, 2 No; entropy 0.971): Wind has the highest information gain (0.971). Split on Wind into Weak and Strong.',
			'At Outlook = Rain, Wind = Weak (3 examples, all Yes): all examples in one class, so this is a leaf with class Yes.',
			'At Outlook = Rain, Wind = Strong (2 examples, all No): all examples in one class, so this is a leaf with class No.'
		]);
		expect(describeBuildResult(r, d)).toBe(
			'The tree has 8 nodes (3 internal, 5 leaves) and depth 2. It classifies 14 of 14 training examples correctly.'
		);
		expect(describeBuildStep(r, 99, d)).toBe('');
	});

	it('ties, Gini, thresholds, hand-picked splits, and leaf reasons', () => {
		const restaurant = parseDataset(RESTAURANT_DATA).data!;
		const r = runBuild(restaurant, id3);
		const full = r.steps.find((s) => s.ties.length > 1)!;
		expect(describeBuildStep(r, full.node, restaurant)).toBe(
			'At Patrons = Full (6 examples: 2 T, 4 F; entropy 0.918): Hungry has the highest information gain (0.252). Hungry, Price, Reservation, Type and WaitEstimate tie at 0.252; Hungry is listed first. Split on Hungry into T and F.'
		);
		const loan = parseDataset(LOAN_DATA).data!;
		const hunt = runBuild(
			loan,
			{ ...id3, algorithm: 'hunt', measure: 'gini', nominal: 'binary' },
			{ '': 'Home Owner in Yes' }
		);
		expect(describeBuildStep(hunt, 0, loan)).toBe(
			'At the root (10 examples: 3 Yes, 7 No; Gini 0.42): split on Home Owner into Yes and No (chosen by hand; the highest gain is Marital Status’s, 0.12).'
		);
		const marital = hunt.steps.find((s) => s.split?.kind === 'group' && s.node > 0)!;
		expect(describeBuildStep(hunt, marital.node, loan)).toMatch(
			/Split on Marital Status into \{Single, Divorced\} and \{Married\}\.$/
		);
		const income = hunt.steps.find((s) => s.split?.kind === 'threshold')!;
		expect(describeBuildStep(hunt, income.node, loan)).toMatch(
			/Annual Income has the highest gain \(0\.375\)\. Split on Annual Income at 77\.5K into <= 77\.5K and > 77\.5K\.$/
		);
		const depth = runBuild(restaurant, { ...id3, maxDepth: 1 });
		const cut = depth.steps.find((s) => s.reason === 'max-depth')!;
		expect(describeBuildStep(depth, cut.node, restaurant)).toBe(
			'At Patrons = Full (6 examples: 2 T, 4 F; entropy 0.918): the depth limit (1) is reached, so a leaf with the majority class, F.'
		);
		const tie = runBuild(restaurant, { ...id3, maxDepth: 2 });
		const tied = tie.steps.find((s) => s.reason === 'max-depth' && s.counts[0] === s.counts[1])!;
		expect(describeBuildStep(tie, tied.node, restaurant)).toMatch(
			/a leaf with the majority class, T \(a tie; T is listed first\)\.$/
		);
	});

	it('every leaf reason has a sentence', () => {
		const loan = parseDataset(`${LOAN_DATA.split('\ntest:')[0]}\n11, Yes, Single, 125K, Yes`).data!;
		const hunt = runBuild(loan, { ...id3, algorithm: 'hunt', measure: 'gini' });
		const identical = hunt.steps.find((s) => s.reason === 'identical')!;
		expect(describeBuildStep(hunt, identical.node, loan)).toMatch(
			/no attribute separates the examples/
		);
		const restaurant = parseDataset(RESTAURANT_DATA).data!;
		const huntR = runBuild(restaurant, { ...id3, algorithm: 'hunt' });
		const empty = huntR.steps.find((s) => s.reason === 'empty')!;
		expect(describeBuildStep(huntR, empty.node, restaurant)).toMatch(
			/\(no examples\): this is a leaf with the majority class of its parent’s records, T\.$/
		);
		const mammals = parseDataset(MAMMAL_DATA).data!;
		const me = runBuild(mammals, { ...id3, measure: 'misclassification' });
		expect(describeBuildStep(me, 0, mammals)).toMatch(
			/even the best gain is 0, so a leaf with the majority class, No\.$/
		);
		const ms = runBuild(restaurant, { ...id3, minSplit: 7 });
		expect(
			describeBuildStep(ms, ms.steps.find((s) => s.reason === 'min-split')!.node, restaurant)
		).toMatch(/fewer than 7 examples/);
		const mg = runBuild(restaurant, { ...id3, minGain: 0.3 });
		expect(
			describeBuildStep(mg, mg.steps.find((s) => s.reason === 'min-gain')!.node, restaurant)
		).toMatch(/the best gain \(0\.252\) is below the minimum 0\.3/);
		const ml = runBuild(restaurant, { ...id3, minLeaf: 7 });
		expect(describeBuildStep(ml, 0, restaurant)).toMatch(/fewer than 7 examples, so a leaf/);
		const chosen = runBuild(restaurant, id3, { '': 'leaf' });
		expect(describeBuildStep(chosen, 0, restaurant)).toMatch(
			/made a leaf by hand: a leaf with the majority class, T \(a tie; T is listed first\)\.$/
		);
		const narrow = runBuild(parseDataset('A, Class\nx, p\nx, q').data!, id3);
		expect(describeBuildStep(narrow, 0, parseDataset('A, Class\nx, p\nx, q').data!)).toMatch(
			/identical attribute values/
		);
	});

	it('gain ratio', () => {
		expect(listText(['a'])).toBe('a');
		expect(listText(['a', 'b'])).toBe('a and b');
		expect(listText([])).toBe('');
	});
});

describe('walk steps (slides 8–13)', () => {
	it('the slide 8 record on Model #1', () => {
		const loan = parseDataset(LOAN_DATA).data!;
		const t = parseTreeText(LOAN_MODEL_1, loan.attributes, loan.classes).tree!;
		const steps = walkSteps(t, loan.attributes, ['No', 'Married', 80]);
		expect(steps.map((_, i) => describeWalkStep(t, loan, steps, i))).toEqual([
			'Start from the root of the tree: Home Owner?',
			'The record’s Home Owner is No.',
			'Follow the No branch to Marital Status?',
			'The record’s Marital Status is Married.',
			'Follow the Married branch to a leaf.',
			'The leaf is No: predict Defaulted Borrower = No.'
		]);
		const annotated = annotateTree(t, loan, loan.training);
		const odd = walkSteps(annotated, loan.attributes, ['No', 'Single', 80]);
		expect(describeWalkStep(annotated, loan, odd, odd.length - 1)).toBe(
			'No branch of Annual Income? (< 80K; > 80K) matches 80K: return the majority class at this node, Yes.'
		);
		expect(describeWalkStep(t, loan, odd, odd.length - 1)).toMatch(
			/no training example reaches this node: no prediction\.$/
		);
		const leaf = parseTreeText('No').tree!;
		expect(describeWalkStep(leaf, loan, walkSteps(leaf, loan.attributes, []), 0)).toBe(
			'The tree is a single leaf: predict Defaulted Borrower = No.'
		);
		const unknown = parseTreeText('Color?\n  a: No\n  b: Yes').tree!;
		const us = walkSteps(unknown, loan.attributes, []);
		expect(describeWalkStep(unknown, loan, us, 1)).toBe(
			'The data has no attribute “Color”: no prediction.'
		);
		expect(describeWalkStep(t, loan, steps, 9)).toBe('');
	});
});

describe('prune steps (slide 85)', () => {
	it('M1 to M2', () => {
		const mammals = parseDataset(MAMMAL_DATA.replace('\ntest:\n', '\nvalidation:\n')).data!;
		const m1 = parseTreeText(MODEL_M1, mammals.attributes, mammals.classes).tree!;
		const result = reducedErrorPrune(m1, mammals, mammals.validation);
		const steps = pruneViewSteps(result);
		expect(steps.map((_, i) => describePruneStep(result, steps, i, mammals))).toEqual([
			'The grown tree has 3 internal nodes and classifies 7 of 10 validation examples correctly. Starting at the leaves, each node is replaced with its most popular class.',
			'Replace 4 legged? at Body Temp. = Warm, Gives Birth = Yes (training examples: 2 Yes, 2 No) with its most popular class, Yes: 9 of 10 validation examples correct (was 7). The accuracy goes up: keep the change.',
			'Replace Gives Birth? at Body Temp. = Warm (training examples: 2 Yes, 3 No) with its most popular class, No: 6 of 10 validation examples correct (was 9). The accuracy goes down: undo the change.',
			'Replace Body Temp.? at the root (training examples: 2 Yes, 8 No) with its most popular class, No: 6 of 10 validation examples correct (was 9). The accuracy goes down: undo the change.',
			'Done: 1 subtree replaced by a leaf. The tree has 5 nodes and classifies 9 of 10 validation examples correctly.'
		]);
		const none = reducedErrorPrune(m1, mammals, []);
		expect(describePruneStep(none, pruneViewSteps(none), 0, mammals)).toMatch(
			/^There are no validation examples/
		);
		expect(describePruneStep(none, pruneViewSteps(none), 5, mammals)).toBe('');
	});
});
