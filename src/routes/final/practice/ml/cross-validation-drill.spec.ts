import { describe, expect, it } from 'vitest';
import {
	combinations,
	crossValidate,
	foldRanges,
	kFolds,
	splitThreeWays
} from '$lib/theory/learning';
import { completeEvaluationState, isSavedEvaluationState } from '$lib/tools/evaluation/state';
import {
	AVERAGED_CHOICES,
	DATA_SETS,
	SCORE_TOLERANCE,
	SET_STEPS,
	averageWork,
	blankCvAnswer,
	combinationsWork,
	cvDrill,
	cvFeedback,
	cvLinkState,
	gradeCv,
	gradeSets,
	meanText,
	rangeText,
	trainingRanges,
	type CvAnswer,
	type CvDrill
} from './cross-validation-drill';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

function rightAnswer(d: CvDrill): CvAnswer {
	const held = d.ranges[d.round - 1];
	return {
		first: String(held.first),
		last: String(held.last),
		trainCount: String(d.trainCount),
		models: String(d.models),
		gridModels: String(d.grid.models),
		averaged: 'held-out',
		cvScore: d.cvScore.toFixed(3),
		sets: d.steps.map((s) => s.set)
	};
}

describe('slide 91: 5-fold cross-validation', () => {
	const drill = { ranges: foldRanges(100, 5) };

	it('holds out fold r in round r and trains on the other four', () => {
		expect(rangeText(drill.ranges[2])).toBe('41–60');
		expect(trainingRanges(drill, 3)).toBe('1–40 and 61–100');
		expect(trainingRanges(drill, 1)).toBe('21–100');
		expect(trainingRanges(drill, 5)).toBe('1–80');
		expect(rangeText({ first: 7, last: 7 })).toBe('7');
	});

	it('averages the k scores', () => {
		expect(averageWork([0.84, 0.86, 0.8, 0.88, 0.82])).toBe(
			'(0.84 + 0.86 + 0.80 + 0.88 + 0.82) / 5 = 4.20 / 5 = 0.84'
		);
		expect(averageWork([0.77, 0.76, 0.71, 0.92, 0.83, 0.82])).toBe(
			'(0.77 + 0.76 + 0.71 + 0.92 + 0.83 + 0.82) / 6 = 4.81 / 6 ≈ 0.8017'
		);
		expect(meanText(0.855)).toBe('0.855');
	});

	it('counts the combinations of slide 92’s grid', () => {
		const axes = [
			{ name: 'max_depth', values: [2, 4, 8] },
			{ name: 'min_samples_leaf', values: [1, 5, 10] }
		];
		expect(combinationsWork({ axes, combinations: combinations(axes).length })).toBe(
			'3 values of `max_depth` × 3 values of `min_samples_leaf` = 9 combinations'
		);
		const k = [{ name: 'k', values: [1, 3, 5, 9] }];
		expect(combinationsWork({ axes: k, combinations: combinations(k).length })).toBe(
			'4 values of `k`'
		);
	});
});

describe('generated problems', () => {
	it('are the same for the same seed and differ between seeds', () => {
		expect(cvDrill(11)).toEqual(cvDrill(11));
		const a = cvDrill(11);
		const b = cvDrill(12);
		expect([a.n, a.k, a.round, a.heldOutScores]).not.toEqual([b.n, b.k, b.round, b.heldOutScores]);
	});

	it('cut n examples into k folds of at least four, in order', () => {
		let uneven = 0;
		for (const seed of SEEDS) {
			const d = cvDrill(seed);
			expect([3, 4, 5, 6, 8, 10]).toContain(d.k);
			expect(d.n).toBeGreaterThanOrEqual(20);
			expect(d.n).toBeLessThanOrEqual(200);
			expect(d.even).toBe(d.n % d.k === 0);
			if (!d.even) uneven++;
			expect(d.ranges).toEqual(foldRanges(d.n, d.k));
			expect(d.ranges.map((r) => r.size)).toEqual(
				kFolds(d.n, d.k, { shuffle: false }).folds.map((f) => f.length)
			);
			expect(Math.min(...d.ranges.map((r) => r.size))).toBeGreaterThanOrEqual(4);
			expect(d.round).toBeGreaterThanOrEqual(2);
			expect(d.round).toBeLessThanOrEqual(d.k);
			expect(d.trainCount).toBe(d.n - d.ranges[d.round - 1].size);
			expect(d.models).toBe(d.k);
			expect(d.grid.axes.map((a) => a.name)).toEqual(
				['max_depth', 'min_samples_leaf'].slice(0, d.grid.axes.length)
			);
			expect(d.grid.combinations).toBe(combinations(d.grid.axes).length);
			expect(d.grid.models).toBe(d.grid.combinations * d.k);
		}
		expect(uneven).toBeGreaterThan(30);
		expect(uneven).toBeLessThan(150);
	});

	it('give a held-out and a higher training accuracy for every round', () => {
		for (const seed of SEEDS) {
			const d = cvDrill(seed);
			expect(d.heldOutScores).toHaveLength(d.k);
			d.heldOutScores.forEach((h, r) => {
				expect(h).toBeGreaterThanOrEqual(0.7);
				expect(h).toBeLessThanOrEqual(0.95);
				expect(d.trainScores[r]).toBeLessThanOrEqual(1);
				expect(d.trainScores[r] - h).toBeGreaterThan(0.02);
				expect(Math.round(h * 100)).toBeCloseTo(h * 100, 9);
			});
			const mean = d.heldOutScores.reduce((a, s) => a + s, 0) / d.k;
			expect(d.cvScore).toBeCloseTo(mean, 12);
			expect(d.trainAverage - d.cvScore).toBeGreaterThan(2 * SCORE_TOLERANCE);
		}
	});

	it('average the held-out scores as crossValidate does over the same folds', () => {
		for (const seed of SEEDS.slice(0, 60)) {
			const d = cvDrill(seed);
			const folds = kFolds(d.n, d.k, { shuffle: false });
			const cv = crossValidate(folds, (train, test) => {
				const r = folds.foldOf[test[0]];
				expect(train).toHaveLength(d.n - d.ranges[r].size);
				expect(test[0] + 1).toBe(d.ranges[r].first);
				return { correct: d.heldOutScores[r] * test.length, total: test.length };
			});
			expect(cv.rounds).toHaveLength(d.models);
			expect(cv.meanAccuracy).toBeCloseTo(d.cvScore, 12);
		}
	});

	it('ask about four different steps, at least one per set', () => {
		for (const seed of SEEDS) {
			const d = cvDrill(seed);
			expect(d.steps).toHaveLength(4);
			expect(new Set(d.steps.map((s) => s.id)).size).toBe(4);
			for (const set of DATA_SETS) expect(d.steps.some((s) => s.set === set)).toBe(true);
		}
		expect(new Set(SET_STEPS.map((s) => s.id)).size).toBe(SET_STEPS.length);
	});

	it('open the evaluation tool on n training examples in k folds, cut in order', () => {
		for (const seed of SEEDS) {
			const d = cvDrill(seed);
			const link = cvLinkState(d);
			expect(isSavedEvaluationState(link)).toBe(true);
			const state = completeEvaluationState(link);
			expect(state).toMatchObject({ tab: 'cv', folds: d.k, shuffle: false });
			const percent = { train: state.split[0], validation: state.split[1], test: state.split[2] };
			const split = splitThreeWays(state.n, percent, { seed: state.seed });
			expect(split.train.length + split.validation.length).toBe(d.n);
		}
	});
});

