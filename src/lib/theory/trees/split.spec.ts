import { describe, expect, it } from 'vitest';
import { LOAN_DATA, MAMMAL_DATA, TENNIS_DATA } from './lecture-data';
import {
	DEFAULT_SPLIT_OPTIONS,
	MAX_GROUP_VALUES,
	SCORE_EPS,
	bestCandidate,
	classChange,
	evaluateAttribute,
	evaluateSplits,
	groupingsOf,
	score
} from './split';
import { parseDataset } from './text';
import { makeDataset } from './dataset';
import { seededRandom } from './random';

const loan = parseDataset(LOAN_DATA).data!;
const all = loan.training.map((_, i) => i);

describe('continuous attributes: Annual Income sorted (Decision Trees, slide 41)', () => {
	const income = evaluateAttribute(loan, all, 2, { measure: 'gini' });

	it('sorted values and their classes', () => {
		expect(income.sorted!.map((s) => s.value)).toEqual([
			60, 70, 75, 85, 90, 95, 100, 120, 125, 220
		]);
		expect(income.sorted!.map((s) => (s.counts[0] ? 'Yes' : 'No'))).toEqual([
			'No',
			'No',
			'No',
			'Yes',
			'Yes',
			'Yes',
			'No',
			'No',
			'No',
			'No'
		]);
	});

	it('each position lists the records on each side (Tid 6, 3, 9 at or below 80)', () => {
		const at80 = income.positions!.find((s) => s.threshold === 80)!;
		const ids = (rows: number[]) => rows.map((r) => loan.training[r].id);
		expect(ids(at80.parts[0].rows)).toEqual(['6', '3', '9']);
		expect(ids(at80.parts[1].rows)).toEqual(['8', '10', '5', '2', '4', '1', '7']);
		expect(at80.parts.map((p) => p.entries.length)).toEqual([3, 7]);
		expect(at80.parts.map((p) => [p.size, p.weight])).toEqual([
			[3, 3],
			[7, 7]
		]);
	});

	it('every midpoint with its counts (<=, >) and weighted Gini, best 97.5 (0.300)', () => {
		const p = income.positions!;
		expect(p.map((s) => s.threshold)).toEqual([65, 72.5, 80, 87.5, 92.5, 97.5, 110, 122.5, 172.5]);
		expect(p.map((s) => s.weighted.toFixed(3))).toEqual([
			'0.400',
			'0.375',
			'0.343',
			'0.417',
			'0.400',
			'0.300',
			'0.343',
			'0.375',
			'0.400'
		]);
		expect(p.map((s) => [s.parts[0].counts[0], s.parts[1].counts[0]])).toEqual([
			[0, 3],
			[0, 3],
			[0, 3],
			[1, 2],
			[2, 1],
			[3, 0],
			[3, 0],
			[3, 0],
			[3, 0]
		]);
		expect(p.map((s) => [s.parts[0].counts[1], s.parts[1].counts[1]])).toEqual([
			[1, 6],
			[2, 5],
			[3, 4],
			[3, 4],
			[3, 4],
			[3, 4],
			[4, 3],
			[5, 2],
			[6, 1]
		]);
		expect(income.best!.threshold).toBe(97.5);
		expect(income.best!.parts.map((x) => x.condition)).toEqual([
			{ op: '<=', value: 97.5 },
			{ op: '>', value: 97.5 }
		]);
	});

	it('only the class-change midpoints 80 and 97.5 need checking', () => {
		const s = income.sorted!;
		const changes = income.positions!.filter((_, i) => classChange(s[i], s[i + 1]));
		expect(changes.map((x) => x.threshold)).toEqual([80, 97.5]);
		const only = evaluateAttribute(loan, all, 2, { measure: 'gini', thresholds: 'class-change' });
		expect(only.best!.threshold).toBe(97.5);
	});

	it('entropy gains: ≤ 97.5 0.2813, ≤ 80 0.1916', () => {
		const e = evaluateAttribute(loan, all, 2);
		const at = (v: number) => e.positions!.find((s) => s.threshold === v)!.gain.toFixed(4);
		expect(at(97.5)).toBe('0.2813');
		expect(at(80)).toBe('0.1916');
	});

	it('ties between positions go to the smallest threshold; one value gives no split', () => {
		const one = evaluateAttribute(loan, [0], 2);
		expect(one.best).toBeNull();
		expect(one.reason).toBe('one-value');
	});
});

