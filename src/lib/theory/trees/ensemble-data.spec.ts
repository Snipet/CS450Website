import { describe, expect, it } from 'vitest';
import {
	ADABOOST_SAMPLES,
	ADABOOST_SLIDE_WEIGHTS,
	BAGGING_SAMPLES,
	BAGGING_SLIDE_STUMPS,
	ENSEMBLE_DATA,
	HARD_INSTANCE_DRAWS,
	HARD_INSTANCE_MARKS,
	TABLE_5_5,
	summarizeAccuracy
} from './ensemble-data';
import { learnStump, parseData1D, sampleFromX } from './stumps';

const data = parseData1D(ENSEMBLE_DATA).data!;

describe('the deck’s examples as data', () => {
	it('samples have the training set’s size and come from the data', () => {
		for (const s of [...BAGGING_SAMPLES, ...ADABOOST_SAMPLES]) {
			expect(s).toHaveLength(10);
			expect(sampleFromX(data, s)).not.toBeNull();
		}
		expect(ADABOOST_SLIDE_WEIGHTS.map((w) => w.length)).toEqual([10, 10]);
	});

	it('the printed stumps match the learned ones except round 10’s typo (slide 22)', () => {
		BAGGING_SAMPLES.forEach((s, r) => {
			const stump = learnStump(data, sampleFromX(data, s)!);
			const [k, left, right] = BAGGING_SLIDE_STUMPS[r];
			expect(stump.threshold).toBe(k);
			expect(stump.left).toBe(left);
			if (r < 9) expect(stump.right).toBe(right);
			else expect([stump.right, right]).toEqual([1, -1]);
		});
	});

	it('slide 27: instance #4 is drawn 1, 3, then 5 times; #1 and #5 are missing in round 1', () => {
		expect(HARD_INSTANCE_DRAWS.map((r) => r.filter((i) => i === 4).length)).toEqual([1, 3, 5]);
		expect(HARD_INSTANCE_DRAWS[0].includes(1) || HARD_INSTANCE_DRAWS[0].includes(5)).toBe(false);
		expect(HARD_INSTANCE_MARKS[1].map((p) => HARD_INSTANCE_DRAWS[1][p])).toEqual([
			5, 4, 4, 5, 1, 4
		]);
		expect(HARD_INSTANCE_MARKS[2].every((p) => HARD_INSTANCE_DRAWS[2][p] === 4)).toBe(true);
	});

	it('Table 5.5 (slide 45): 24 data sets; means and best counts', () => {
		expect(TABLE_5_5).toHaveLength(24);
		expect(TABLE_5_5[0]).toEqual({
			name: 'Anneal',
			attributes: 39,
			classes: 6,
			records: 898,
			tree: 92.09,
			bagging: 94.43,
			boosting: 95.43,
			forest: 95.43
		});
		const s = summarizeAccuracy();
		expect(Number(s.means.tree.toFixed(2))).toBe(81.65);
		expect(Number(s.means.bagging.toFixed(2))).toBe(84.38);
		expect(Number(s.means.boosting.toFixed(2))).toBe(85.35);
		expect(Number(s.means.forest.toFixed(2))).toBe(85.36);
		expect(s.best).toEqual({ tree: 1, bagging: 7, boosting: 11, forest: 10 });
		expect(s.above).toEqual({ bagging: 20, boosting: 19, forest: 20 });
		expect(s.below).toEqual({ bagging: 1, boosting: 4, forest: 2 });
	});
});
