import { describe, expect, it } from 'vitest';
import { impurity } from './impurity';
import { learnTree } from './learn';
import {
	LOAN_DATA,
	LOAN_MODEL_1,
	LOAN_MODEL_2,
	MAMMAL_DATA,
	MAMMAL_TREE,
	MODEL_M1,
	MODEL_M2,
	RESTAURANT_DATA,
	RESTAURANT_TREE,
	TENNIS_DATA
} from './lecture-data';
import { parseDataset } from './text';
import {
	annotateTree,
	buildTree,
	classify,
	conditionText,
	confusionMatrix,
	errorRate,
	exampleValueText,
	featureImportance,
	isLeaf,
	matches,
	nodeType,
	predict,
	ruleConditionText,
	ruleText,
	sameValue,
	treeFacts,
	treeRules,
	treeSpec,
	truthOf
} from './tree';
import { parseTreeText } from './tree-text';
import type { Dataset, DecisionTree } from './types';

const loan = parseDataset(LOAN_DATA).data!;
const mammals = parseDataset(MAMMAL_DATA).data!;
const restaurant = parseDataset(RESTAURANT_DATA).data!;

function tree(text: string, d: Dataset): DecisionTree {
	const parsed = parseTreeText(text, d.attributes, d.classes);
	expect(parsed.diagnostics.filter((x) => x.severity === 'error')).toEqual([]);
	return parsed.tree!;
}

describe('applying a tree to test data (Decision Trees, slides 8–13)', () => {
	const model1 = tree(LOAN_MODEL_1, loan);
	const record = loan.test[0];

	it('the slide 8 record follows Home Owner = No, Marital Status = Married to the leaf No', () => {
		const c = classify(model1, loan.attributes, record);
		expect(c.stop).toBe('leaf');
		expect(c.label).toBe('No');
		expect(c.path.map((id) => model1.nodes[id].attribute ?? model1.nodes[id].label)).toEqual([
			'Home Owner',
			'Marital Status',
			'No'
		]);
		expect(c.path.slice(1).map((id) => conditionText(model1.nodes[id].condition!))).toEqual([
			'No',
			'Married'
		]);
		expect(predict(tree(LOAN_MODEL_2, loan), loan.attributes, record)).toBe('No');
	});

	it('both loan models are consistent with the training data (slides 5–6)', () => {
		expect(errorRate(model1, loan.attributes, loan.training).wrong).toEqual([]);
		expect(errorRate(tree(LOAN_MODEL_2, loan), loan.attributes, loan.training).wrong).toEqual([]);
	});

	it('a value no branch matches gives the majority class at that node (slide 45)', () => {
		const annotated = annotateTree(model1, loan, loan.training);
		const odd = { values: ['No', 'Single', 80] };
		const c = classify(annotated, loan.attributes, odd);
		expect(c.stop).toBe('no-branch');
		expect(annotated.nodes[c.path[c.path.length - 1]].attribute).toBe('Annual Income');
		expect(c.label).toBe('Yes');
		expect(classify(model1, loan.attributes, odd).label).toBeNull();
		const unknown = buildTree(
			{
				attribute: 'Color',
				label: 'No',
				branches: [{ condition: { op: 'in', values: ['x'] }, node: { label: 'Yes' } }]
			},
			['Yes', 'No']
		);
		expect(classify(unknown, loan.attributes, odd)).toEqual({
			label: 'No',
			path: [0],
			stop: 'unknown-attribute'
		});
	});
});

