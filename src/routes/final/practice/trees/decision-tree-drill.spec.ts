import { describe, expect, it } from 'vitest';
import {
	SPAM_DATA,
	TENNIS_DATA,
	entropy,
	gain,
	parseDataset,
	type Dataset
} from '$lib/theory/trees';
import {
	ENTROPY_TOLERANCE,
	FALLBACK_TEXT_ROWS,
	GAIN_MARGIN,
	THEMES,
	blankTreeAnswer,
	bestRow,
	clearBest,
	decisionTreeDrill,
	drillDataText,
	drillOf,
	entropyWork,
	gainWork,
	gradeTree,
	id3,
	mixedLeaves,
	nodePathText,
	nodeQuestion,
	rowNames,
	treeFeedback,
	weightedWork,
	type TreeAnswer,
	type TreeDrill
} from './decision-tree-drill';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);
const r3 = (x: number) => x.toFixed(3);

function parsed(text: string): Dataset {
	const { data } = parseDataset(text);
	if (!data) throw new Error('bad lecture data');
	return data;
}

/** The right answers, written with three decimals as the page asks. */
function rightAnswer(d: TreeDrill): TreeAnswer {
	const q = d.branch.question;
	return {
		entropy: r3(d.root.entropy),
		gains: d.root.gains.map((g) => r3(g.gain)),
		root: bestRow(d.root).attribute,
		branchEntropy: r3(q.entropy),
		branchGains: q.gains.map((g) => r3(g.gain)),
		branchSplit: bestRow(q).attribute
	};
}

describe('the ID3 questions on the slides’ data', () => {
	const tennis = parsed(TENNIS_DATA);
	const result = id3(tennis);

	it('Play Tennis root (slides 46–47): 0.940 and gains 0.247, 0.029, 0.152, 0.048', () => {
		const q = nodeQuestion(tennis, result.steps[0]);
		expect(r3(q.entropy)).toBe('0.940');
		expect(q.gains.map((g) => g.name)).toEqual(['Outlook', 'Temperature', 'Humidity', 'Wind']);
		expect(q.gains.map((g) => r3(g.gain))).toEqual(['0.247', '0.029', '0.152', '0.048']);
		expect(bestRow(q).name).toBe('Outlook');
		expect(q.ties).toEqual([]);
		const outlook = q.gains[0];
		expect(outlook.branches.map((b) => [b.value, ...b.counts])).toEqual([
			['Sunny', 2, 3],
			['Overcast', 4, 0],
			['Rain', 3, 2]
		]);
		expect(entropyWork(q.counts)).toBe(
			'−(9/14) log₂(9/14) − (5/14) log₂(5/14) = −(9/14)(−0.637) − (5/14)(−1.485) = 0.410 + 0.531 = 0.940'
		);
		expect(weightedWork(outlook)).toBe('5/14 × 0.971 + 4/14 × 0 + 5/14 × 0.971 = 0.694');
		expect(gainWork(q, outlook)).toBe('0.940 − 0.694 = 0.247');
	});

	it('Play Tennis Sunny branch (slide 48): Humidity 0.971, Temperature 0.571, Wind 0.020', () => {
		const sunny = result.tree.nodes[0].children[0];
		const q = nodeQuestion(tennis, result.steps[sunny]);
		expect(rowNames(tennis, q.rows)).toBe('1, 2, 8, 9 and 11');
		expect(q.gains.map((g) => `${g.name} ${r3(g.gain)}`)).toEqual([
			'Temperature 0.571',
			'Humidity 0.971',
			'Wind 0.020'
		]);
		expect(bestRow(q).name).toBe('Humidity');
	});

	it('writes pure branches as slide 35 does (0 log 0 = 0)', () => {
		const spam = parsed(SPAM_DATA);
		const q = nodeQuestion(spam, id3(spam).steps[0]);
		expect(q.gains.map((g) => r3(g.gain))).toEqual(['1.000', '0.082', '0.000']);
		expect(entropyWork(q.gains[0].branches[0].counts)).toBe(
			'−(3/3) log₂(3/3) − (0/3) log₂(0/3) = 0'
		);
		expect(entropyWork([0, 0])).toBe('0 (no examples)');
		expect(entropyWork([1, 1])).toBe(
			'−(1/2) log₂(1/2) − (1/2) log₂(1/2) = −(1/2)(−1.000) − (1/2)(−1.000) = 0.500 + 0.500 = 1'
		);
	});

	it('lists a one-value attribute with one branch and gain 0', () => {
		// The Overcast branch of Play Tennis is pure; use the Rain branch, where every
		// example has Outlook = Rain and Temperature has no Hot branch (slide 48).
		const rain = result.tree.nodes[0].children[2];
		const step = result.steps[rain];
		const q = nodeQuestion(tennis, { ...step, candidates: [...step.candidates] });
		expect(q.gains.find((g) => g.name === 'Temperature')!.branches.map((b) => b.value)).toEqual([
			'Mild',
			'Cool'
		]);
		const onlyRain = nodeQuestion(tennis, {
			...step,
			candidates: [{ attribute: 0, best: null, reason: 'one-value' }],
			best: 0,
			ties: []
		});
		expect(onlyRain.gains[0].branches).toHaveLength(1);
		expect(onlyRain.gains[0].branches[0].value).toBe('Rain');
		expect(onlyRain.gains[0].gain).toBe(0);
	});
});

