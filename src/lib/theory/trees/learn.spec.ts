import { describe, expect, it } from 'vitest';
import { formatMeasure } from './dataset';
import { LEAF_REASON_TEXT, learnTree, nodesAtStep } from './learn';
import {
	CAR_DATA,
	LOAN_DATA,
	MAMMAL_DATA,
	RESTAURANT_DATA,
	SPAM_DATA,
	TENNIS_DATA,
	TENNIS_TREE,
	MAMMAL_TREE
} from './lecture-data';
import { seededRandom } from './random';
import { type Split, score } from './split';
import { parseDataset } from './text';
import { treeFacts } from './tree';
import { formatTreeText } from './tree-text';
import type { Dataset } from './types';

function data(text: string): Dataset {
	const parsed = parseDataset(text);
	expect(parsed.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
	return parsed.data!;
}

const stripComments = (text: string) =>
	text
		.split('\n')
		.filter((l) => !l.startsWith('#'))
		.join('\n');

/** Gains at a step by attribute name, rounded to `d` decimals. */
function gains(
	d: Dataset,
	step: { candidates: { attribute: number; best: Split | null }[] },
	decimals = 3
) {
	return Object.fromEntries(
		step.candidates.map((c) => [
			d.attributes[c.attribute].name,
			c.best ? Number(c.best.gain.toFixed(decimals)) : null
		])
	);
}

describe('ID3 on Play Tennis (Decision Trees, slides 46–48)', () => {
	const d = data(TENNIS_DATA);
	const result = learnTree(d);

	it('root gains: Outlook 0.247, Humidity 0.152, Wind 0.048, Temperature 0.029 (slide 47)', () => {
		const root = result.steps[0];
		expect(root.impurity.toFixed(3)).toBe('0.940');
		expect(gains(d, root)).toEqual({
			Outlook: 0.247,
			Temperature: 0.029,
			Humidity: 0.152,
			Wind: 0.048
		});
		expect(d.attributes[root.split!.attribute].name).toBe('Outlook');
		expect(root.kind).toBe('split');
	});

	it('Sunny: Humidity 0.971; Rain: Wind 0.971 (slide 48), with no Hot branch for Temperature at Rain', () => {
		const sunny = result.steps.find((s) => s.node === 1)!;
		expect(gains(d, sunny)).toEqual({ Temperature: 0.571, Humidity: 0.971, Wind: 0.02 });
		const rainNode = result.tree.nodes.find(
			(n) => n.parent === 0 && n.condition?.op === 'in' && n.condition.values[0] === 'Rain'
		)!;
		const rain = result.steps[rainNode.id];
		expect(gains(d, rain)).toEqual({ Temperature: 0.02, Humidity: 0.02, Wind: 0.971 });
		const temp = rain.candidates.find((c) => d.attributes[c.attribute].name === 'Temperature')!;
		expect(temp.best!.parts.map((p) => p.condition)).toEqual([
			{ op: 'in', values: ['Mild'] },
			{ op: 'in', values: ['Cool'] }
		]);
	});

	it('builds the finished tree of slide 48; every leaf is pure', () => {
		expect(formatTreeText(result.tree, d.attributes)).toBe(stripComments(TENNIS_TREE));
		expect(result.steps.filter((s) => s.kind === 'leaf').every((s) => s.reason === 'pure')).toBe(
			true
		);
		expect(result.steps.map((s) => s.node)).toEqual(result.tree.nodes.map((n) => n.id));
	});

	it('steps decide the nodes in preorder; later nodes are pending', () => {
		expect(nodesAtStep(result, 0)).toEqual({ decided: [0], pending: [1, 4, 5] });
		expect(nodesAtStep(result, 1)).toEqual({ decided: [0, 1], pending: [2, 3, 4, 5] });
		expect(nodesAtStep(result, 99).pending).toEqual([]);
	});
});

describe('information gain on the spam data (slides 32–33)', () => {
	const d = data(SPAM_DATA);
	const result = learnTree(d);

	it('IG_SW = 1, IG_US = .0817, IG_CI = 0; Suspicious Words is the best split', () => {
		expect(gains(d, result.steps[0], 4)).toEqual({
			'Suspicious Words': 1,
			'Unknown Sender': 0.0817,
			'Contains Images': 0
		});
		expect(formatTreeText(result.tree, d.attributes)).toBe(
			['Suspicious Words?', '  true: spam', '  false: ham'].join('\n')
		);
	});
});

describe('the complete example with Gini (slides 49–58)', () => {
	const d = data(MAMMAL_DATA);
	const result = learnTree(d, { measure: 'gini' });

	it('root: Gives Birth .08, 4-legged .12, Hibernates .0033, Body Temp .08', () => {
		const root = result.steps[0];
		expect(root.impurity).toBeCloseTo(0.32, 12);
		expect(gains(d, root, 4)).toEqual({
			'Gives Birth': 0.08,
			'4 legged': 0.12,
			Hibernates: 0.0033,
			'Body Temp.': 0.08
		});
		const hib = root.candidates.find((c) => d.attributes[c.attribute].name === 'Hibernates')!.best!;
		expect(hib.weighted).toBeCloseTo(0.31667, 5);
		expect(formatMeasure(hib.parts[0].impurity)).toBe('0.375');
	});

	it('second level: Gives Birth .5, Hibernates 0, Body Temp .5; the tie goes to Gives Birth', () => {
		const second = result.steps[1];
		expect(second.impurity).toBeCloseTo(0.5, 12);
		expect(gains(d, second, 4)).toEqual({ 'Gives Birth': 0.5, Hibernates: 0, 'Body Temp.': 0.5 });
		expect(second.ties.map((i) => d.attributes[second.candidates[i].attribute].name)).toEqual([
			'Gives Birth',
			'Body Temp.'
		]);
		expect(d.attributes[second.split!.attribute].name).toBe('Gives Birth');
	});

	it('finishes with the tree of slide 58; the same tree with entropy', () => {
		expect(formatTreeText(result.tree, d.attributes)).toBe(stripComments(MAMMAL_TREE));
		expect(result.tree.nodes.filter((n) => !n.children.length).map((n) => n.counts)).toEqual([
			[2, 0],
			[0, 2],
			[0, 6]
		]);
		const id3 = learnTree(d);
		expect(formatTreeText(id3.tree, d.attributes)).toBe(stripComments(MAMMAL_TREE));
		expect(id3.steps[0].candidates.map((c) => c.best!.gain.toFixed(4))).toEqual([
			'0.2365',
			'0.3219',
			'0.0074',
			'0.2365'
		]);
	});

	it('with misclassification error every root gain is 0, so ID3 stops at one leaf', () => {
		const me = learnTree(d, { measure: 'misclassification' });
		expect(me.tree.nodes).toHaveLength(1);
		expect(me.steps[0].reason).toBe('zero-gain');
		expect(me.tree.nodes[0].label).toBe('No');
	});
});

describe('the restaurant data (Machine Learning, slide 14)', () => {
	const d = data(RESTAURANT_DATA);
	const result = learnTree(d);

	it('root gains: Patrons 0.541 is the best (H = 1)', () => {
		expect(result.steps[0].impurity).toBe(1);
		expect(gains(d, result.steps[0], 4)).toEqual({
			Alternate: 0,
			Bar: 0,
			'Fri/Sat': 0.0207,
			Hungry: 0.1957,
			Patrons: 0.5409,
			Price: 0.1957,
			Raining: 0,
			Reservation: 0.0207,
			Type: 0,
			WaitEstimate: 0.2075
		});
	});

	it('Patrons = Full: a five-way tie at 0.2516 goes to Hungry, listed first', () => {
		const full = result.tree.nodes.find(
			(n) => n.parent === 0 && n.condition?.op === 'in' && n.condition.values[0] === 'Full'
		)!;
		const step = result.steps[full.id];
		expect(step.impurity.toFixed(4)).toBe('0.9183');
		expect(step.ties.map((i) => d.attributes[step.candidates[i].attribute].name)).toEqual([
			'Hungry',
			'Price',
			'Reservation',
			'Type',
			'WaitEstimate'
		]);
		expect(step.split!.gain.toFixed(4)).toBe('0.2516');
		expect(d.attributes[step.split!.attribute].name).toBe('Hungry');
	});

	it('ID3 makes no branch for values with no examples; Hunt’s makes an empty leaf with the parent’s majority', () => {
		const typeNode = result.tree.nodes.find((n) => n.attribute === 'Type')!;
		const branches = typeNode.children.map((c) => result.tree.nodes[c].condition);
		expect(branches).toEqual([
			{ op: 'in', values: ['Thai'] },
			{ op: 'in', values: ['Burger'] },
			{ op: 'in', values: ['Italian'] }
		]);
		expect(typeNode.counts).toEqual([2, 2]);
		expect(typeNode.label).toBe('T');
		const hunt = learnTree(d, { algorithm: 'hunt' });
		const huntType = hunt.tree.nodes.find((n) => n.attribute === 'Type')!;
		const french = huntType.children
			.map((c) => hunt.tree.nodes[c])
			.find((n) => n.condition?.op === 'in' && n.condition.values[0] === 'French')!;
		expect(french.rows).toEqual([]);
		expect(french.label).toBe('T');
		expect(hunt.steps[french.id].reason).toBe('empty');
	});
});

describe('Hunt’s algorithm on the loan data (slides 16–20)', () => {
	const d = data(LOAN_DATA);

	it('slide 17 with Home Owner chosen at the root: (d) Home Owner, Marital Status, Annual Income', () => {
		const result = learnTree(d, {
			algorithm: 'hunt',
			measure: 'gini',
			nominal: 'binary',
			choose: (ctx) =>
				ctx.node === 0
					? ctx.candidates.find((c) => d.attributes[c.attribute].name === 'Home Owner')!.best
					: null
		});
		expect(formatTreeText(result.tree, d.attributes)).toBe(
			[
				'Home Owner?',
				'  Yes: No',
				'  No: Marital Status?',
				'    Single, Divorced: Annual Income?',
				'      <= 77.5K: No',
				'      > 77.5K: Yes',
				'    Married: No'
			].join('\n')
		);
		expect(result.steps[0].manual).toBe(true);
		// The tie at Home Owner = No (Marital Status vs Annual Income <= 80K) goes to Marital Status.
		const node2 = result.steps[2];
		expect(node2.ties.map((i) => d.attributes[node2.candidates[i].attribute].name)).toEqual([
			'Marital Status',
			'Annual Income'
		]);
	});

	it('greedy root with Gini: Marital Status and Annual Income <= 97.5 tie at 0.12; Home Owner 0.0771', () => {
		const result = learnTree(d, { algorithm: 'hunt', measure: 'gini' });
		const root = result.steps[0];
		expect(gains(d, root, 4)).toEqual({
			'Home Owner': 0.0771,
			'Marital Status': 0.12,
			'Annual Income': 0.12
		});
		const income = root.candidates[2];
		expect(income.best!.threshold).toBe(97.5);
		expect(d.attributes[root.split!.attribute].name).toBe('Marital Status');
	});

	it('identical records with different classes give a majority leaf (slides 18–19)', () => {
		const dup = data(`${LOAN_DATA.split('\ntest:')[0]}\n11, Yes, Single, 125K, Yes`);
		const result = learnTree(dup, { algorithm: 'hunt', measure: 'gini' });
		const identical = result.steps.filter((s) => s.reason === 'identical');
		expect(identical).toHaveLength(1);
		expect(identical[0].counts).toEqual([1, 1]);
		expect(result.tree.nodes[identical[0].node].label).toBe('Yes');
	});
});

describe('gain ratio (slides 42–43)', () => {
	const d = data(CAR_DATA);

	it('gain prefers Student ID (1.0); gain ratio prefers Car Type (0.4076)', () => {
		const byGain = learnTree(d, { maxDepth: 1 });
		const root = byGain.steps[0];
		expect(gains(d, root, 4)).toEqual({ 'Own Car': 0.029, 'Car Type': 0.6203, 'Student ID': 1 });
		expect(d.attributes[root.split!.attribute].name).toBe('Student ID');
		const byRatio = learnTree(d, { criterion: 'gain-ratio', maxDepth: 1 });
		const r = byRatio.steps[0];
		expect(r.candidates.map((c) => c.best!.gainRatio.toFixed(4))).toEqual([
			'0.0290',
			'0.4076',
			'0.2314'
		]);
		expect(r.candidates.map((c) => c.best!.splitInfo.toFixed(4))).toEqual([
			'1.0000',
			'1.5219',
			'4.3219'
		]);
		expect(d.attributes[r.split!.attribute].name).toBe('Car Type');
		expect(score(r.split!, 'gain-ratio')).toBeCloseTo(0.4076, 4);
	});
});

describe('pre-pruning (slides 81–82)', () => {
	const d = data(RESTAURANT_DATA);

	it('maxDepth, minSplit, minLeaf, and minGain stop the tree early', () => {
		const full = treeFacts(learnTree(d).tree);
		expect(full.depth).toBeGreaterThan(1);
		const depth1 = learnTree(d, { maxDepth: 1 });
		expect(treeFacts(depth1.tree).depth).toBe(1);
		expect(depth1.steps.some((s) => s.reason === 'max-depth')).toBe(true);
		const minSplit = learnTree(d, { minSplit: 7 });
		expect(minSplit.steps.find((s) => s.reason === 'min-split')?.rows).toHaveLength(6);
		const minGain = learnTree(d, { minGain: 0.3 });
		const stopped = minGain.steps.filter((s) => s.reason === 'min-gain');
		expect(stopped.map((s) => minGain.tree.nodes[s.node].condition)).toEqual([
			{ op: 'in', values: ['Full'] }
		]);
		const minLeaf = learnTree(d, { minLeaf: 7 });
		expect(minLeaf.steps[0].reason).toBe('min-leaf');
		expect(minLeaf.tree.nodes).toHaveLength(1);
	});

	it('records why each node is a leaf', () => {
		expect(LEAF_REASON_TEXT['zero-gain']).toBe('best gain is 0');
		expect(Object.keys(LEAF_REASON_TEXT)).toHaveLength(11);
	});
});

describe('options for ensembles', () => {
	const d = data(TENNIS_DATA);

	it('learns from repeated rows (a bootstrap sample) and from weights', () => {
		const rows = [0, 0, 2, 2, 5, 5];
		const result = learnTree(d, { rows });
		expect(result.tree.nodes[0].rows).toEqual(rows);
		expect(result.tree.nodes[0].counts).toEqual([2, 4]);
		const weighted = learnTree(d, { weights: d.training.map((e) => (e.label === 'Yes' ? 1 : 3)) });
		expect(weighted.tree.nodes[0].counts).toEqual([9, 15]);
	});

	it('a random feature subset per split is seeded and recorded', () => {
		const a = learnTree(d, { featureSubset: 1, random: seededRandom(7) });
		const b = learnTree(d, { featureSubset: 1, random: seededRandom(7) });
		expect(formatTreeText(a.tree, d.attributes)).toBe(formatTreeText(b.tree, d.attributes));
		expect(a.steps[0].considered).toHaveLength(1);
		expect(a.steps[0].available).toHaveLength(4);
	});

	it('topK chooses among the k best splits; depth 1 gives a stump', () => {
		const stump = learnTree(d, { maxDepth: 1 });
		expect(treeFacts(stump.tree)).toMatchObject({ depth: 1, internal: 1, leaves: 3 });
		const picks = new Set<string>();
		for (let s = 0; s < 20; s++) {
			const r = learnTree(d, { topK: 2, maxDepth: 1, random: seededRandom(s) });
			picks.add(r.tree.nodes[0].attribute!);
		}
		expect([...picks].sort()).toEqual(['Humidity', 'Outlook']);
	});

	it('topK with ID3 never picks a split with gain 0 while another gains', () => {
		// Spam root: Suspicious Words 1, Unknown Sender .0817, Contains Images 0 (slide 33).
		const spam = data(SPAM_DATA);
		const picks = new Set<string | null>();
		for (let s = 0; s < 30; s++) {
			const r = learnTree(spam, { topK: 3, random: seededRandom(s) });
			expect(r.steps[0].kind).toBe('split');
			picks.add(r.tree.nodes[0].attribute);
		}
		expect([...picks].sort()).toEqual(['Suspicious Words', 'Unknown Sender']);
	});

	it('caps the number of nodes', () => {
		const r = learnTree(d, { maxNodes: 3 });
		expect(r.tree.nodes.length).toBeLessThanOrEqual(3);
		expect(r.diagnostics[0].severity).toBe('warning');
		expect(r.steps[0].reason).toBe('max-nodes');
	});
});