describe('tree structure (slide 14)', () => {
	const model1 = tree(LOAN_MODEL_1, loan);

	it('counts root, internal, and leaf nodes', () => {
		expect(treeFacts(model1)).toEqual({
			nodes: 7,
			internal: 3,
			leaves: 4,
			depth: 3,
			attributes: ['Home Owner', 'Marital Status', 'Annual Income']
		});
		expect(model1.nodes.map(nodeType)).toEqual([
			'root',
			'leaf',
			'internal',
			'internal',
			'leaf',
			'leaf',
			'leaf'
		]);
		expect(isLeaf(model1.nodes[1])).toBe(true);
	});

	it('round-trips through nested specs', () => {
		expect(buildTree(treeSpec(model1), model1.classes)).toEqual(model1);
	});

	it('the restaurant tree: 13 leaves (8 T, 5 F), 9 internal nodes (Machine Learning, slide 15)', () => {
		const t = tree(RESTAURANT_TREE, restaurant);
		const facts = treeFacts(t);
		expect(facts.leaves).toBe(13);
		expect(facts.internal).toBe(9);
		expect(t.nodes.filter((n) => isLeaf(n) && n.label === 'T')).toHaveLength(8);
	});
});

describe('conditions', () => {
	it('match values, groups, comparisons, and yes/no spelled as T/F', () => {
		expect(matches({ op: 'in', values: ['Single', 'Divorced'] }, 'Divorced')).toBe(true);
		expect(matches({ op: '<', value: 80 }, 80)).toBe(false);
		expect(matches({ op: '<=', value: 80 }, 80)).toBe(true);
		expect(matches({ op: '>', value: 80 }, 85)).toBe(true);
		expect(matches({ op: '>=', value: 80 }, 80)).toBe(true);
		expect(matches({ op: '>=', value: 80 }, 'x')).toBe(false);
		expect(matches({ op: 'in', values: ['No'] }, 'F')).toBe(true);
		expect(matches({ op: 'in', values: ['No'] }, null)).toBe(false);
		expect(truthOf('TRUE')).toBe(true);
		expect(truthOf('f')).toBe(false);
		expect(truthOf('Sunny')).toBeNull();
		expect(sameValue('Yes', 't')).toBe(true);
		expect(sameValue('Yes', 'No')).toBe(false);
	});

	it('are written as on the slides', () => {
		expect(conditionText({ op: 'in', values: ['Single', 'Divorced'] })).toBe('Single, Divorced');
		expect(conditionText({ op: '<=', value: 97.5 }, loan.attributes[2])).toBe('<= 97.5K');
		expect(conditionText({ op: '>', value: 0.35 })).toBe('> 0.35');
	});
});

describe('the restaurant tree on the restaurant data (Machine Learning, slides 14–15)', () => {
	it('agrees with 11 of the 12 examples; X4 is classified F', () => {
		const t = tree(RESTAURANT_TREE, restaurant);
		const errors = errorRate(t, restaurant.attributes, restaurant.training);
		expect(errors.wrong.map((e) => e.id)).toEqual(['X4']);
		expect(errors.rate).toBeCloseTo(1 / 12, 12);
	});
});

describe('decision tree rules (slide 59)', () => {
	it('reads the three rules of the slide 58 tree', () => {
		const t = tree(MAMMAL_TREE, mammals);
		expect(treeRules(t).map((r) => ruleText(r, mammals.attributes))).toEqual([
			'If 4 legged And Gives Birth Then Yes',
			'If 4 legged And Not Gives Birth Then No',
			'If Not 4 legged Then No'
		]);
	});

	it('writes other conditions with = , in, and comparisons', () => {
		const t = tree(LOAN_MODEL_1, loan);
		expect(treeRules(t).map((r) => ruleText(r, loan.attributes))).toEqual([
			'If Home Owner Then No',
			'If Not Home Owner And Marital Status in {Single, Divorced} And Annual Income < 80K Then No',
			'If Not Home Owner And Marital Status in {Single, Divorced} And Annual Income > 80K Then Yes',
			'If Not Home Owner And Marital Status = Married Then No'
		]);
		expect(ruleText({ leaf: 0, conditions: [], label: 'No' })).toBe('Then No');
		expect(
			ruleConditionText({ attribute: 'Outlook', condition: { op: 'in', values: ['Sunny'] } })
		).toBe('Outlook = Sunny');
		expect(exampleValueText(loan.attributes, loan.training[0], 'Annual Income')).toBe('125K');
		expect(exampleValueText(loan.attributes, loan.training[0], 'Nope')).toBe('?');
	});
});