describe('decisionTreeDrill', () => {
	const drills = SEEDS.map((s) => decisionTreeDrill(s));

	it('gives the same problem for the same seed', () => {
		for (const seed of [1, 2, 17, 250]) expect(decisionTreeDrill(seed)).toEqual(drills[seed - 1]);
		expect(drills[0].data).not.toEqual(drills[1].data);
	});

	it('makes exam-size problems with a clear root and a branch ID3 splits', () => {
		for (const d of drills) {
			const { data, root, branch, result } = d;
			expect(data.training.length).toBeGreaterThanOrEqual(6);
			expect(data.training.length).toBeLessThanOrEqual(10);
			expect([3, 4]).toContain(data.attributes.length);
			expect(data.attributes.every((a) => a.kind === 'categorical')).toBe(true);
			expect(data.classes).toHaveLength(2);
			for (const c of data.classes)
				expect(data.training.filter((e) => e.label === c).length).toBeGreaterThanOrEqual(2);
			for (let j = 0; j < data.attributes.length; j++)
				expect(new Set(data.training.map((e) => e.values[j])).size).toBeGreaterThanOrEqual(2);

			// Part 1: every gain is the engine's, and the best is GAIN_MARGIN clear.
			expect(root.entropy).toBeCloseTo(entropy(root.counts), 12);
			for (const g of root.gains) {
				const parts = g.branches.map((b) => b.counts);
				expect(g.gain).toBeCloseTo(gain('entropy', root.counts, parts), 12);
				expect(g.branches.reduce((s, b) => s + b.size, 0)).toBe(data.training.length);
			}
			const top = bestRow(root);
			for (const g of root.gains)
				if (g !== top) expect(top.gain - g.gain).toBeGreaterThanOrEqual(GAIN_MARGIN);
			expect(result.tree.nodes[0].attribute).toBe(top.name);

			// Part 2: a child of the root with at least three examples, split by ID3.
			expect(result.tree.nodes[0].children).toContain(branch.node);
			const q = branch.question;
			expect(q.rows.length).toBeGreaterThanOrEqual(3);
			expect(q.gains.map((g) => g.attribute)).not.toContain(top.attribute);
			expect(q.gains).toHaveLength(data.attributes.length - 1);
			expect(result.tree.nodes[branch.node].attribute).toBe(bestRow(q).name);
			expect(clearBest(q, true)).toBe(true);
			for (const r of q.rows) expect(data.training[r].values[top.attribute]).toBe(branch.value);

			// The finished tree is small.
			expect(result.tree.nodes.length).toBeLessThanOrEqual(15);
			expect(Math.max(...result.tree.nodes.map((n) => n.depth))).toBeLessThanOrEqual(3);
		}
	});

	it('varies the themes, sizes and tie cases', () => {
		expect(new Set(drills.map((d) => d.theme))).toEqual(new Set(THEMES.map((t) => t.id)));
		const sizes = new Set(drills.map((d) => d.data.training.length));
		for (const n of [6, 7, 8, 9, 10]) expect(sizes.has(n)).toBe(true);
		expect(new Set(drills.map((d) => d.data.attributes.length))).toEqual(new Set([3, 4]));
		const ties = drills.filter((d) => d.branch.question.ties.length > 1);
		expect(ties.length).toBeGreaterThan(10);
		for (const d of ties) {
			const q = d.branch.question;
			// Ties go to the attribute listed first (slide 45).
			expect(q.best).toBe(Math.min(...q.ties));
		}
	});

	it('uses the theme’s names and keeps the data text loadable by the tool', () => {
		for (const d of drills.slice(0, 60)) {
			const theme = THEMES.find((t) => t.id === d.theme)!;
			expect(d.data.className).toBe(theme.className);
			expect(d.data.classes).toEqual([...theme.classes]);
			for (const a of d.data.attributes) {
				const spec = theme.attributes.find((x) => x.name === a.name)!;
				expect(spec).toBeDefined();
				expect(a.values.every((v) => spec.values.includes(v))).toBe(true);
			}
			const back = parseDataset(drillDataText(d));
			expect(back.diagnostics.filter((x) => x.severity === 'error')).toEqual([]);
			expect(back.data!.training.map((e) => [...e.values, e.label])).toEqual(
				d.data.training.map((e) => [...e.values, e.label])
			);
			expect(back.data!.attributes.map((a) => a.name)).toEqual(
				d.data.attributes.map((a) => a.name)
			);
		}
	});

	it('names the path to a node and explains leaves that are not pure (slide 44)', () => {
		const tennis = id3(parsed(TENNIS_DATA));
		const sunnyHigh = tennis.tree.nodes[tennis.tree.nodes[0].children[0]].children[0];
		expect(nodePathText({ result: tennis }, 0)).toBe('the root');
		expect(nodePathText({ result: tennis }, sunnyHigh)).toBe('Outlook = Sunny and Humidity = High');
		expect(mixedLeaves({ result: tennis })).toEqual([]);
		const mixed = drills.filter((d) => mixedLeaves(d).length > 0);
		expect(mixed.length).toBeGreaterThan(0);
		for (const d of mixed)
			for (const leaf of mixedLeaves(d)) {
				expect(leaf.counts.filter((c) => c > 0).length).toBe(2);
				expect([
					'no attributes are left',
					'even the best gain is 0',
					'its examples agree on every attribute left, so every gain is 0'
				]).toContain(leaf.reason);
				if (leaf.tie) expect(leaf.label).toBe(d.data.classes[0]);
				else expect(leaf.label).toBe(d.data.classes[leaf.counts[0] > leaf.counts[1] ? 0 : 1]);
			}
	});

	it('has a fallback problem that passes the same checks', () => {
		const theme = THEMES[0];
		const data = parsed(
			[
				theme.attributes.map((a) => a.name).join(', ') + `, ${theme.className}`,
				...FALLBACK_TEXT_ROWS.map((r) => r.join(', '))
			].join('\n')
		);
		expect(drillOf(0, 'tennis', data)).not.toBeNull();
	});
});