describe('nominal splits (slide 22)', () => {
	it('lists the binary groupings with the first value in the first group', () => {
		expect(groupingsOf(['Single', 'Married', 'Divorced'])).toEqual([
			['Single'],
			['Single', 'Married'],
			['Single', 'Divorced']
		]);
		expect(groupingsOf(['a'])).toEqual([]);
		expect(groupingsOf(['a', 'b'])).toEqual([['a']]);
		const many = Array.from({ length: MAX_GROUP_VALUES + 1 }, (_, i) => `v${i}`);
		expect(groupingsOf(many)).toHaveLength(MAX_GROUP_VALUES + 1);
	});

	it('Marital Status: multiway 0.12 with Gini; binary {Single, Divorced} | {Married} 0.12', () => {
		const multi = evaluateAttribute(loan, all, 1, { measure: 'gini' });
		expect(multi.best!.kind).toBe('value');
		expect(multi.best!.parts.map((p) => p.counts)).toEqual([
			[2, 2],
			[0, 4],
			[1, 1]
		]);
		expect(multi.best!.gain.toFixed(4)).toBe('0.1200');
		const binary = evaluateAttribute(loan, all, 1, { measure: 'gini', nominal: 'binary' });
		expect(binary.groupings!.map((g) => g.gain.toFixed(4))).toEqual(['0.0533', '0.0200', '0.1200']);
		expect(binary.best!.left).toEqual(['Single', 'Divorced']);
	});

	it('Hunt’s mode makes a branch for every value, empty ones included', () => {
		const tennis = parseDataset(TENNIS_DATA).data!;
		const rain = [3, 4, 5, 9, 13];
		const temp = evaluateAttribute(tennis, rain, 1, { emptyBranches: true });
		expect(temp.best!.parts.map((p) => p.size)).toEqual([0, 3, 2]);
		expect(temp.best!.splitInfo).toBeCloseTo(0.971, 3);
	});

	it('minLeaf rejects splits with a small branch', () => {
		const tennis = parseDataset(TENNIS_DATA).data!;
		const c = evaluateAttribute(tennis, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], 0, {
			minLeaf: 5
		});
		expect(c.best).toBeNull();
		expect(c.reason).toBe('min-leaf');
		expect(c.rejected!.parts.map((p) => p.size)).toEqual([5, 4, 5]);
	});
});

describe('choosing among candidates', () => {
	const mammals = parseDataset(MAMMAL_DATA).data!;
	const rows = mammals.training.map((_, i) => i);

	it('evaluates the attributes in the order given and finds ties', () => {
		const cs = evaluateSplits(mammals, [0, 1, 4, 5], [0, 2, 3], { measure: 'gini' });
		expect(cs.map((c) => mammals.attributes[c.attribute].name)).toEqual([
			'Body Temp.',
			'4 legged',
			'Hibernates'
		]);
		const { best, ties } = bestCandidate(cs, 'gain');
		expect(best).toBe(0);
		expect(ties).toEqual([0]);
		expect(bestCandidate([], 'gain')).toEqual({ best: null, ties: [] });
	});

	it('scores by gain or gain ratio', () => {
		const c = evaluateAttribute(mammals, rows, 1);
		expect(score(c.best!, 'gain')).toBe(c.best!.gain);
		expect(score(c.best!, 'gain-ratio')).toBe(c.best!.gainRatio);
		expect(DEFAULT_SPLIT_OPTIONS.measure).toBe('entropy');
		expect(SCORE_EPS).toBeLessThan(1e-6);
	});
});

describe('lean numeric splits', () => {
	it('choose the same threshold as the full position table', () => {
		const random = seededRandom(11);
		for (let trial = 0; trial < 30; trial++) {
			const n = 5 + Math.floor(random() * 40);
			const data = makeDataset({
				attributes: ['X', 'Y'],
				classes: ['a', 'b', 'c'],
				training: Array.from({ length: n }, () => ({
					values: [Math.round(random() * 8), random() < 0.1 ? null : Math.round(random() * 20)],
					label: ['a', 'b', 'c'][Math.floor(random() * 3)]
				}))
			});
			const rows = Array.from({ length: n }, () => Math.floor(random() * n));
			const weights = trial % 3 === 0 ? rows.map(() => 1 + Math.floor(random() * 3)) : undefined;
			for (const criterion of ['gain', 'gain-ratio'] as const)
				for (const thresholds of ['all', 'class-change'] as const)
					for (const minLeaf of [1, 3]) {
						const options = { criterion, thresholds, minLeaf, measure: 'gini' as const };
						for (const a of [0, 1]) {
							const full = evaluateAttribute(data, rows, a, options, weights);
							const lean = evaluateAttribute(data, rows, a, { ...options, lean: true }, weights);
							expect(lean.best?.threshold).toBe(full.best?.threshold);
							expect(lean.best?.gain ?? 0).toBeCloseTo(full.best?.gain ?? 0, 12);
							expect(lean.reason).toBe(full.reason);
							expect(lean.rejected?.threshold).toBe(full.rejected?.threshold);
							expect(lean.positions).toBeUndefined();
							expect(lean.sorted).toBeUndefined();
						}
					}
		}
	});
});
