import { describe, expect, it } from 'vitest';
import {
	EARTHQUAKES,
	EXPLOSIONS,
	NN_TOY,
	NN_TOY_LINE,
	NN_TOY_QUERY,
	SEISMIC,
	SEISMIC_LINE,
	SLIDE_21
} from './lecture-data';
import {
	classifyLinear,
	leastSquaresLine,
	lineInBounds,
	linearScore,
	multiClassScores,
	negativeClass,
	sgn,
	slopeForm
} from './linear';
import { makePointSet } from './points';

describe('sgn', () => {
	it('is +1 above 0 and −1 otherwise (sgn(0) = −1)', () => {
		expect(sgn(2)).toBe(1);
		expect(sgn(0)).toBe(-1);
		expect(sgn(-0.1)).toBe(-1);
	});
});

describe('slide 21: W x + b', () => {
	const s = multiClassScores(SLIDE_21.W, SLIDE_21.x, SLIDE_21.b);
	it('computes W x = [−97.9, 434.7, 61.95]', () => {
		expect(s.wx).toEqual([-97.9, 434.7, 61.95]);
	});
	it('computes W x + b = [−96.8, 437.9, 60.75]; the slide prints 61.95 for ship', () => {
		expect(s.scores).toEqual([-96.8, 437.9, 60.75]);
		expect(SLIDE_21.printed[2]).toBe(61.95);
		expect(s.scores[2]).not.toBe(SLIDE_21.printed[2]);
		expect(s.scores.slice(0, 2)).toEqual(SLIDE_21.printed.slice(0, 2));
	});
	it('picks dog (the highest score)', () => {
		expect(SLIDE_21.classes[s.best]).toBe('dog');
	});
	it('lists each term W[c][d]·x[d]', () => {
		expect(s.terms[0]).toEqual([0.2 * 56, -0.5 * 231, 0.1 * 24, 2 * 2]);
	});
	it('gives ties to the first row and treats missing entries as 0', () => {
		expect(multiClassScores([[1], [1]], [2], [0, 0]).best).toBe(0);
		expect(multiClassScores([[1]], [2, 3], []).scores).toEqual([2]);
	});
});

describe('slide 6: seismic data and its dotted line', () => {
	const r = classifyLinear(SEISMIC, SEISMIC_LINE, EXPLOSIONS);
	it('puts 3 of 64 points on the wrong side', () => {
		const wrong = r.results.filter((x) => !x.correct).map((x) => SEISMIC.points[x.index]);
		expect(wrong.map((p) => [p.x, p.y, p.label])).toEqual([
			[5.3, 3.8, EARTHQUAKES],
			[6.3, 5.6, EARTHQUAKES],
			[5.9, 5.5, EXPLOSIONS]
		]);
		expect(r.errors).toBe(3);
		expect(r.errorRate).toBeCloseTo(3 / 64, 12);
		expect(r.negative).toBe(EARTHQUAKES);
	});
	it('writes the line as x2 = 1.7·x1 − 4.9', () => {
		const f = slopeForm(SEISMIC_LINE)!;
		expect(f.slope).toBeCloseTo(1.7, 12);
		expect(f.intercept).toBeCloseTo(-4.9, 12);
	});
});

describe('slide 20: the toy set is separated', () => {
	it('has no errors, and the star is on the class 1 side', () => {
		expect(classifyLinear(NN_TOY, NN_TOY_LINE, 'class 2').errors).toBe(0);
		expect(sgn(linearScore(NN_TOY_LINE, NN_TOY_QUERY.x, NN_TOY_QUERY.y))).toBe(-1);
	});
	it('also separates it with a least-squares line', () => {
		const m = leastSquaresLine(NN_TOY, 'class 2')!;
		expect(classifyLinear(NN_TOY, m, 'class 2').errors).toBe(0);
	});
});

describe('negativeClass', () => {
	it('names the other class, or "not …" with several', () => {
		const three = makePointSet([
			{ x: 0, y: 0, label: 'a' },
			{ x: 0, y: 0, label: 'b' },
			{ x: 0, y: 0, label: 'c' }
		]);
		expect(negativeClass(three, 'a')).toBe('not a');
		expect(negativeClass(NN_TOY, 'class 1')).toBe('class 2');
	});
});

describe('lineInBounds', () => {
	const box = { x0: 0, x1: 10, y0: 0, y1: 10 };
	it('clips a line to the box', () => {
		expect(lineInBounds({ w: [1, -1], b: 0 }, box)).toEqual([
			{ x: 0, y: 0 },
			{ x: 10, y: 10 }
		]);
		expect(lineInBounds({ w: [1, 0], b: -4 }, box)).toEqual([
			{ x: 4, y: 0 },
			{ x: 4, y: 10 }
		]);
	});
	it('returns null when the line misses the box or w = 0', () => {
		expect(lineInBounds({ w: [1, 0], b: -40 }, box)).toBeNull();
		expect(lineInBounds({ w: [0, 0], b: 1 }, box)).toBeNull();
	});
	it('has no slope form for a vertical line', () => {
		expect(slopeForm({ w: [1, 0], b: 2 })).toBeNull();
	});
});

describe('leastSquaresLine', () => {
	it('returns null when the points do not determine a line', () => {
		const one = makePointSet([
			{ x: 1, y: 1, label: 'a' },
			{ x: 1, y: 1, label: 'b' }
		]);
		expect(leastSquaresLine(one, 'a')).toBeNull();
	});
});