describe('grading', () => {
	it('accepts the right answers', () => {
		for (const seed of SEEDS.slice(0, 80)) {
			const d = cvDrill(seed);
			const lines = cvFeedback(d, gradeCv(d, rightAnswer(d)));
			expect(lines.every((l) => l.status === 'right')).toBe(true);
			expect(lines).toHaveLength(7);
		}
	});

	it('gives blank for an empty answer', () => {
		const d = cvDrill(1);
		const lines = cvFeedback(d, gradeCv(d, blankCvAnswer(d)));
		expect(lines.every((l) => l.status === 'blank')).toBe(true);
		expect(lines[0].text).toBe(`Examples held out in round ${d.round}: not answered.`);
	});

	it('marks the averaged training accuracies and a wrong range as wrong', () => {
		const d = cvDrill(4);
		const held = d.ranges[d.round - 1];
		const g = gradeCv(d, {
			...rightAnswer(d),
			first: String(held.first + 1),
			averaged: 'training',
			cvScore: d.trainAverage.toFixed(3)
		});
		expect(g.heldOut).toEqual({ status: 'wrong', wrong: [0], unreadable: [] });
		expect(g.averaged).toBe('wrong');
		expect(g.cvScore.status).toBe('wrong');
		expect(gradeCv(d, { ...rightAnswer(d), cvScore: '' }).cvScore.status).toBe('blank');
	});

	it('takes the score within the tolerance, as a decimal, fraction or percentage', () => {
		const d = cvDrill(3);
		const near = (d.cvScore + SCORE_TOLERANCE * 0.8).toFixed(4);
		expect(gradeCv(d, { ...rightAnswer(d), cvScore: near }).cvScore.status).toBe('right');
		expect(
			gradeCv(d, { ...rightAnswer(d), cvScore: `${(d.cvScore * 100).toFixed(1)}%` }).cvScore.status
		).toBe('right');
		const far = (d.cvScore + SCORE_TOLERANCE * 1.5).toFixed(4);
		expect(gradeCv(d, { ...rightAnswer(d), cvScore: far }).cvScore.status).toBe('wrong');
	});

	it('grades the sets step by step without stating them', () => {
		const steps = SET_STEPS.slice(0, 4);
		expect(gradeSets([null, null, null, null], steps).status).toBe('blank');
		expect(gradeSets(['training', 'test', null, 'training'], steps)).toEqual({
			status: 'wrong',
			wrong: [1, 2]
		});
		const d = cvDrill(2);
		const answer = rightAnswer(d);
		const sets = [...answer.sets];
		sets[0] = sets[0] === 'test' ? 'training' : 'test';
		const lines = cvFeedback(d, gradeCv(d, { ...answer, sets }));
		expect(lines.at(-1)!.text).toBe('Data sets: 1 of 4 steps wrong.');
	});

	it('lists the right choice of what is averaged first', () => {
		expect(AVERAGED_CHOICES[0].value).toBe('held-out');
		expect(new Set(AVERAGED_CHOICES.map((c) => c.value)).size).toBe(AVERAGED_CHOICES.length);
	});
});