describe('grading', () => {
	const d = decisionTreeDrill(3);

	it('accepts the right answers to three decimals', () => {
		const g = gradeTree(d, rightAnswer(d));
		expect(g.entropy.status).toBe('right');
		expect(g.gains.status).toBe('right');
		expect(g.root).toBe('right');
		expect(g.branchEntropy.status).toBe('right');
		expect(g.branchGains.status).toBe('right');
		expect(g.branchSplit).toBe('right');
		expect(treeFeedback(d, g, true).every((l) => l.status === 'right')).toBe(true);
	});

	it('marks wrong fields and wrong choices without giving the answer away', () => {
		const a = rightAnswer(d);
		const off = (x: string) => String(Number(x) + ENTROPY_TOLERANCE + 0.002);
		const root = bestRow(d.root).attribute;
		const other = d.root.gains.find((g) => g.attribute !== root)!.attribute;
		const g = gradeTree(d, {
			...a,
			entropy: off(a.entropy),
			gains: a.gains.map((x, i) => (i === 0 ? off(x) : x)),
			root: other
		});
		expect(g.entropy.status).toBe('wrong');
		expect(g.gains.wrong).toEqual([0]);
		expect(g.root).toBe('wrong');
		const lines = treeFeedback(d, g, false);
		expect(lines.map((l) => l.text)).toEqual([
			'Entropy(S): wrong.',
			`Information gain: 1 of ${d.root.gains.length} wrong (outlined in red).`,
			'Root split: wrong.'
		]);
	});

	it('grades part 2 only when it is open, and says when a check opens it', () => {
		const blank = gradeTree(d, blankTreeAnswer(d));
		expect(treeFeedback(d, blank, false)).toHaveLength(3);
		expect(treeFeedback(d, blank, true)).toHaveLength(6);
		expect(treeFeedback(d, blank, true).every((l) => l.status === 'blank')).toBe(true);
		const opened = treeFeedback(d, gradeTree(d, rightAnswer(d)), false, true);
		expect(opened[2].text).toBe('Root split: right. Part 2 is open below.');
	});

	it('explains a tied branch choice that is not the first listed', () => {
		const tied = SEEDS.map((s) => decisionTreeDrill(s)).find(
			(x) => x.branch.question.ties.length > 1
		)!;
		const q = tied.branch.question;
		const later = q.gains[q.ties[1]].attribute;
		const g = gradeTree(tied, { ...rightAnswer(tied), branchSplit: later });
		expect(g.branchSplit).toBe('wrong');
		expect(g.branchTiedOther).toBe(true);
		expect(treeFeedback(tied, g, true)[5].text).toContain('ties go to the attribute listed first');
	});
});
