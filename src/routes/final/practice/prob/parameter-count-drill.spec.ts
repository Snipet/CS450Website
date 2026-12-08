import { describe, expect, it } from 'vitest';
import { parameterCounts, parseNetwork } from '$lib/theory/probability';
import {
	countDrill,
	countFeedback,
	gradeCounts,
	jointWork,
	nodeRows,
	nodeWork,
	totalWork
} from './parameter-count-drill';

const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1);

describe('countDrill', () => {
	it('is reproducible from the seed', () => {
		expect(countDrill(7, 'boolean')).toEqual(countDrill(7, 'boolean'));
		expect(countDrill(7, 'sizes')).toEqual(countDrill(7, 'sizes'));
	});

	it('starts with the slide networks', () => {
		expect(countDrill(1, 'boolean').source).toBe('burglary');
		expect(countDrill(2, 'boolean').source).toBe('mjabe');
		expect(countDrill(3, 'boolean').source).toBe('generated');
		expect(countDrill(1, 'sizes').source).toBe('dentist');
		expect(countDrill(2, 'sizes').source).toBe('generated');
	});

	it('agrees with the engine’s Boolean counts', () => {
		for (const seed of SEEDS) {
			const d = countDrill(seed, 'boolean');
			const b = parameterCounts(d.net);
			expect(d.counts.total).toBe(b.total);
			expect(d.counts.fullJoint).toBe(b.fullJoint);
			expect(Object.values(d.sizes).every((s) => s === 2)).toBe(true);
			expect(d.net.nodes.length).toBeGreaterThanOrEqual(4);
			expect(d.net.nodes.length).toBeLessThanOrEqual(7);
		}
	});

	it('gives some variables more than two values in the sizes mode', () => {
		for (const seed of SEEDS) {
			const d = countDrill(seed, 'sizes');
			const sizes = Object.values(d.sizes);
			expect(sizes.some((s) => s > 2)).toBe(true);
			expect(sizes.every((s) => s >= 2 && s <= 4)).toBe(true);
			expect(Math.max(...d.net.nodes.map((n) => n.parents.length))).toBeLessThanOrEqual(2);
		}
	});

	it('keeps the network text parseable for the Bayesian networks tool', () => {
		for (const seed of SEEDS.slice(0, 20)) {
			const d = countDrill(seed, 'boolean');
			expect(parseNetwork(d.text).net).not.toBeNull();
		}
	});
});

describe('the slide counts (golden)', () => {
	it('slide 23: 1 + 1 + 4 + 2 + 2 = 10 numbers vs. 2⁵ − 1 = 31', () => {
		const d = countDrill(1, 'boolean');
		expect(d.counts.nodes.map((n) => nodeWork(d, n))).toEqual([
			'1',
			'1',
			'2² = 4',
			'2¹ = 2',
			'2¹ = 2'
		]);
		expect(totalWork(d.counts)).toBe('1 + 1 + 4 + 2 + 2 = 10');
		expect(jointWork(d)).toBe('2⁵ − 1 = 31');
		expect(d.origin?.cite).toEqual({ deck: 'bayes-nets', slide: 23 });
		// The drawing keeps slide 19's positions; the CPT numbers are not needed.
		expect(d.net.nodes.every((n) => n.at !== null && n.cpt === null)).toBe(true);
	});

	it('slide 33: the ordering M, J, A, B, E needs 1 + 2 + 4 + 2 + 4 = 13', () => {
		const d = countDrill(2, 'boolean');
		expect(totalWork(d.counts)).toBe('1 + 2 + 4 + 2 + 4 = 13');
	});

	it('slide 3 with Weather’s four values: 3 + 1 + 2 + 2 = 8 vs. 4 × 2 × 2 × 2 − 1 = 31', () => {
		const d = countDrill(1, 'sizes');
		expect(d.values.Weather).toEqual(['Sunny', 'Cloudy', 'Rainy', 'Snow']);
		expect(d.counts.nodes.map((n) => nodeWork(d, n))).toEqual([
			'4 − 1 = 3',
			'2 − 1 = 1',
			'(2 − 1) × 2 = 2',
			'(2 − 1) × 2 = 2'
		]);
		expect(totalWork(d.counts)).toBe('3 + 1 + 2 + 2 = 8');
		expect(jointWork(d)).toBe('4 × 2 × 2 × 2 − 1 = 31');
		expect(nodeRows(d.counts.nodes[0])).toBe('1 row, 3 numbers each');
		expect(nodeRows(d.counts.nodes[2])).toBe('2 rows, 1 number each');
	});
});

describe('grading', () => {
	const d = countDrill(1, 'boolean');
	const right = { nodes: ['1', '1', '4', '2', '2'], total: '10', joint: '31' };

	it('accepts the right counts', () => {
		const g = gradeCounts(d, right);
		expect(g.nodes.status).toBe('right');
		expect(g.total.status).toBe('right');
		expect(g.joint.status).toBe('right');
		expect(countFeedback(d, g).every((l) => l.status === 'right')).toBe(true);
	});

	it('marks wrong and blank nodes once some are answered', () => {
		const g = gradeCounts(d, { nodes: ['1', '', '8', '2', '2'], total: '', joint: '' });
		expect(g.nodes).toEqual({ status: 'wrong', wrong: [1, 2], unreadable: [], allEntries: [2] });
		const [nodes, total, joint] = countFeedback(d, g);
		expect(nodes.text).toBe(
			'Numbers per node: 2 of 5 wrong or not answered (outlined in red). A CPT row is a distribution over the node’s values, so its last entry is 1 minus the others.'
		);
		expect(total).toEqual({ status: 'blank', text: 'Network total: not answered.' });
		expect(joint.status).toBe('blank');
	});

	it('notices the entries counted instead of the independent numbers', () => {
		const g = gradeCounts(d, { nodes: [], total: '20', joint: '32' });
		const [, total, joint] = countFeedback(d, g);
		expect(total.text).toContain('A CPT row is a distribution');
		expect(joint.text).toBe(
			'Full joint distribution: wrong. That is the number of entries; they sum to 1, so one fewer are independent.'
		);
	});

	it('flags text that is not a whole number', () => {
		const g = gradeCounts(d, { nodes: ['x'], total: '2.5', joint: '' });
		expect(g.nodes.unreadable).toEqual([0]);
		const [nodes, total] = countFeedback(d, g);
		expect(nodes.text).toContain('Write whole numbers.');
		expect(total.text).toBe('Network total: not a whole number.');
	});
});