describe('overfitting example: M1 and M2 (slides 75–78)', () => {
	const m1 = tree(MODEL_M1, mammals);
	const m2 = tree(MODEL_M2, mammals);

	it('M1: training error 0%, test error 30% (Human, Dolphin, Spiny Anteater)', () => {
		expect(errorRate(m1, mammals.attributes, mammals.training).rate).toBe(0);
		const test = errorRate(m1, mammals.attributes, mammals.test);
		expect(test.wrong.map((e) => e.id)).toEqual(['Human', 'Dolphin', 'Spiny Anteater']);
		expect(test.rate).toBeCloseTo(0.3, 12);
	});

	it('M2: training error 20% (Bat, Whale), test error 10% (Spiny Anteater)', () => {
		const training = errorRate(m2, mammals.attributes, mammals.training);
		expect(training.wrong.map((e) => e.id)).toEqual(['Bat', 'Whale']);
		expect(training.rate).toBeCloseTo(0.2, 12);
		expect(errorRate(m2, mammals.attributes, mammals.test).wrong.map((e) => e.id)).toEqual([
			'Spiny Anteater'
		]);
	});

	it('confusion matrices on the test set (slide 63): M1 f11 1, f10 3, f01 0, f00 6', () => {
		expect(confusionMatrix(m1, mammals, mammals.test)).toEqual({
			matrix: [
				[1, 3],
				[0, 6]
			],
			unclassified: 0
		});
		expect(confusionMatrix(m2, mammals, mammals.test).matrix).toEqual([
			[3, 1],
			[0, 6]
		]);
	});

	it('the slide 58 tree errs on Human, Dolphin, Spiny Anteater', () => {
		const t = tree(MAMMAL_TREE, mammals);
		expect(errorRate(t, mammals.attributes, mammals.test).wrong.map((e) => e.id)).toEqual([
			'Human',
			'Dolphin',
			'Spiny Anteater'
		]);
		expect(errorRate(t, mammals.attributes, []).rate).toBe(0);
	});
});

describe('annotating a tree with the training data', () => {
	it('counts the examples reaching each node and labels internal nodes with the majority', () => {
		const t = annotateTree(tree(MODEL_M1, mammals), mammals, mammals.training);
		expect(t.nodes.map((n) => n.counts)).toEqual([
			[2, 8],
			[2, 3],
			[2, 2],
			[2, 0],
			[0, 2],
			[0, 1],
			[0, 5]
		]);
		expect(t.nodes[2].label).toBe('Yes');
		expect(t.nodes[1].label).toBe('No');
		expect(t.nodes[3].rows).toEqual([0, 1]);
	});
});

describe('feature importance (Ensemble Methods, slide 44)', () => {
	it('sums to 1 over the attributes a learned tree uses', () => {
		const tennis = parseDataset(TENNIS_DATA).data!;
		const t = learnTree(tennis).tree;
		const imp = featureImportance(t, 'entropy');
		expect([...imp.keys()].sort()).toEqual(['Humidity', 'Outlook', 'Wind']);
		expect([...imp.values()].reduce((s, x) => s + x, 0)).toBeCloseTo(1, 12);
		// Outlook reduces entropy by 0.2467 at the root; Humidity and Wind by 0.971 on 5 of 14 examples.
		const total = impurity('entropy', [9, 5]);
		expect(imp.get('Outlook')!).toBeCloseTo(0.24675 / total, 4);
		expect(imp.get('Wind')!).toBeCloseTo(((5 / 14) * impurity('entropy', [3, 2])) / total, 4);
		expect(imp.get('Humidity')!).toBeCloseTo(imp.get('Wind')!, 12);
		expect(featureImportance(buildTree({ label: 'x' }, []), 'gini').size).toBe(0);
	});
});
