import { describe, expect, it } from 'vitest';
import {
	KNN_FIGURE,
	KNN_FIGURE_QUERY,
	NN_TOY,
	NN_TOY_LINE,
	NN_TOY_QUERY,
	SEISMIC,
	SEISMIC_LINE,
	SLIDE_21,
	makePointSet
} from '$lib/theory/learning';
import {
	coords,
	formulaText,
	lineText,
	neighborRows,
	pointLabel,
	positiveClass,
	radiusAt,
	runKnn,
	runLinear,
	scoreRows,
	takenAt
} from './view';

describe('k-NN view', () => {
	const run = runKnn(KNN_FIGURE, KNN_FIGURE_QUERY, 5, 'nearest');
	it('lists the k nearest and three beyond, by status at each step', () => {
		expect(neighborRows(run, 0).map((r) => r.status)).toEqual([
			'pending',
			'pending',
			'pending',
			'pending',
			'pending',
			'outside',
			'outside',
			'outside'
		]);
		expect(
			neighborRows(run, 2)
				.map((r) => r.status)
				.slice(0, 3)
		).toEqual(['taken', 'taken', 'pending']);
		expect(neighborRows(run, 6)[4]).toMatchObject({ rank: 5, status: 'taken', label: 'black' });
	});
	it('grows the circle to each neighbor taken', () => {
		expect(radiusAt(run, 0)).toBe(0);
		expect(radiusAt(run, 1)).toBeCloseTo(14.21, 2);
		expect(radiusAt(run, 6)).toBeCloseTo(30.08, 2);
		expect(takenAt(run, 3)).toHaveLength(3);
	});
});

describe('point labels', () => {
	it('names points', () => {
		expect(pointLabel(NN_TOY, 0)).toBe('S1 (44, 36)');
		expect(pointLabel(SEISMIC, 9)).toBe('point 10 (5.3, 3.8)');
		expect(coords(-1.5, 2)).toBe('(−1.5, 2)');
	});
});

describe('linear view', () => {
	it('writes the classifier and its line', () => {
		expect(formulaText(SEISMIC_LINE)).toBe('sgn(1.7·x1 − 1·x2 − 4.9)');
		expect(lineText(SEISMIC_LINE)).toBe('x2 = 1.7·x1 − 4.9');
		expect(lineText(NN_TOY_LINE)).toBe('x2 = −6·x1 + 360');
		expect(lineText({ w: [2, 0], b: -8 })).toBe('x1 = 4');
		expect(lineText({ w: [0, 0], b: 1 })).toBe('no line (w = 0)');
		expect(lineText({ w: [0, 1], b: -3 })).toBe('x2 = 3');
		expect(lineText({ w: [1, -1], b: 0 })).toBe('x2 = 1·x1');
		expect(formulaText({ w: [-1, 2], b: 0 })).toBe('sgn(−1·x1 + 2·x2)');
	});
	it('summarizes the errors', () => {
		expect(runLinear(SEISMIC, SEISMIC_LINE, 'Nuclear explosions').summary).toBe(
			'3 of 64 points are on the wrong side: error rate 3/64 = 4.7%.'
		);
		expect(runLinear(NN_TOY, NN_TOY_LINE, 'class 2').summary).toBe(
			'Every one of the 12 points is on its class’s side: no errors.'
		);
		const one = runLinear(NN_TOY, { w: [6, 1], b: -300 }, 'class 2');
		expect(one.wrong.length).toBeGreaterThan(0);
	});
	it('picks the positive class', () => {
		expect(positiveClass(NN_TOY, 'class 1')).toBe('class 1');
		expect(positiveClass(NN_TOY, 'other')).toBe('class 2');
		expect(positiveClass(makePointSet([{ x: 0, y: 0, label: 'a' }]), '')).toBe('a');
		expect(positiveClass(makePointSet([]), '')).toBe('');
	});
	it('separates the slide 16 star on the class 1 side', () => {
		const m = NN_TOY_LINE;
		expect(m.w[0] * NN_TOY_QUERY.x + m.w[1] * NN_TOY_QUERY.y + m.b).toBeLessThan(0);
	});
});

describe('the seismic data is not linearly separable', () => {
	it('has earthquake (6.0, 5.5) inside a triangle of explosions', () => {
		const tri = [
			[5.2, 3.4],
			[5.9, 5.5],
			[6.4, 5.8]
		];
		const p = [6.0, 5.5];
		const side = (a: number[], b: number[], c: number[]) =>
			Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
		for (let i = 0; i < 3; i++) {
			const [a, b, c] = [tri[i], tri[(i + 1) % 3], tri[(i + 2) % 3]];
			expect(side(a, b, p)).toBe(side(a, b, c));
		}
		const has = (x: number, y: number, label: string) =>
			SEISMIC.points.some((q) => q.x === x && q.y === y && q.label === label);
		expect(has(6.0, 5.5, 'Earthquakes')).toBe(true);
		for (const [x, y] of tri) expect(has(x, y, 'Nuclear explosions')).toBe(true);
	});
});

describe('scoreRows', () => {
	it('writes out each class score of slide 21', () => {
		const { rows, scores } = scoreRows(SLIDE_21.classes, SLIDE_21.W, SLIDE_21.x, SLIDE_21.b);
		expect(rows[0].sum).toBe('0.2·56 + (−0.5)·231 + 0.1·24 + 2·2 + 1.1');
		expect(rows[2].sum).toBe('0·56 + 0.25·231 + 0.2·24 + (−0.3)·2 − 1.2');
		expect(rows.map((r) => r.score)).toEqual([-96.8, 437.9, 60.75]);
		expect(rows.map((r) => r.best)).toEqual([false, true, false]);
		expect(scores.best).toBe(1);
	});
});
